// hooks/useProducts.ts
import { useQuery } from "@tanstack/react-query";
import supabase from "@/utils/supabase";

export const useProducts = () => {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      // Buscar produtos com suas categorias
      const { data: products, error } = await supabase
        .from("products")
        .select(`
          *,
          categories(name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (!products || products.length === 0) return [];

      // Buscar tamanhos para todos os produtos
      const productIds = products.map(p => p.id);
      
      const { data: sizes, error: sizesError } = await supabase
        .from("product_sizes")
        .select("*")
        .in("product_id", productIds);

      if (sizesError) throw sizesError;

      // Organizar tamanhos por produto
      const sizesByProduct: Record<number, any[]> = {};
      sizes?.forEach(size => {
        if (!sizesByProduct[size.product_id]) {
          sizesByProduct[size.product_id] = [];
        }
        sizesByProduct[size.product_id].push({
          size: size.size,
          stock: Number(size.stock)
        });
      });

      // Buscar imagens para todos os produtos
      const { data: images, error: imagesError } = await supabase
        .from("product_images")
        .select("product_id, image_url")
        .in("product_id", productIds)
        .order("position", { ascending: true });

      if (imagesError) throw imagesError;

      const imagesByProduct: Record<number, string[]> = {};
      images?.forEach(img => {
        if (!imagesByProduct[img.product_id]) {
          imagesByProduct[img.product_id] = [];
        }
        imagesByProduct[img.product_id].push(img.image_url);
      });

      // Combinar tudo e adicionar flag de esgotado
      return products.map(product => {
        const productSizes = sizesByProduct[product.id] || [];
        
        // Verificar se o produto está esgotado
        const isOutOfStock = productSizes.length === 0 || 
          productSizes.every(size => size.stock === 0);
        
        // Calcular estoque total (opcional, útil para mostrar quantidade)
        const totalStock = productSizes.reduce((sum, size) => sum + size.stock, 0);

        return {
          ...product,
          price: Number(product.price),
          discount_price: product.discount_price ? Number(product.discount_price) : 0,
          sizes: productSizes,
          all_images: imagesByProduct[product.id] || (product.image_url ? [product.image_url] : []),
          isOutOfStock, // Flag indicando se está esgotado
          totalStock     // Estoque total disponível
        };
      });
    },
  });
};