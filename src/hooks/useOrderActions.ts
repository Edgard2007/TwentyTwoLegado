import { useQueryClient, useMutation } from "@tanstack/react-query";
  import  supabase  from "@/utils/supabase";
import type { Tables } from "@/integrations/supabase/types";

// CORREÇÃO: product_id pode ser string ou null no seu schema
type OrderItemInput = {
  product_id: string | null; // text no seu schema, pode ser null
  product_name: string;
  price: number; // bigint -> number
  quantity: number; // bigint -> number
};

export const useOrderActions = () => {
  const qc = useQueryClient();

  const createOrderFn = async (payload: {
    customer_name: string;
    customer_email?: string | null;
    customer_phone?: number | null; // bigint -> number | null
    items: OrderItemInput[];
  }) => {
    const { customer_name, customer_email, customer_phone, items } = payload;
    if (!items || items.length === 0) throw new Error("Nenhum item no pedido");

    // Filtrar apenas product_ids válidos para verificação de estoque
    const validProductIds = items
      .filter(item => item.product_id !== null && item.product_id !== undefined)
      .map(item => item.product_id as string);

    // CORREÇÃO: Buscar produtos apenas se houver IDs válidos
    let prodMap: Record<string, Tables<"products">> = {};
    
    if (validProductIds.length > 0) {
      const { data: dbProducts, error: prodErr } = await supabase
        .from("products")
        .select("id, stock, name")
        .in("id", validProductIds as any);

      if (prodErr) throw prodErr;

      // Criar mapa de produtos
      (dbProducts || []).forEach((p: Tables<"products">) => {
        prodMap[p.id] = p;
      });
    }

    // Verificar estoque apenas para produtos com ID válido
    for (const it of items) {
      if (it.product_id) {
        const p = prodMap[it.product_id];
        if (!p) {
          throw new Error(`Produto ${it.product_name} não encontrado`);
        }
        if (p.stock < it.quantity) {
          throw new Error(`Estoque insuficiente para ${it.product_name}`);
        }
      }
    }

    // CORREÇÃO: total é bigint -> number
    const total = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );

    // CORREÇÃO: Inserir order com tipos corretos
    const { data: orderData, error: orderErr } = await supabase
      .from("orders")
      .insert({
        customer_name,
        customer_email: customer_email ?? null,
        customer_phone: customer_phone ?? null,
        total, // bigint
        status: "pending",
      })
      .select()
      .single();

    if (orderErr) throw orderErr;

    const orderId = orderData.id;

    // CORREÇÃO: Preparar items com tipos corretos
    const itemsToInsert = items.map((item) => ({
      order_id: orderId,
      product_id: item.product_id, // text | null
      product_name: item.product_name,
      quantity: item.quantity, // bigint
      price: item.price, // bigint
    }));

    const { error: itemsErr } = await supabase
      .from("order_items")
      .insert(itemsToInsert as any);
      
    if (itemsErr) throw itemsErr;

    // CORREÇÃO: Atualizar estoque apenas para produtos com ID válido
    await Promise.all(
      items
        .filter(item => item.product_id !== null)
        .map(async (item) => {
          const product = prodMap[item.product_id!];
          if (product) {
            const newStock = (product.stock || 0) - item.quantity;
            await supabase
              .from("products")
              .update({ stock: newStock })
              .eq("id", item.product_id);
          }
        })
    );

    return orderData;
  };

  const createOrder = useMutation({
    mutationFn: createOrderFn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const cancelOrder = async (orderId: string) => {
    // CORREÇÃO: Buscar order_items com tipos corretos
    const { data: orderItems, error: itemsError } = await supabase
      .from("order_items")
      .select("product_id, quantity")
      .eq("order_id", orderId);

    if (itemsError) throw itemsError;

    // CORREÇÃO: Restaurar estoque apenas para produtos com ID válido
    for (const item of orderItems || []) {
      if (!item.product_id) continue;
      
      const { data: prodData, error: prodError } = await supabase
        .from("products")
        .select("stock")
        .eq("id", item.product_id)
        .single();

      if (prodError) {
        console.error(`Erro ao buscar produto ${item.product_id}:`, prodError);
        continue;
      }

      const newStock = (prodData?.stock || 0) + item.quantity;
      
      await supabase
        .from("products")
        .update({ stock: newStock })
        .eq("id", item.product_id);
    }

    // CORREÇÃO: Atualizar status da order
    const { error: orderErr } = await supabase
      .from("orders")
      .update({ 
        status: "cancelled",
        updated_at: new Date().toISOString() // Atualizar updated_at
      })
      .eq("id", orderId);
      
    if (orderErr) throw orderErr;

    qc.invalidateQueries({ queryKey: ["orders"] });
    qc.invalidateQueries({ queryKey: ["products"] });

    return true;
  };

  return { createOrder, cancelOrder };
};