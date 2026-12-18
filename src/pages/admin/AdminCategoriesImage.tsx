// admin/categories-images.tsx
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
import { Label } from "@/components/ui/label";
import supabase from "@/utils/supabase";
import { useEffect, useState } from "react";
import { 
  Menu, X, Upload, Loader2, Save, Image as ImageIcon, Search,
  ChevronLeft, ChevronRight, Check, AlertCircle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/logo.png";

const AdminCategoriesImages = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [openPreview, setOpenPreview] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<number | null>(null);
  
  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Responsividade
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      
      if (window.innerWidth < 640) {
        setItemsPerPage(4);
      } else if (window.innerWidth < 1024) {
        setItemsPerPage(6);
      } else {
        setItemsPerPage(8);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (windowWidth < 1024) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
    }
  }, [windowWidth]);

  // Carregar categorias
  const loadCategories = async () => {
    setLoading(true);
    
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, image_url, created_at")
      .order("name", { ascending: true });

    if (error) {
      console.error("Erro ao carregar categorias:", error);
      setLoading(false);
      return;
    }

    const categoriesWithImages = (data || []).map(cat => ({
      ...cat,
      image_url: cat.image_url || null,
      hasImage: !!cat.image_url
    }));

    setCategories(categoriesWithImages);
    setFilteredCategories(categoriesWithImages);
    setCurrentPage(1);
    setLoading(false);
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Filtrar categorias
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCategories(categories);
    } else {
      const searchLower = searchTerm.toLowerCase().trim();
      const filtered = categories.filter(cat => 
        cat.name.toLowerCase().includes(searchLower) ||
        (cat.slug && cat.slug.toLowerCase().includes(searchLower))
      );
      setFilteredCategories(filtered);
    }
    setCurrentPage(1);
  }, [searchTerm, categories]);

  // Paginação
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentCategories = filteredCategories.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredCategories.length / itemsPerPage);

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Upload de imagem
  const handleImageSelect = (category: any, file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Arquivo não é uma imagem válida');
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      alert('Arquivo excede o limite de 5MB');
      return;
    }

    setSelectedCategory(category);
    setUploadFile(file);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewImage(reader.result as string);
    };
    reader.readAsDataURL(file);
    
    setOpenPreview(true);
  };

  // Salvar imagem da categoria
  const handleSaveImage = async () => {
    if (!selectedCategory || !uploadFile) return;

    setSaving(selectedCategory.id);

    try {
      // Upload da imagem para o storage
      const fileExt = uploadFile.name.split('.').pop();
      const fileName = `category-${selectedCategory.id}-${Date.now()}.${fileExt}`;
      const filePath = `categories/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('category-images')
        .upload(filePath, uploadFile);

      if (uploadError) {
        console.error('Erro no upload:', uploadError);
        alert('Erro ao fazer upload da imagem');
        setSaving(null);
        return;
      }

      // Obter URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('category-images')
        .getPublicUrl(filePath);

      // Atualizar a categoria com a nova URL da imagem
      const { error: updateError } = await supabase
        .from('categories')
        .update({ image_url: publicUrl })
        .eq('id', selectedCategory.id);

      if (updateError) {
        console.error('Erro ao atualizar categoria:', updateError);
        alert('Erro ao salvar imagem no banco de dados');
        setSaving(null);
        return;
      }

      // Atualizar lista local
      setCategories(prev => prev.map(cat => 
        cat.id === selectedCategory.id 
          ? { ...cat, image_url: publicUrl, hasImage: true }
          : cat
      ));

      // Mostrar feedback de sucesso
      setSaveSuccess(selectedCategory.id);
      setTimeout(() => setSaveSuccess(null), 2000);

      // Fechar modal
      setOpenPreview(false);
      setPreviewImage(null);
      setUploadFile(null);
      setSelectedCategory(null);

    } catch (error) {
      console.error('Erro ao salvar imagem:', error);
      alert('Erro ao processar a imagem');
    } finally {
      setSaving(null);
    }
  };

  // Remover imagem da categoria
  const handleRemoveImage = async (category: any) => {
    if (!confirm(`Tem certeza que deseja remover a imagem da categoria "${category.name}"?`)) return;

    setSaving(category.id);

    try {
      const { error } = await supabase
        .from('categories')
        .update({ image_url: null })
        .eq('id', category.id);

      if (error) {
        console.error('Erro ao remover imagem:', error);
        alert('Erro ao remover imagem');
        setSaving(null);
        return;
      }

      // Atualizar lista local
      setCategories(prev => prev.map(cat => 
        cat.id === category.id 
          ? { ...cat, image_url: null, hasImage: false }
          : cat
      ));

      setSaveSuccess(category.id);
      setTimeout(() => setSaveSuccess(null), 2000);

    } catch (error) {
      console.error('Erro ao remover imagem:', error);
      alert('Erro ao remover imagem');
    } finally {
      setSaving(null);
    }
  };

  // Renderizar imagem da categoria
  const renderCategoryImage = (category: any) => {
    if (category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = logo;
          }}
        />
      );
    }
    
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-800 p-4">
        <ImageIcon className="w-10 h-10 text-gray-600 mb-2" />
        <p className="text-xs text-gray-500 text-center">Sem imagem</p>
      </div>
    );
  };

  // Renderizar paginação
  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const isMobile = windowWidth < 640;
    const maxVisiblePages = isMobile ? 3 : 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    const pageNumbers = [];
    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 sm:mt-8">
        <div className="text-xs sm:text-sm text-gray-400 order-2 sm:order-1">
          Mostrando {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredCategories.length)} de {filteredCategories.length} categorias
        </div>
        
        <div className="flex items-center gap-1 sm:gap-2 order-1 sm:order-2">
          <Button
            variant="outline"
            size={isMobile ? "sm" : "default"}
            onClick={prevPage}
            disabled={currentPage === 1}
            className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
            {!isMobile && <span className="ml-1">Anterior</span>}
          </Button>

          <div className="flex items-center gap-1">
            {startPage > 1 && (
              <>
                <Button
                  variant="outline"
                  size={isMobile ? "sm" : "default"}
                  onClick={() => paginate(1)}
                  className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                >
                  1
                </Button>
                {startPage > 2 && <span className="text-gray-500 px-1">...</span>}
              </>
            )}

            {pageNumbers.map(number => (
              <Button
                key={number}
                variant={currentPage === number ? "default" : "outline"}
                size={isMobile ? "sm" : "default"}
                onClick={() => paginate(number)}
                className={currentPage === number 
                  ? "bg-white text-black hover:bg-gray-200" 
                  : "border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                }
              >
                {number}
              </Button>
            ))}

            {endPage < totalPages && (
              <>
                {endPage < totalPages - 1 && <span className="text-gray-500 px-1">...</span>}
                <Button
                  variant="outline"
                  size={isMobile ? "sm" : "default"}
                  onClick={() => paginate(totalPages)}
                  className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                >
                  {totalPages}
                </Button>
              </>
            )}
          </div>

          <Button
            variant="outline"
            size={isMobile ? "sm" : "default"}
            onClick={nextPage}
            disabled={currentPage === totalPages}
            className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white disabled:opacity-50"
          >
            {!isMobile && <span className="mr-1">Próximo</span>}
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Mobile sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-3 left-3 sm:top-4 sm:left-4 z-50 p-1.5 sm:p-2 bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors lg:hidden"
      >
        {sidebarOpen ? <X size={20} className="sm:w-6 sm:h-6" /> : <Menu size={20} className="sm:w-6 sm:h-6" />}
      </button>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex min-h-screen">
        {/* Sidebar */}
        <div
          className={`fixed lg:relative z-40 h-screen transition-all duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0`}
        >
          <AdminSidebar onClose={() => setSidebarOpen(false)} />
        </div>

        {/* Main content */}
        <main className="flex-1 w-full lg:w-auto p-3 sm:p-4 lg:p-8 transition-all duration-300 overflow-x-hidden">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold uppercase bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Imagens das Categorias
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 mt-0.5 sm:mt-1">
                Gerencie as imagens que aparecem na página inicial
              </p>
            </div>

            {/* Search */}
            <div className="w-full sm:w-auto">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Pesquisar categorias..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full sm:w-80 bg-gray-800 border-gray-700 text-white placeholder-gray-500 pl-9 pr-8 text-sm"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Loading state */}
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
          ) : (
            <>
              {/* Categories grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {currentCategories.length === 0 ? (
                  <Card className="col-span-full bg-gray-900/50 backdrop-blur-sm border-gray-800">
                    <CardContent className="p-6 sm:p-8 text-center">
                      {searchTerm ? (
                        <>
                          <p className="text-gray-400 text-sm sm:text-base">
                            Nenhuma categoria encontrada para "<span className="text-white font-medium">{searchTerm}</span>"
                          </p>
                          <Button 
                            onClick={() => setSearchTerm("")}
                            variant="outline"
                            className="mt-4 border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
                          >
                            <X className="w-4 h-4 mr-2" /> Limpar pesquisa
                          </Button>
                        </>
                      ) : (
                        <p className="text-gray-400 text-sm sm:text-base">Nenhuma categoria cadastrada.</p>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  currentCategories.map((category) => (
                    <Card 
                      key={category.id} 
                      className="group overflow-hidden bg-gray-900/50 backdrop-blur-sm border-gray-800 hover:border-gray-700 transition-all duration-300"
                    >
                      <CardContent className="p-0">
                        <div className="flex flex-col h-full">
                          {/* Image container */}
                          <div className="relative aspect-square w-full overflow-hidden bg-gray-800">
                            {renderCategoryImage(category)}
                            
                            {/* Badge indicating if has image */}
                            {category.hasImage && (
                              <Badge className="absolute top-2 left-2 bg-green-600/90 text-white text-xs border-0">
                                <Check className="w-3 h-3 mr-1" /> Com imagem
                              </Badge>
                            )}

                            {/* Save success indicator */}
                            {saveSuccess === category.id && (
                              <div className="absolute inset-0 bg-green-600/20 flex items-center justify-center backdrop-blur-sm">
                                <div className="bg-green-600 text-white p-2 rounded-full">
                                  <Check className="w-6 h-6" />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Category info */}
                          <div className="flex-1 p-3 sm:p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h3 className="font-semibold text-sm sm:text-base text-white line-clamp-2 flex-1">
                                {category.name}
                              </h3>
                            </div>

                            <p className="text-xs text-gray-400 mb-3">
                              Slug: /{category.slug || category.name.toLowerCase().replace(/\s+/g, '-')}
                            </p>

                            {/* Action buttons */}
                            <div className="flex flex-col gap-2">
                              {/* Upload button */}
                              <div className="relative">
                                <input
                                  type="file"
                                  id={`file-${category.id}`}
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      handleImageSelect(category, e.target.files[0]);
                                    }
                                  }}
                                  className="hidden"
                                  disabled={saving === category.id}
                                />
                                <label
                                  htmlFor={`file-${category.id}`}
                                  className={`flex items-center justify-center gap-2 w-full px-3 py-2 rounded-md text-xs sm:text-sm cursor-pointer transition-colors ${
                                    saving === category.id
                                      ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                                      : category.hasImage
                                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                        : 'bg-green-600 hover:bg-green-700 text-white'
                                  }`}
                                >
                                  {saving === category.id ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      Salvando...
                                    </>
                                  ) : (
                                    <>
                                      <Upload className="w-3.5 h-3.5" />
                                      {category.hasImage ? 'Trocar Imagem' : 'Adicionar Imagem'}
                                    </>
                                  )}
                                </label>
                              </div>

                              {/* Remove button (only if has image) */}
                              {category.hasImage && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRemoveImage(category)}
                                  disabled={saving === category.id}
                                  className="border-red-900/30 text-red-400 hover:bg-red-950/30 hover:text-red-300 text-xs sm:text-sm"
                                >
                                  {saving === category.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />
                                  ) : (
                                    <ImageIcon className="w-3.5 h-3.5 mr-2" />
                                  )}
                                  Remover Imagem
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>

              {/* Pagination */}
              {renderPagination()}

              {/* Status bar */}
              <div className="mt-6 sm:mt-8 pt-4 border-t border-gray-800 flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3 text-xs sm:text-sm text-gray-400">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    Total: <span className="font-semibold text-white">{filteredCategories.length}</span> categorias
                  </div>
                  <div className="w-px h-4 bg-gray-800 hidden sm:block"></div>
                  <div>
                    Com imagem: <span className="font-semibold text-green-400">
                      {categories.filter(c => c.hasImage).length}
                    </span>
                  </div>
                  <div className="w-px h-4 bg-gray-800 hidden sm:block"></div>
                  <div>
                    Sem imagem: <span className="font-semibold text-red-400">
                      {categories.filter(c => !c.hasImage).length}
                    </span>
                  </div>
                </div>
                
                <Badge variant="outline" className="bg-gray-800/50 text-gray-300 border-gray-700">
                  Tamanho recomendado: 600x600px
                </Badge>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Preview Dialog */}
      <Dialog open={openPreview} onOpenChange={setOpenPreview}>
        <DialogContent className="w-[95vw] sm:w-full max-w-md bg-gray-900 text-white border-gray-800 p-4 sm:p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-white text-lg sm:text-xl font-bold">
              Visualizar Imagem
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Image preview */}
            <div className="relative aspect-square w-full bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
              {previewImage ? (
                <img
                  src={previewImage}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-12 h-12 text-gray-600" />
                </div>
              )}
            </div>

            {/* Category info */}
            {selectedCategory && (
              <div className="space-y-2">
                <Label className="text-gray-300 text-sm">Categoria</Label>
                <p className="text-white font-medium text-base bg-gray-800 p-2 rounded-md">
                  {selectedCategory.name}
                </p>
              </div>
            )}

            {/* Image details */}
            {uploadFile && (
              <div className="bg-gray-800/50 p-3 rounded-md space-y-1">
                <p className="text-xs text-gray-400">
                  <span className="font-medium">Nome:</span> {uploadFile.name}
                </p>
                <p className="text-xs text-gray-400">
                  <span className="font-medium">Tamanho:</span> {(uploadFile.size / 1024).toFixed(2)} KB
                </p>
                <p className="text-xs text-gray-400">
                  <span className="font-medium">Tipo:</span> {uploadFile.type}
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="mt-6 flex-col xs:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setOpenPreview(false);
                setPreviewImage(null);
                setUploadFile(null);
                setSelectedCategory(null);
              }}
              className="w-full xs:w-auto border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSaveImage}
              disabled={saving !== null}
              className="w-full xs:w-auto bg-white text-black hover:bg-gray-200 text-sm sm:text-base disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Salvar Imagem
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCategoriesImages;