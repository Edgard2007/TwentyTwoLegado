// AdminTopSelling.tsx
import { AdminSidebar } from "@/components/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import supabase from "@/utils/supabase";
import { useEffect, useState } from "react";
import { 
  Plus, 
  Trash2, 
  Menu, 
  X, 
  ChevronLeft, 
  ChevronRight,
  TrendingUp,
  Search,
  Check,
  Filter
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AdminTopSelling = () => {
  const [topSellingProducts, setTopSellingProducts] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [showOutOfStock, setShowOutOfStock] = useState(true);
  
  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(6);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Responsividade
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      if (window.innerWidth < 640) setItemsPerPage(4);
      else if (window.innerWidth < 1024) setItemsPerPage(6);
      else setItemsPerPage(9);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (windowWidth < 1024) setSidebarOpen(false);
    else setSidebarOpen(true);
  }, [windowWidth]);

  // Carregar dados
  const loadData = async () => {
    setLoading(true);
    try {
      // Buscar todos os produtos
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, name, price, image_url, discount_price, stock")
        .order("name");

      if (productsError) throw productsError;

      // Buscar configuração dos mais vendidos
      const { data: config, error: configError } = await supabase
        .from("site_config")
        .select("value")
        .eq("key", "top_selling_products")
        .single();

      if (configError && configError.code !== 'PGRST116') { // PGRST116 = não encontrado
        console.error("Erro ao buscar config:", configError);
      }

      let topSellingIds = [];
      if (config?.value) {
        topSellingIds = typeof config.value === 'string' 
          ? JSON.parse(config.value) 
          : config.value;
      }

      setAllProducts(products || []);
      
      // Filtrar produtos que estão nos mais vendidos
      const topProducts = (products || []).filter(p => topSellingIds.includes(p.id));
      setTopSellingProducts(topProducts);
      
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Salvar seleção
  const handleSaveSelection = async () => {
    try {
      const { error } = await supabase
        .from("site_config")
        .upsert({ 
          key: "top_selling_products", 
          value: selectedProducts 
        }, { 
          onConflict: 'key' 
        });

      if (error) throw error;

      // Atualizar lista
      const selectedProductsData = allProducts.filter(p => selectedProducts.includes(p.id));
      setTopSellingProducts(selectedProductsData);
      setOpen(false);
      setSelectedProducts([]);
      setSearchTerm("");
      
      alert("Produtos mais vendidos atualizados com sucesso!");
    } catch (error) {
      console.error("Erro ao salvar:", error);
      alert("Erro ao salvar. Tente novamente.");
    }
  };

  // Abrir diálogo de seleção
  const openSelectionDialog = () => {
    setSelectedProducts(topSellingProducts.map(p => p.id));
    setOpen(true);
  };

  // Toggle seleção de produto
  const toggleProduct = (productId: string) => {
    setSelectedProducts(prev => 
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  // Remover da lista
  const removeFromTopSelling = async (productId: string, productName: string) => {
    if (!confirm(`Remover "${productName}" dos mais vendidos?`)) return;

    try {
      const newIds = topSellingProducts
        .filter(p => p.id !== productId)
        .map(p => p.id);

      const { error } = await supabase
        .from("site_config")
        .upsert({ 
          key: "top_selling_products", 
          value: newIds 
        }, { 
          onConflict: 'key' 
        });

      if (error) throw error;

      setTopSellingProducts(prev => prev.filter(p => p.id !== productId));
      
    } catch (error) {
      console.error("Erro ao remover:", error);
      alert("Erro ao remover produto.");
    }
  };

  // Filtrar produtos disponíveis
  const filteredProducts = allProducts.filter(product => {
    // Filtro por nome
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Filtro por estoque (se showOutOfStock for true, mostra todos; se false, só com estoque)
    const matchesStock = showOutOfStock ? true : (product.stock > 0);
    
    return matchesSearch && matchesStock;
  });

  // Paginação
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentProducts = topSellingProducts.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(topSellingProducts.length / itemsPerPage);

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render paginação
  const renderPagination = () => {
    if (totalPages <= 1) return null;

    return (
      <div className="flex items-center justify-between gap-4 mt-6">
        <div className="text-sm text-gray-400">
          Mostrando {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, topSellingProducts.length)} de {topSellingProducts.length}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => paginate(currentPage - 1)}
            disabled={currentPage === 1}
            className="border-gray-700 text-gray-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-gray-400">
            {currentPage} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => paginate(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="border-gray-700 text-gray-300"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Menu Toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-3 left-3 z-50 p-2 bg-gray-900 rounded-lg lg:hidden"
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/80 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex">
        <div className={`fixed lg:relative z-40 h-screen transition-all ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
          <AdminSidebar onClose={() => setSidebarOpen(false)} />
        </div>

        <main className="flex-1 p-4 lg:p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-8 h-8 text-red-500" />
                <h1 className="text-2xl lg:text-3xl font-bold">Produtos Mais Vendidos</h1>
              </div>
              <p className="text-gray-400 mt-1">Selecione manualmente os produtos em destaque</p>
            </div>

            <Button onClick={openSelectionDialog} className="bg-white text-black hover:bg-gray-200">
              <Plus className="w-4 h-4 mr-2" /> Selecionar Produtos
            </Button>
          </div>

          {/* Instruções */}
          <div className="mb-4 p-4 bg-gray-900/50 border border-gray-800 rounded-lg">
            <p className="text-sm text-gray-400">
              Selecione até 8 produtos para aparecerem como "Mais Vendidos" na página inicial.
              A ordem de seleção define a ordem de exibição.
            </p>
          </div>

          {/* Lista de Produtos */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-white"></div>
            </div>
          ) : topSellingProducts.length === 0 ? (
            <Card className="bg-gray-900/50 border-gray-800">
              <CardContent className="p-8 text-center">
                <TrendingUp className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 mb-4">Nenhum produto selecionado como mais vendido</p>
                <Button onClick={openSelectionDialog} className="bg-white text-black hover:bg-gray-200">
                  <Plus className="w-4 h-4 mr-2" /> Selecionar Produtos
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {currentProducts.map((product, index) => (
                  <Card key={product.id} className="bg-gray-900/50 border-gray-800">
                    <CardContent className="p-4">
                      <div className="flex gap-3">
                        {/* Imagem */}
                        <div className="w-20 h-20 bg-gray-800 rounded overflow-hidden flex-shrink-0">
                          {product.image_url ? (
                            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <span className="text-xs text-gray-500">Sem img</span>
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-semibold text-sm truncate">{product.name}</h3>
                              <p className="text-xs text-gray-400 mt-1">ID: {product.id}</p>
                              {product.stock <= 0 && (
                                <Badge variant="outline" className="mt-1 text-xs border-red-500 text-red-400">
                                  Sem estoque
                                </Badge>
                              )}
                            </div>
                            <Badge className="bg-red-600 text-xs shrink-0">#{indexOfFirstItem + index + 1}</Badge>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-sm font-bold">R$ {product.price.toFixed(2)}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFromTopSelling(product.id, product.name)}
                              className="text-red-400 hover:text-red-300 h-8 px-2"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {renderPagination()}
            </>
          )}

          {/* Dialog de Seleção */}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="max-w-3xl bg-gray-900 text-white border-gray-800 max-h-[90vh] overflow-y-auto p-0">
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="text-xl">Selecionar Produtos Mais Vendidos</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 mt-4">
                  <p className="text-sm text-gray-400">
                    Selecione até 8 produtos. A ordem de seleção será a ordem de exibição.
                  </p>

                  {/* Busca */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-4 h-4" />
                    <Input
                      placeholder="Buscar produtos..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-gray-800 border-gray-700"
                    />
                  </div>

                  {/* Filtros e Contador */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-gray-500" />
                      <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showOutOfStock}
                          onChange={(e) => setShowOutOfStock(e.target.checked)}
                          className="rounded border-gray-700 bg-gray-800 text-green-500 focus:ring-green-500"
                        />
                        Mostrar produtos sem estoque
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-400">
                        {selectedProducts.length} de 8 selecionados
                      </span>
                      {selectedProducts.length > 8 && (
                        <span className="text-xs text-red-400">Máximo excedido</span>
                      )}
                    </div>
                  </div>

                  {/* Grade de Produtos - COM SCROLL */}
                  <div className="h-[400px] overflow-y-auto border border-gray-800 rounded-lg p-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map((product) => (
                          <div
                            key={product.id}
                            onClick={() => {
                              if (selectedProducts.length >= 8 && !selectedProducts.includes(product.id)) {
                                alert("Você só pode selecionar até 8 produtos");
                                return;
                              }
                              toggleProduct(product.id);
                            }}
                            className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                              selectedProducts.includes(product.id)
                                ? 'border-green-500 bg-green-500/10'
                                : 'border-gray-800 hover:border-gray-700 bg-gray-800/50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {product.image_url ? (
                                <img src={product.image_url} alt={product.name} className="w-12 h-12 object-cover rounded" />
                              ) : (
                                <div className="w-12 h-12 bg-gray-800 rounded flex items-center justify-center">
                                  <span className="text-xs text-gray-500">Img</span>
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="text-sm font-medium truncate">{product.name}</p>
                                  {product.stock <= 0 && (
                                    <span className="text-[10px] text-red-400 ml-1 shrink-0">(sem estoque)</span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-400">R$ {product.price.toFixed(2)}</p>
                              </div>
                              {selectedProducts.includes(product.id) && (
                                <Check className="w-5 h-5 text-green-500 shrink-0" />
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-2 p-8 text-center text-gray-400">
                          Nenhum produto encontrado
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Total de produtos */}
                  <p className="text-xs text-gray-500">
                    Total: {filteredProducts.length} produtos disponíveis
                  </p>
                </div>

                <DialogFooter className="mt-6">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setOpen(false);
                      setSearchTerm("");
                      setShowOutOfStock(true);
                    }}
                    className="border-gray-700 text-gray-300"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleSaveSelection}
                    disabled={selectedProducts.length === 0 || selectedProducts.length > 8}
                    className="bg-white text-black hover:bg-gray-200 disabled:opacity-50"
                  >
                    Salvar Seleção ({selectedProducts.length})
                  </Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>

          {/* Status */}
          <div className="mt-8 pt-4 border-t border-gray-800 flex flex-wrap justify-between items-center gap-4 text-xs text-gray-400">
            <div>
              Total: <span className="font-semibold text-white">{topSellingProducts.length}</span> produtos selecionados
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{topSellingProducts.filter(p => p.stock > 0).length} em estoque</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span>{topSellingProducts.filter(p => p.stock <= 0).length} sem estoque</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminTopSelling;