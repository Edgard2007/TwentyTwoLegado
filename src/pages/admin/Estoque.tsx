import { AdminSidebar } from "@/components/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Package, Search, Plus, Minus, Image as ImageIcon, Menu, X } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useProducts } from "@/hooks/useProducts";
import  supabase  from "@/utils/supabase";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/* =======================
   TIPOS
======================= */
interface ProductSize {
  size: string;
  stock: number;
}

interface Product {
  id: string | number;
  name: string;
  sizes: ProductSize[];
  all_images?: string[];
  image_url?: string;
}

/* =======================
   FUNÇÃO PARA OBTER IMAGEM DO PRODUTO
======================= */
const getProductImageUrl = (product: Product): string => {
  if (product.all_images && product.all_images.length > 0) {
    return product.all_images[0];
  }
  if (product.image_url) {
    return product.image_url;
  }
  return "/placeholder.svg";
};

/* =======================
   COMPONENTE DE TAMANHOS RESPONSIVO
======================= */
const SizeStockManager = ({ 
  product, 
  onUpdate 
}: { 
  product: Product; 
  onUpdate: (productId: string | number, sizes: ProductSize[]) => void;
}) => {
  const [sizes, setSizes] = useState<ProductSize[]>(product.sizes || []);
  const [newSize, setNewSize] = useState("");
  const [newStock, setNewStock] = useState("0");
  const [isAdding, setIsAdding] = useState(false);

  const totalStock = useMemo(() => {
    return sizes.reduce((total, size) => total + size.stock, 0);
  }, [sizes]);

  const updateSizeStock = (index: number, newStock: number) => {
    const updatedSizes = [...sizes];
    updatedSizes[index].stock = newStock;
    setSizes(updatedSizes);
    onUpdate(product.id, updatedSizes);
  };

  const addSize = () => {
    if (newSize && !sizes.some(s => s.size === newSize)) {
      const updatedSizes = [...sizes, { size: newSize, stock: parseInt(newStock) || 0 }];
      setSizes(updatedSizes);
      onUpdate(product.id, updatedSizes);
      setNewSize("");
      setNewStock("0");
      setIsAdding(false);
    }
  };

  const removeSize = (index: number) => {
    const updatedSizes = sizes.filter((_, i) => i !== index);
    setSizes(updatedSizes);
    onUpdate(product.id, updatedSizes);
  };

  return (
    <div className="space-y-4">
      {/* Card de total em estoque - Responsivo */}
      <div className="bg-[#1c1c1c] p-4 rounded-lg border border-[#2a2a2a]">
        <div className="flex flex-col xs:flex-row xs:justify-between xs:items-center gap-2">
          <span className="text-sm text-white/60">Total em estoque</span>
          <span className={`text-2xl font-bold ${totalStock < 10 ? 'text-red-500' : 'text-white'}`}>
            {totalStock}
          </span>
        </div>
      </div>

      {/* Lista de tamanhos - Cards para mobile, tabela para desktop */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-white/60">Tamanho</TableHead>
              <TableHead className="text-white/60">Quantidade</TableHead>
              <TableHead className="text-white/60">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sizes.map((size, index) => (
              <TableRow key={size.size}>
                <TableCell className="font-medium">{size.size}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateSizeStock(index, Math.max(0, size.stock - 1))}
                      className="h-8 w-8 p-0"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-12 text-center">{size.stock}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateSizeStock(index, size.stock + 1)}
                      className="h-8 w-8 p-0"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => removeSize(index)}
                    className="text-xs"
                  >
                    Remover
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Versão mobile - Cards */}
      <div className="md:hidden space-y-3">
        {sizes.map((size, index) => (
          <div
            key={size.size}
            className="bg-[#1c1c1c] border border-[#2a2a2a] rounded-lg p-3"
          >
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium text-white">{size.size}</span>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => removeSize(index)}
                className="h-7 text-xs"
              >
                Remover
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/60">Quantidade:</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateSizeStock(index, Math.max(0, size.stock - 1))}
                  className="h-8 w-8 p-0"
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <span className="w-12 text-center font-bold">{size.stock}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateSizeStock(index, size.stock + 1)}
                  className="h-8 w-8 p-0"
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Área para adicionar novo tamanho */}
      {!isAdding ? (
        <Button
          onClick={() => setIsAdding(true)}
          className="w-full bg-[#1c1c1c] border border-[#2a2a2a] hover:bg-[#252525] text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Novo Tamanho
        </Button>
      ) : (
        <div className="bg-[#1c1c1c] border border-[#2a2a2a] rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/60 mb-1 block">Tamanho</label>
              <Input
                placeholder="Ex: P, M, G, 38..."
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
                className="bg-[#0f0f0f] border-[#2a2a2a] h-9"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 mb-1 block">Quantidade</label>
              <Input
                type="number"
                min="0"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="bg-[#0f0f0f] border-[#2a2a2a] h-9"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={addSize}
              disabled={!newSize}
              className="flex-1 bg-white text-black hover:bg-gray-200"
            >
              Confirmar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsAdding(false)}
              className="border-[#2a2a2a] text-white/60"
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

const Estoque = () => {
  /* =======================
     HOOKS E ESTADOS
  ======================= */
  const { isLoading: authLoading, isAdmin } = useAdminAuth();
  const { data: products, isLoading: productsLoading } = useProducts();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  /* =======================
     RESPONSIVIDADE
  ======================= */
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (windowWidth < 1024) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true); // Garantir que sidebar fique aberta em desktop
    }
  }, [windowWidth]);

  /* =======================
     FILTRO DE PRODUTOS
  ======================= */
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    
    return products.filter(product => {
      const searchLower = searchTerm.toLowerCase();
      return (
        product.name.toLowerCase().includes(searchLower) ||
        String(product.id).toLowerCase().includes(searchLower)
      );
    });
  }, [products, searchTerm]);

  const lowStockProducts = useMemo(() => {
    return filteredProducts?.filter((p) => {
      const totalStock = p.sizes?.reduce((total, size) => total + size.stock, 0) || 0;
      return totalStock < 10;
    }) || [];
  }, [filteredProducts]);

  /* =======================
     MUTATION – ATUALIZAR ESTOQUE
  ======================= */
  const mutation = useMutation({
    mutationFn: async ({ id, sizes }: { id: string | number; sizes: ProductSize[] }) => {
      const { error: deleteError } = await supabase
        .from("product_sizes")
        .delete()
        .eq("product_id", Number(id));

      if (deleteError) throw deleteError;

      if (sizes.length > 0) {
        const sizesToInsert = sizes.map(size => ({
          product_id: Number(id),
          size: size.size,
          stock: size.stock
        }));

        const { error: insertError } = await supabase
          .from("product_sizes")
          .insert(sizesToInsert);

        if (insertError) throw insertError;
      }

      const totalStock = sizes.reduce((total, size) => total + size.stock, 0);
      const { error: updateError } = await supabase
        .from("products")
        .update({ stock: totalStock })
        .eq("id", Number(id));

      if (updateError) throw updateError;

      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({
        title: "Estoque atualizado",
        description: "Estoque do produto atualizado com sucesso.",
      });
      setDialogOpen(false);
      setSelectedProduct(null);
    },
    onError: (err: any) => {
      toast({
        title: "Erro ao atualizar",
        description: err?.message || "Tente novamente.",
      });
    },
  });

  const handleUpdateSizes = (productId: string | number, sizes: ProductSize[]) => {
    mutation.mutate({ id: productId, sizes });
  };

  const handleImageError = (productId: string | number) => {
    setImageErrors(prev => ({ ...prev, [String(productId)]: true }));
  };

  /* =======================
     LOADING / AUTH
  ======================= */
  if (authLoading || productsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141414]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white/60">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141414]">
        <p className="text-red-400 font-semibold">Acesso negado</p>
      </div>
    );
  }

  /* =======================
     JSX RESPONSIVO
  ======================= */
  return (
    <div className="min-h-screen bg-[#141414] flex">
      {/* Sidebar - sempre visível em desktop, controlada por estado em mobile */}
      <div
        className={`
          fixed lg:static inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
          lg:translate-x-0 lg:w-64
        `}
      >
        <AdminSidebar onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Overlay para mobile quando sidebar está aberta */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-auto">
        {/* Header mobile com menu */}
        <div className="lg:hidden sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-30 px-4 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">Estoque</h1>
            <div className="w-9"></div>
          </div>
        </div>

        {/* Conteúdo principal com padding responsivo */}
        <div className="p-4 sm:p-6 lg:p-8">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold uppercase mb-1">Gerenciar Estoque</h1>
            <p className="text-sm sm:text-base text-white/60">
              {lowStockProducts.length} produto{lowStockProducts.length !== 1 ? 's' : ''} com estoque baixo
            </p>
          </div>

          {/* Barra de pesquisa */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 h-4 w-4" />
              <Input
                type="text"
                placeholder="Pesquisar produtos por nome ou ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-[#0f0f0f] border-[#2a2a2a] text-white placeholder:text-white/40 w-full"
              />
            </div>
            {searchTerm && (
              <p className="text-xs sm:text-sm text-white/40 mt-2">
                {filteredProducts.length} resultado{filteredProducts.length !== 1 ? 's' : ''} encontrado{filteredProducts.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          {/* Alerta de estoque baixo */}
          {lowStockProducts.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/40 rounded-lg p-4 sm:p-6 mb-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <AlertTriangle className="text-red-500 h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm sm:text-base">Alerta de estoque baixo</p>
                <p className="text-xs sm:text-sm text-white/60">
                  {lowStockProducts.length} produto{lowStockProducts.length !== 1 ? 's' : ''} com menos de 10 unidades no total
                </p>
              </div>
            </div>
          )}

          {/* Lista de produtos */}
          <div className="space-y-4">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product) => {
                const totalStock = product.sizes?.reduce((total, size) => total + size.stock, 0) || 0;
                const hasImageError = imageErrors[String(product.id)];
                const productImage = getProductImageUrl(product);
                
                return (
                  <div
                    key={product.id}
                    className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 sm:p-4"
                  >
                    {/* Linha superior com imagem e informações básicas */}
                    <div className="flex flex-col xs:flex-row gap-3 sm:gap-4">
                      {/* Imagem */}
                      <div className="flex-shrink-0">
                        {hasImageError ? (
                          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#1c1c1c] rounded flex items-center justify-center">
                            <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 text-gray-600" />
                          </div>
                        ) : (
                          <img
                            src={productImage}
                            alt={product.name}
                            className="w-16 h-16 sm:w-20 sm:h-20 object-contain bg-[#1c1c1c] rounded"
                            onError={() => handleImageError(product.id)}
                          />
                        )}
                      </div>

                      {/* Informações do produto */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                          <div className="min-w-0">
                            <h3 className="font-medium text-base sm:text-lg truncate">{product.name}</h3>
                            <p className="text-xs sm:text-sm text-white/60">
                              #{String(product.id).slice(0, 8).toUpperCase()}
                            </p>
                            {product.all_images && product.all_images.length > 1 && (
                              <p className="text-xs text-white/40 mt-1">
                                {product.all_images.length} imagem{product.all_images.length !== 1 ? 'ns' : ''}
                              </p>
                            )}
                          </div>

                          {/* Estoque total e botão */}
                          <div className="flex flex-row items-center justify-between sm:flex-col sm:items-end gap-3 sm:gap-2 mt-2 sm:mt-0">
                            <div className="text-left sm:text-right">
                              <p className="text-xs text-white/60">Total</p>
                              <p className={`text-lg sm:text-xl font-bold ${totalStock < 10 ? 'text-red-500' : 'text-white'}`}>
                                {totalStock}
                              </p>
                            </div>
                            
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedProduct(product);
                                setDialogOpen(true);
                              }}
                              className="text-xs sm:text-sm whitespace-nowrap"
                            >
                              <Package className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                              <span className="hidden xs:inline">Gerenciar</span>
                              <span className="xs:hidden">Ger.</span>
                              <span className="hidden sm:inline ml-1">Tamanhos</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Visualização dos tamanhos */}
                    {product.sizes && product.sizes.length > 0 && (
                      <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 mt-4">
                        {product.sizes.map((size) => (
                          <div
                            key={size.size}
                            className="bg-[#1c1c1c] border border-[#2a2a2a] rounded p-2 text-center"
                          >
                            <span className="text-xs text-white/60 block">{size.size}</span>
                            <p className={`text-sm font-bold ${size.stock < 5 ? 'text-red-500' : 'text-white'}`}>
                              {size.stock}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg">
                <Package className="h-12 w-12 text-white/20 mx-auto mb-3" />
                <p className="text-white/40 text-sm sm:text-base">
                  {searchTerm 
                    ? `Nenhum produto encontrado para "${searchTerm}"`
                    : 'Nenhum produto cadastrado'}
                </p>
                {searchTerm && (
                  <Button
                    variant="outline"
                    onClick={() => setSearchTerm("")}
                    className="mt-4 border-[#2a2a2a] text-white/60 hover:text-white"
                  >
                    Limpar busca
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Dialog responsivo */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="w-[95vw] max-w-3xl max-h-[90vh] overflow-y-auto bg-[#141414] border-[#2a2a2a] p-4 sm:p-6">
              <DialogHeader className="mb-4">
                <DialogTitle className="text-white text-lg sm:text-xl pr-8">
                  Gerenciar tamanhos - {selectedProduct?.name}
                </DialogTitle>
                <DialogDescription className="text-white/60 text-sm">
                  Adicione, remova ou ajuste o estoque de cada tamanho
                </DialogDescription>
              </DialogHeader>

              {selectedProduct && (
                <SizeStockManager
                  product={selectedProduct}
                  onUpdate={handleUpdateSizes}
                />
              )}

              <DialogFooter className="mt-6">
                <Button 
                  variant="outline" 
                  onClick={() => setDialogOpen(false)}
                  className="w-full sm:w-auto border-[#2a2a2a] text-white/60 hover:text-white"
                >
                  Fechar
                </Button>
              </DialogFooter>

              <DialogClose />
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
};

export default Estoque;