import { AdminSidebar } from "@/components/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Loader2, Menu, X } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useOrders } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { useOrderActions } from "@/hooks/useOrderActions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { OrderDetailsModal } from "@/components/OrderDetailsModal";

const Pedidos = () => {
  const { isLoading: authLoading } = useAdminAuth();
  const { data: orders, isLoading: ordersLoading, refetch } = useOrders();
  const { data: products } = useProducts();
  const { createOrder } = useOrderActions();
  const { toast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});
  const [isCreating, setIsCreating] = useState(false);

  // Detectar tamanho da tela
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    
    checkMobile();
    window.addEventListener("resize", checkMobile);
    
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fechar sidebar ao redimensionar para desktop
  useEffect(() => {
    if (!isMobile && sidebarOpen) {
      setSidebarOpen(false);
    }
  }, [isMobile, sidebarOpen]);

  const filteredOrders = orders?.filter((order) =>
    statusFilter === "all" ? true : order.status === statusFilter
  );

  if (authLoading || ordersLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "processing":
        return "default";
      case "shipped":
        return "default";
      case "delivered":
        return "outline";
      case "cancelled":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Pendente",
      processing: "Processando",
      shipped: "Enviado",
      delivered: "Entregue",
      cancelled: "Cancelado",
    };
    return labels[status] || status;
  };

  const handleViewOrder = (order: any) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  // Overlay para mobile
  const Overlay = () => (
    <div
      className={`fixed inset-0 bg-black/50 z-30 transition-opacity lg:hidden ${
        sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      onClick={() => setSidebarOpen(false)}
    />
  );

  return (
    <div className="min-h-screen flex bg-[#141414]">

      {/* OVERLAY PARA MOBILE */}
      <Overlay />

      {/* MOBILE SIDEBAR BUTTON */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 bg-[#1b1b1b] text-white p-3 rounded-lg border border-white/10 backdrop-blur-md"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* SIDEBAR */}
      <div
        className={`
          fixed lg:static top-0 left-0 h-full transition-transform duration-300 z-40
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          w-64 lg:w-72
        `}
      >
        <AdminSidebar onClose={() => setSidebarOpen(false)} />
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full overflow-x-hidden">

        <div className="mt-16 lg:mt-0">
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white">
            Gerenciar Pedidos
          </h1>
          <p className="text-white/60 text-sm sm:text-base">
            {orders?.length || 0} pedidos no total
          </p>
        </div>

        {/* HEADER WITH FILTERS AND BUTTON */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 mt-8">
          <Button 
            onClick={() => setIsCreateOpen(true)}
            className="w-full sm:w-auto"
          >
            Novo Pedido
          </Button>
          
          {/* FILTER BUTTONS - Scroll horizontal em mobile */}
          <div className="w-full sm:w-auto overflow-x-auto pb-2">
            <div className="flex gap-2 min-w-max">
              {[
                { key: "all", label: "Todos" },
                { key: "pending", label: "Pendente" },
                { key: "processing", label: "Processando" },
                { key: "shipped", label: "Enviado" },
                { key: "delivered", label: "Entregue" },
                { key: "cancelled", label: "Cancelado" },
              ].map((b) => (
                <Button
                  key={b.key}
                  variant={statusFilter === b.key ? "default" : "outline"}
                  onClick={() => setStatusFilter(b.key)}
                  size="sm"
                  className="whitespace-nowrap"
                >
                  {b.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* RESPONSIVE TABLE */}
        <div className="bg-[#141414] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-b border-[#2a2a2a]">
                <tr>
                  <th className="p-3 sm:p-4 text-left text-white/60 text-xs">ID</th>
                  <th className="p-3 sm:p-4 text-left text-white/60 text-xs">Cliente</th>
                  <th className="p-3 sm:p-4 text-left text-white/60 text-xs">Data</th>
                  <th className="p-3 sm:p-4 text-left text-white/60 text-xs">Valor</th>
                  <th className="p-3 sm:p-4 text-left text-white/60 text-xs">Status</th>
                  <th className="p-3 sm:p-4 text-left text-white/60 text-xs">Ações</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders?.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-[#2a2a2a] last:border-0 text-white hover:bg-white/5 transition-colors"
                  >
                    <td className="p-3 sm:p-4">
                      <div className="font-mono text-sm">
                        {order.id.slice(0, 8).toUpperCase()}
                      </div>
                    </td>
                    <td className="p-3 sm:p-4">
                      <p className="font-medium truncate max-w-[120px] sm:max-w-none">
                        {order.customer_name}
                      </p>
                      <p className="text-white/60 text-xs sm:text-sm truncate max-w-[120px] sm:max-w-none">
                        {order.customer_email}
                      </p>
                    </td>
                    <td className="p-3 sm:p-4 text-white/60 text-sm">
                      {isMobile ? (
                        <>
                          {new Date(order.created_at).toLocaleDateString("pt-BR")}
                          <br />
                          {new Date(order.created_at).toLocaleTimeString("pt-BR", {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </>
                      ) : (
                        new Date(order.created_at).toLocaleString("pt-BR")
                      )}
                    </td>
                    <td className="p-3 sm:p-4 font-medium whitespace-nowrap">
                      R$ {Number(order.total).toFixed(2)}
                    </td>
                    <td className="p-3 sm:p-4">
                      <Badge variant={getStatusVariant(order.status)} className="text-xs">
                        {getStatusLabel(order.status)}
                      </Badge>
                    </td>
                    <td className="p-3 sm:p-4">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleViewOrder(order)}
                        className="h-8 w-8 p-0"
                      >
                        <Eye className="h-4 w-4 text-white" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* MENSAGEM QUANDO NÃO HÁ PEDIDOS */}
          {(!filteredOrders || filteredOrders.length === 0) && (
            <div className="py-12 text-center">
              <p className="text-white/60">Nenhum pedido encontrado</p>
            </div>
          )}
        </div>

        {/* PAGINATION INFO (se aplicável) */}
        {filteredOrders && filteredOrders.length > 0 && (
          <div className="mt-4 text-sm text-white/60 text-center sm:text-right">
            Mostrando {filteredOrders.length} de {orders?.length} pedidos
          </div>
        )}

        {/* ORDER DETAILS MODAL */}
        <OrderDetailsModal
          order={selectedOrder}
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          onStatusUpdate={refetch}
        />

        {/* CREATE ORDER MODAL */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-[#1b1b1b] text-white w-[95vw] sm:w-full">
            <DialogHeader>
              <DialogTitle className="text-xl">Novo Pedido</DialogTitle>
            </DialogHeader>

            <div className="space-y-6">

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nome *</label>
                  <input
                    className="w-full bg-white/10 border border-white/20 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nome do cliente"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <input
                    type="email"
                    className="w-full bg-white/10 border border-white/20 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="email@exemplo.com"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Telefone</label>
                  <input
                    type="tel"
                    className="w-full bg-white/10 border border-white/20 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                  />
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4 text-white text-lg">Produtos</h3>
                <div className="space-y-3 max-h-60 overflow-y-auto p-1">
                  {products?.map((p: any) => (
                    <div
                      key={p.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white/5 border border-white/10 rounded gap-3"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{p.name}</p>
                        <div className="flex flex-wrap gap-3 mt-1 text-sm text-white/60">
                          <span>R$ {Number(p.price).toFixed(2)}</span>
                          <span>•</span>
                          <span>Estoque: {p.stock}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          min={0}
                          max={p.stock}
                          className="w-24 bg-white/10 border border-white/20 rounded px-3 py-1.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                          value={itemQuantities[p.id] || 0}
                          onChange={(e) =>
                            setItemQuantities((s) => ({
                              ...s,
                              [p.id]: Math.min(Number(e.target.value), p.stock),
                            }))
                          }
                        />
                        <span className="text-sm text-white/60">un</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="w-full sm:w-auto text-white border-white/20"
              >
                Cancelar
              </Button>

              <Button
                onClick={async () => {
                  const items = (products || [])
                    .map((p: any) => ({
                      product_id: p.id,
                      product_name: p.name,
                      price: p.price,
                      quantity: Number(itemQuantities[p.id] || 0),
                    }))
                    .filter((it) => it.quantity > 0);

                  if (items.length === 0) {
                    toast({
                      title: "Nenhum item",
                      description: "Adicione ao menos um produto.",
                      variant: "destructive",
                    });
                    return;
                  }

                  if (!customerName.trim()) {
                    toast({
                      title: "Nome obrigatório",
                      description: "Informe o nome do cliente.",
                      variant: "destructive",
                    });
                    return;
                  }

                  setIsCreating(true);

                  try {
                    await (createOrder as any).mutateAsync({
                      customer_name: customerName,
                      customer_email: customerEmail || null,
                      customer_phone: customerPhone || null,
                      items,
                    });

                    toast({
                      title: "Pedido criado",
                      description: "O pedido foi registrado com sucesso.",
                    });

                    setIsCreateOpen(false);
                    setCustomerName("");
                    setCustomerEmail("");
                    setCustomerPhone("");
                    setItemQuantities({});
                    refetch();
                  } catch (error) {
                    toast({
                      title: "Erro",
                      description: "Não foi possível criar o pedido.",
                      variant: "destructive",
                    });
                  } finally {
                    setIsCreating(false);
                  }
                }}
                className="w-full sm:w-auto"
                disabled={isCreating}
              >
                {isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Criando...
                  </>
                ) : (
                  "Criar Pedido"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default Pedidos;