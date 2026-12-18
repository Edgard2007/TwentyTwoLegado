// blog.tsx - Versão corrigida com o nome correto do componente
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import supabase from "@/utils/supabase";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

interface Collection {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  cover_image: string;
  release_date: string;
  position: number;
  details?: string;
}

interface LookbookImage {
  id: string;
  image_url: string;
  caption?: string;
  position: number;
  collection_id?: string;
}

const Blog = () => {
  const [searchParams] = useSearchParams();
  const lookbookSlug = searchParams.get("lookbook");
  
  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [currentCollection, setCurrentCollection] = useState<Collection | null>(null);
  const [currentImages, setCurrentImages] = useState<LookbookImage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Buscar todas as coleções ativas
        const { data: collectionsData, error: collectionsError } = await supabase
          .from("lookbook_collections")
          .select("*")
          .eq("active", true)
          .order("position", { ascending: true });

        if (collectionsError) {
          console.error("Erro ao buscar coleções:", collectionsError);
          return;
        }

        setAllCollections(collectionsData || []);

        // Se tiver slug na URL, buscar essa coleção específica
        if (lookbookSlug) {
          // Encontrar a coleção pelo slug na lista que já temos
          const collectionFromList = collectionsData?.find(
            (collection) => collection.slug === lookbookSlug
          );

          if (collectionFromList) {
            setCurrentCollection(collectionFromList);
            
            // Buscar imagens dessa coleção específica
            const { data: imagesData, error: imagesError } = await supabase
              .from("lookbook_images")
              .select("*")
              .eq("collection_id", collectionFromList.id)
              .eq("active", true)
              .order("position", { ascending: true });

            if (imagesError) {
              console.error("Erro ao buscar imagens:", imagesError);
            } else {
              setCurrentImages(imagesData || []);
            }
          }
        }
      } catch (error) {
        console.error("Erro:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [lookbookSlug]);

  // Função para formatar data
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear().toString();
      return `${month}/${year}`;
    } catch {
      return "";
    }
  };

  // Formatar data completa
  const formatFullDate = (dateString: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear().toString();
      return `${day}/${month}/${year}`;
    } catch {
      return "";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <Header />

      <main className="pt-32 pb-24 px-4 md:px-8">
        {/* Título principal */}
        <div className="max-w-6xl mx-auto mb-12">
          <h1 className="text-4xl md:text-6xl font-bold uppercase tracking-[0.2em] text-white text-center mb-4">
            Lookbook
          </h1>
          <div className="h-px w-32 bg-white mx-auto"></div>
        </div>

        {/* Renderização condicional baseada na coleção atual */}
        {currentCollection ? (
          // SE HOUVER UMA COLEÇÃO ESPECÍFICA SELECIONADA
          <div className="max-w-7xl mx-auto">
            {/* Cabeçalho da coleção */}
            <div className="mb-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 border-b border-gray-800 pb-8">
                <div>
                  <h2 className="text-3xl md:text-4xl font-bold uppercase tracking-wider text-white mb-2">
                    {currentCollection.title}
                  </h2>
                  {currentCollection.subtitle && (
                    <p className="text-xl italic text-gray-300">{currentCollection.subtitle}</p>
                  )}
                </div>
                
                {currentCollection.release_date && (
                  <div className="mt-4 md:mt-0">
                    <span className="text-lg font-medium text-white bg-gray-900 px-4 py-2 rounded">
                      {formatFullDate(currentCollection.release_date)}
                    </span>
                  </div>
                )}
              </div>

              {/* Descrição completa */}
              {currentCollection.description && (
                <div className="max-w-4xl mb-16">
                  <p className="text-lg md:text-xl text-gray-300 leading-relaxed whitespace-pre-line">
                    {currentCollection.description}
                  </p>
                </div>
              )}
            </div>

            {/* Grid 3x3 com todas as imagens da coleção */}
            {currentImages.length > 0 ? (
              <div className="mb-20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  {currentImages.map((img) => (
                    <div key={img.id} className="group relative overflow-hidden">
                      <div 
                        className="aspect-square w-full bg-cover bg-center transform group-hover:scale-105 transition-transform duration-500"
                        style={{ 
                          backgroundImage: `url(${img.image_url})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                      />
                      
                      {/* Legenda (opcional) */}
                      {img.caption && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <p className="text-white text-sm">{img.caption}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mb-20 text-center text-gray-400">
                <p>Nenhuma imagem encontrada para esta coleção.</p>
              </div>
            )}

            {/* Botão para voltar para todas as coleções */}
            <div className="text-center mb-16">
              <a 
                href="/blog" 
                className="inline-flex items-center gap-2 text-white hover:text-gray-300 transition-colors"
              >
                <span className="text-lg font-medium uppercase tracking-wider">
                  ← VOLTAR PARA TODAS AS COLEÇÕES
                </span>
              </a>
            </div>

            {/* Detalhes adicionais */}
            {currentCollection.details && (
              <div className="max-w-4xl mx-auto mt-20 pt-12 border-t border-gray-800">
                <div className="text-white">
                  <h3 className="text-2xl font-bold uppercase tracking-wider mb-6">
                    SOBRE A COLEÇÃO
                  </h3>
                  <div className="prose prose-lg prose-invert">
                    <p className="text-gray-300 leading-relaxed whitespace-pre-line">
                      {currentCollection.details}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          // SE NÃO HOUVER COLEÇÃO ESPECÍFICA: Mostrar grid 3x3 de todas as coleções
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
              {allCollections.map((collection) => (
                <a 
                  key={collection.id} 
                  href={`/blog?lookbook=${collection.slug}`}
                  className="group block"
                >
                  {/* Container da coleção */}
                  <div className="mb-4 overflow-hidden">
                    <div 
                      className="aspect-square w-full bg-cover bg-center transform group-hover:scale-105 transition-transform duration-500"
                      style={{ 
                        backgroundImage: `url(${collection.cover_image})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    />
                  </div>

                  {/* Informações da coleção */}
                  <div className="text-white">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-xl font-bold uppercase tracking-wider">
                        {collection.title}
                      </h3>
                      {collection.release_date && (
                        <span className="text-sm text-gray-400">
                          {formatDate(collection.release_date)}
                        </span>
                      )}
                    </div>
                    
                    {collection.subtitle && (
                      <p className="text-gray-300 text-sm italic mb-3">
                        {collection.subtitle}
                      </p>
                    )}
                    
                    {/* Botão VER LOOKBOOK */}
                    <div className="flex items-center gap-2 group/link">
                      <span className="text-sm font-medium uppercase tracking-wider">
                        VER LOOKBOOK
                      </span>
                      <span className="text-sm group-hover/link:translate-x-1 transition-transform">
                        →
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>

            {/* Mensagem se não houver coleções */}
            {allCollections.length === 0 && (
              <div className="text-center text-gray-400 py-12">
                <p>Nenhuma coleção encontrada.</p>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Blog;