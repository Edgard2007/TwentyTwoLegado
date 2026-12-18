import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import supabase from "@/utils/supabase";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";

interface Collection {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  details?: string;
  release_date: string;
}

interface LookbookImage {
  id: string;
  image_url: string;
  caption?: string;
  position: number;
}

const LookbookCollection = () => {
  const { slug } = useParams<{ slug: string }>();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [images, setImages] = useState<LookbookImage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;

      try {
        // Buscar coleção
        const { data: collectionData, error: collectionError } = await supabase
          .from("lookbook_collections")
          .select("*")
          .eq("slug", slug)
          .eq("active", true)
          .single();

        if (collectionError) {
          console.error("Error fetching collection:", collectionError);
          return;
        }

        setCollection(collectionData);

        // Buscar imagens da coleção
        const { data: imagesData, error: imagesError } = await supabase
          .from("lookbook_images")
          .select("*")
          .eq("collection_id", collectionData.id)
          .eq("active", true)
          .order("position", { ascending: true });

        if (imagesError) {
          console.error("Error fetching images:", imagesError);
          return;
        }

        setImages(imagesData || []);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [slug]);

  // Função para formatar data completa
  const formatFullDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear().toString();
    return `${day}/${month}/${year}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Carregando...</div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-xl">Coleção não encontrada</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <Header />

      <main className="pt-32 pb-24">
        {/* Cabeçalho da coleção */}
        <div className="max-w-6xl mx-auto px-4 md:px-8 mb-16">
          {/* Título e data na mesma linha */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 border-b border-gray-800 pb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold uppercase tracking-wider text-white mb-2">
                {collection.title}
              </h1>
              {collection.subtitle && (
                <h2 className="text-2xl italic text-gray-300">
                  {collection.subtitle}
                </h2>
              )}
            </div>
            
            {collection.release_date && (
              <div className="mt-4 md:mt-0">
                <span className="text-xl font-medium text-white bg-gray-900 px-4 py-2 rounded">
                  {formatFullDate(collection.release_date)}
                </span>
              </div>
            )}
          </div>

          {/* Descrição */}
          {collection.description && (
            <div className="max-w-3xl mb-12">
              <p className="text-lg md:text-xl text-gray-300 leading-relaxed">
                {collection.description}
              </p>
            </div>
          )}
        </div>

        {/* Grid de imagens */}
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
            {images.map((img, index) => (
              <div
                key={img.id}
                className={`group relative overflow-hidden ${
                  // Criar layout dinâmico (imagens maiores em posições específicas)
                  index % 4 === 0 ? 'md:col-span-2' : 'md:col-span-1'
                }`}
              >
                {/* Container da imagem com altura fixa */}
                <div 
                  className="w-full h-[500px] md:h-[600px] bg-cover bg-center transform group-hover:scale-105 transition-transform duration-700"
                  style={{ 
                    backgroundImage: `url(${img.image_url})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                
                {/* Legenda aparece no hover */}
                {img.caption && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <p className="text-white text-sm md:text-base">{img.caption}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Detalhes da coleção */}
          {collection.details && (
            <div className="mt-20 max-w-4xl mx-auto">
              <div className="h-px w-full bg-gray-800 mb-12"></div>
              
              <div className="text-white">
                <h3 className="text-2xl font-bold uppercase tracking-wider mb-6">
                  SOBRE A COLEÇÃO
                </h3>
                <div className="prose prose-lg prose-invert">
                  <p className="text-gray-300 leading-relaxed whitespace-pre-line">
                    {collection.details}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default LookbookCollection;