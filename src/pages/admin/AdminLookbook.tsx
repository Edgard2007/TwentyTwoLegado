import { useEffect, useState } from "react";
import supabase from "@/utils/supabase";
import { AdminSidebar } from "@/components/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Menu, X } from "lucide-react";

const AdminLookbook = () => {
  const [collections, setCollections] = useState([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [details, setDetails] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [cover, setCover] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [activeCollection, setActiveCollection] = useState(null);
  const [image, setImage] = useState(null);
  const [imageCaption, setImageCaption] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("lookbook_collections")
      .select("*")
      .order("position");

    if (error) {
      console.error("Erro ao carregar coleções:", error);
    } else {
      setCollections(data || []);
    }
    setLoading(false);
  };

  const generateSlug = (text) => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  useEffect(() => {
    if (title) {
      setSlug(generateSlug(title));
    }
  }, [title]);

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCover(file);
      const previewUrl = URL.createObjectURL(file);
      setCoverPreview(previewUrl);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
    }
  };

  // Upload para bucket de capas
  const uploadCoverToStorage = async (file, collectionSlug) => {
    try {
      const fileName = `${collectionSlug}/cover-${Date.now()}-${file.name
        .toLowerCase()
        .replace(/\s+/g, '-')}`;
      
      const { error: uploadError } = await supabase.storage
        .from("lookbookcapes")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("lookbookcapes")
        .getPublicUrl(fileName);

      return urlData.publicUrl;
    } catch (error) {
      console.error("Erro no upload da capa:", error);
      throw error;
    }
  };

  // Upload para bucket de imagens
  const uploadImageToStorage = async (file, collectionSlug, type = "image") => {
    try {
      const fileName = `${collectionSlug}/${type}-${Date.now()}-${file.name
        .toLowerCase()
        .replace(/\s+/g, '-')}`;
      
      const { error: uploadError } = await supabase.storage
        .from("lookbook")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("lookbook")
        .getPublicUrl(fileName);

      return urlData.publicUrl;
    } catch (error) {
      console.error("Erro no upload da imagem:", error);
      throw error;
    }
  };

  // Criar pasta da coleção
  const ensureCollectionFolderExists = async (collectionSlug) => {
    try {
      // Para o bucket lookbook
      const { data: lookbookList } = await supabase.storage
        .from("lookbook")
        .list(collectionSlug);

      if (!lookbookList) {
        const dummyFile = new File([""], ".keep", { type: "text/plain" });
        await supabase.storage
          .from("lookbook")
          .upload(`${collectionSlug}/.keep`, dummyFile);
      }

      // Para o bucket lookbookcapes
      const { data: capesList } = await supabase.storage
        .from("lookbookcapes")
        .list(collectionSlug);

      if (!capesList) {
        const dummyFile = new File([""], ".keep", { type: "text/plain" });
        await supabase.storage
          .from("lookbookcapes")
          .upload(`${collectionSlug}/.keep`, dummyFile);
      }

      return true;
    } catch (error) {
      console.warn("Aviso ao verificar/criar pasta:", error);
      return true;
    }
  };

  const createCollection = async () => {
    if (!cover || !title || !description) {
      alert("Preencha título, descrição e selecione uma capa");
      return;
    }

    setLoading(true);

    try {
      const collectionSlug = slug || generateSlug(title);
      
      // Verificar se slug já existe
      const { data: existingCollection } = await supabase
        .from("lookbook_collections")
        .select("slug")
        .eq("slug", collectionSlug)
        .single();

      if (existingCollection) {
        alert("Já existe uma coleção com este slug. Tente um título diferente.");
        setLoading(false);
        return;
      }

      await ensureCollectionFolderExists(collectionSlug);

      const coverUrl = await uploadCoverToStorage(cover, collectionSlug);

      // Dados ajustados para o schema correto
      const collectionData = {
        title: title.trim(),
        slug: collectionSlug,
        description: description.trim(),
        cover_image: coverUrl,
        subtitle: subtitle?.trim() || null,
        details: details?.trim() || null,
        release_date: releaseDate || null,
        position: collections.length + 1,
        active: true
      };

      console.log("Criando coleção com dados:", collectionData);

      const { data, error } = await supabase
        .from("lookbook_collections")
        .insert(collectionData)
        .select()
        .single();

      if (error) {
        console.error("Erro detalhado ao criar coleção:", error);
        throw error;
      }

      console.log("Coleção criada com sucesso:", data);

      // Limpar formulário
      setTitle("");
      setSlug("");
      setDescription("");
      setSubtitle("");
      setDetails("");
      setReleaseDate("");
      setCover(null);
      setCoverPreview("");
      
      // Recarregar coleções
      await loadCollections();
      
      alert("Coleção criada com sucesso!");
    } catch (error) {
      console.error("Erro ao criar coleção:", error);
      
      if (error.code === '23505') {
        alert("Erro: Este slug já existe. Tente um título diferente.");
      } else if (error.code === '42501') {
        alert("Erro de permissão. Verifique as políticas RLS da tabela lookbook_collections.");
      } else {
        alert("Erro ao criar coleção: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadImages = async (collection) => {
    if (!collection) return;
    
    setActiveCollection(collection);
    setLoading(true);

    const { data, error } = await supabase
      .from("lookbook_images")
      .select("*")
      .eq("collection_id", collection.id)
      .eq("active", true)
      .order("position");

    if (error) {
      console.error("Erro ao carregar imagens:", error);
    } else {
      setImages(data || []);
    }
    setLoading(false);
  };

  const uploadImage = async () => {
    if (!image || !activeCollection) {
      alert("Selecione uma imagem e uma coleção");
      return;
    }

    setLoading(true);

    try {
      await ensureCollectionFolderExists(activeCollection.slug);

      const imageUrl = await uploadImageToStorage(image, activeCollection.slug);

      // Dados ajustados para o schema correto
      const imageData = {
        image_url: imageUrl,
        collection_id: activeCollection.id,
        caption: imageCaption?.trim() || null,
        position: images.length + 1,
        active: true
      };

      const { error: insertError } = await supabase
        .from("lookbook_images")
        .insert(imageData);

      if (insertError) {
        console.error("Erro detalhado ao adicionar imagem:", insertError);
        throw insertError;
      }

      // Limpar formulário
      setImage(null);
      setImageCaption("");
      setImagePreview("");
      
      // Recarregar imagens
      await loadImages(activeCollection);
      
      alert("Imagem adicionada com sucesso!");
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      alert("Erro ao fazer upload: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Função para deletar imagem
  const deleteImageFromStorage = async (imageUrl) => {
    try {
      const url = new URL(imageUrl);
      const pathParts = url.pathname.split('/');
      const bucketName = pathParts[1];
      const filePath = pathParts.slice(2).join('/');
      
      const { error } = await supabase.storage
        .from(bucketName)
        .remove([filePath]);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Erro ao deletar do storage:", error);
      return false;
    }
  };

  const deleteImage = async (imageId, imageUrl) => {
    if (!confirm("Tem certeza que deseja excluir esta imagem?")) return;

    setLoading(true);
    
    try {
      // Deletar do storage
      await deleteImageFromStorage(imageUrl);

      // Marcar como inativo no banco (soft delete)
      const { error } = await supabase
        .from("lookbook_images")
        .update({ active: false })
        .eq("id", imageId);

      if (error) throw error;

      await loadImages(activeCollection);
      alert("Imagem excluída com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir imagem:", error);
      alert("Erro ao excluir imagem: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleCollectionStatus = async (collectionId, currentStatus) => {
    setLoading(true);
    
    try {
      const { error } = await supabase
        .from("lookbook_collections")
        .update({ active: !currentStatus })
        .eq("id", collectionId);

      if (error) {
        console.error("Erro ao alterar status:", error);
        throw error;
      }

      // Recarregar coleções
      await loadCollections();
      
      // Atualizar coleção ativa se necessário
      if (activeCollection?.id === collectionId) {
        const { data: updatedCollection } = await supabase
          .from("lookbook_collections")
          .select("*")
          .eq("id", collectionId)
          .single();
        
        if (updatedCollection) {
          setActiveCollection(updatedCollection);
        }
      }
      
      alert("Status da coleção atualizado!");
    } catch (error) {
      console.error("Erro completo ao alterar status:", error);
      alert("Erro ao alterar status da coleção");
    } finally {
      setLoading(false);
    }
  };

  // Função de teste para verificar a conexão
  const testConnection = async () => {
    try {
      const { data, error } = await supabase
        .from("lookbook_collections")
        .select("id")
        .limit(1);
      
      if (error) {
        console.error("Erro na conexão:", error);
        alert("Erro na conexão: " + error.message);
      } else {
        console.log("Conexão OK. Dados:", data);
        alert("Conexão com o banco está OK!");
      }
    } catch (error) {
      console.error("Erro no teste de conexão:", error);
      alert("Erro no teste de conexão: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Menu Toggle Button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors lg:hidden"
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay para mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex">
        {/* Sidebar */}
        <div
          className={`fixed lg:relative z-40 h-screen transition-transform duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0`}
        >
          <AdminSidebar onClose={() => setSidebarOpen(false)} />
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8 space-y-8 transition-all duration-300">
          {/* Header */}
          <div className="flex justify-between items-center pt-4 lg:pt-0">
            <div>
              <h1 className="text-3xl font-bold uppercase bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Lookbook Admin
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                Gerencie suas coleções de lookbook
              </p>
              <button
                onClick={testConnection}
                className="mt-2 text-xs px-3 py-1 bg-gray-800 rounded hover:bg-gray-700"
              >
                Testar Conexão
              </button>
            </div>
            <div className="text-sm text-gray-400 hidden lg:block">
              {loading ? "Carregando..." : `${collections.length} coleções`}
            </div>
          </div>

          {/* Criar nova coleção */}
          <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">
                Criar Nova Coleção
              </h2>
              <div className="text-xs text-gray-400 px-3 py-1 bg-gray-800 rounded-full">
                Campos obrigatórios: Título, Descrição, Capa
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Coluna esquerda */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Título *
                  </label>
                  <Input
                    placeholder="Nome da coleção"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-gray-800 border-gray-700 text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Slug *
                  </label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full bg-gray-800 border-gray-700 text-white"
                    placeholder="slug-da-colecao"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Subtítulo
                  </label>
                  <Input
                    placeholder="Subtítulo opcional"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    className="w-full bg-gray-800 border-gray-700 text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Data de Lançamento
                  </label>
                  <Input
                    type="date"
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    className="w-full bg-gray-800 border-gray-700 text-white"
                  />
                </div>
              </div>

              {/* Coluna direita */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Imagem de Capa *
                  </label>
                  <div className="flex items-center space-x-4">
                    <label className="flex-1 cursor-pointer">
                      <div className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg hover:bg-gray-700 transition-colors text-center">
                        {cover ? "Trocar Arquivo" : "Selecionar Arquivo"}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverChange}
                        className="hidden"
                      />
                    </label>
                    {coverPreview && (
                      <div className="w-20 h-20 border-2 border-gray-700 rounded-lg overflow-hidden">
                        <img
                          src={coverPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Descrição *
                  </label>
                  <Textarea
                    placeholder="Descrição da coleção"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    className="w-full bg-gray-800 border-gray-700 text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Detalhes
                  </label>
                  <Textarea
                    placeholder="Detalhes adicionais"
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    rows={2}
                    className="w-full bg-gray-800 border-gray-700 text-white"
                  />
                </div>
              </div>
            </div>

            <Button 
              onClick={createCollection} 
              disabled={loading || !cover || !title || !description}
              className="w-full lg:w-auto bg-white text-black hover:bg-gray-200 font-semibold px-8 py-3 rounded-lg"
            >
              {loading ? "Criando..." : "Criar Coleção"}
            </Button>
          </div>

          {/* Lista de coleções */}
          <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-white">
                Coleções Existentes
              </h2>
              <div className="text-sm text-gray-400">
                {loading ? "Carregando..." : `${collections.length} coleções`}
              </div>
            </div>
            
            {collections.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-800 rounded-xl">
                <p className="text-gray-400">Nenhuma coleção criada ainda</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collections.map((col) => (
                  <div 
                    key={col.id} 
                    className={`bg-gray-800/50 border rounded-xl overflow-hidden cursor-pointer transition-all hover:border-gray-600 ${
                      activeCollection?.id === col.id 
                        ? 'ring-2 ring-white border-gray-600' 
                        : 'border-gray-800'
                    }`}
                    onClick={() => loadImages(col)}
                  >
                    <div className="relative">
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={col.cover_image}
                          alt={col.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="absolute top-3 right-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCollectionStatus(col.id, col.active);
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded-full ${
                            col.active 
                              ? 'bg-green-500/20 text-green-400' 
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {col.active ? 'Ativo' : 'Inativo'}
                        </button>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-lg text-white">
                        {col.title}
                      </h3>
                      {col.subtitle && (
                        <p className="text-gray-400 text-sm">{col.subtitle}</p>
                      )}
                      <p className="text-gray-500 text-sm mt-2 line-clamp-2">
                        {col.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fotos da coleção selecionada */}
          {activeCollection && (
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800 p-6 space-y-6">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    {activeCollection.title}
                  </h2>
                  <p className="text-gray-500 text-sm mt-2">
                    {activeCollection.description}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setActiveCollection(null);
                      setImages([]);
                    }}
                    className="border-gray-700 text-gray-300 hover:bg-gray-800"
                  >
                    Voltar
                  </Button>
                  <div className="text-sm text-gray-400 px-3 py-2 bg-gray-800 rounded-lg">
                    {images.length} {images.length === 1 ? 'foto' : 'fotos'}
                  </div>
                </div>
              </div>

              {/* Adicionar nova imagem */}
              <div className="border-t border-gray-800 pt-6">
                <h3 className="text-lg font-medium text-white mb-4">
                  Adicionar Nova Foto
                </h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Selecione a Imagem *
                      </label>
                      <div className="flex items-center space-x-4">
                        <label className="flex-1 cursor-pointer">
                          <div className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg hover:bg-gray-700 transition-colors text-center">
                            {image ? "Trocar Imagem" : "Escolher Imagem"}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                          />
                        </label>
                        {imagePreview && (
                          <div className="w-24 h-24 border-2 border-gray-700 rounded-lg overflow-hidden">
                            <img
                              src={imagePreview}
                              alt="Preview"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Legenda (opcional)
                      </label>
                      <Input
                        placeholder="Legenda para a imagem"
                        value={imageCaption}
                        onChange={(e) => setImageCaption(e.target.value)}
                        className="w-full bg-gray-800 border-gray-700 text-white"
                      />
                    </div>

                    <Button 
                      onClick={uploadImage} 
                      disabled={loading || !image}
                      className="w-full bg-white text-black hover:bg-gray-200 font-semibold py-3 rounded-lg"
                    >
                      {loading ? "Enviando..." : "Adicionar Foto"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Grid de imagens */}
              {images.length > 0 && (
                <div className="border-t border-gray-800 pt-6">
                  <h3 className="text-lg font-medium text-white mb-4">
                    Fotos da Coleção
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {images.map((img) => (
                      <div key={img.id} className="relative">
                        <div className="aspect-square overflow-hidden rounded-lg border border-gray-800">
                          <img
                            src={img.image_url}
                            alt={img.caption || `Imagem ${img.position}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="absolute top-2 right-2">
                          <button
                            onClick={() => deleteImage(img.id, img.image_url)}
                            className="bg-red-500 hover:bg-red-600 text-white text-xs px-3 py-1 rounded"
                            disabled={loading}
                          >
                            {loading ? "..." : "Excluir"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminLookbook;