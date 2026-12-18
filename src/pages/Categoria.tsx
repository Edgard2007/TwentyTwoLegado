import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import supabase from "@/utils/supabase";
import logo from "@/assets/logo.png";

// Função auxiliar para buscar imagens de um produto
const fetchProductImages = async (productId: number, mainImageUrl: string | null) => {
  const { data: images } = await supabase
    .from("product_images")
    .select("image_url")
    .eq("product_id", productId)
    .order("position", { ascending: true });

  const allImages = [];

  if (mainImageUrl) {
    allImages.push(mainImageUrl);
  }

  if (images && images.length > 0) {
    images.forEach(img => {
      if (img.image_url !== mainImageUrl) {
        allImages.push(img.image_url);
      }
    });
  }

  return {
    all_images: allImages,
    display_image: allImages.length > 0 ? allImages[0] : null
  };
};

// Função para tratar URL da imagem
const getImageUrl = (imageUrl: string | null) => {
  if (!imageUrl) return logo;

  // Se já é uma URL completa (começa com http), retorna ela
  if (imageUrl.startsWith('http')) return imageUrl;

  // Se é um caminho relativo do Supabase Storage
  if (imageUrl.startsWith('/')) {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://seu-projeto.supabase.co';
    return `${supabaseUrl}/storage/v1/object/public/product-images/${imageUrl}`;
  }

  // Tenta construir a URL do Supabase
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (supabaseUrl && !imageUrl.startsWith('http')) {
    return `${supabaseUrl}/storage/v1/object/public/product-images/${imageUrl}`;
  }

  return imageUrl;
};

const Categoria = () => {
  const { categoryId } = useParams();
  const [products, setProducts] = useState<Array<any>>([]);
  const [categoryName, setCategoryName] = useState<string>("Categoria");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBySlug = async () => {
      if (!categoryId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        console.log("Buscando categoria com slug:", categoryId);

        // Buscar categoria pelo slug
        const { data: cat, error: catError } = await supabase
          .from("categories")
          .select("id, name")
          .eq("slug", categoryId)
          .maybeSingle();

        if (catError) {
          console.error("Erro ao buscar categoria:", catError);
          setError("Erro ao carregar categoria");
          setProducts([]);
          setCategoryName("Categoria");
          setLoading(false);
          return;
        }

        if (!cat) {
          console.log("Categoria não encontrada para o slug:", categoryId);
          setProducts([]);
          setCategoryName("Categoria não encontrada");
          setLoading(false);
          return;
        }

        console.log("Categoria encontrada:", cat);
        setCategoryName(cat.name);

        // Buscar produtos da categoria
        const { data: prods, error: prodsError } = await supabase
          .from("products")
          .select("*")
          .eq("category_id", cat.id)
          .order("created_at", { ascending: false });

        if (prodsError) {
          console.error("Erro ao buscar produtos:", prodsError);
          setError("Erro ao carregar produtos");
          setProducts([]);
          setLoading(false);
          return;
        }

        if (prods && prods.length > 0) {
          // Para cada produto, buscar suas imagens adicionais
          const productsWithImages = await Promise.all(
            prods.map(async (product) => {
              const images = await fetchProductImages(product.id, product.image_url);
              return {
                ...product,
                ...images
              };
            })
          );
          setProducts(productsWithImages);
          console.log(`Produtos encontrados para categoria ${cat.name}:`, productsWithImages.length);
        } else {
          setProducts([]);
        }
      } catch (error) {
        console.error("Erro inesperado:", error);
        setError("Erro ao carregar dados");
      } finally {
        setLoading(false);
      }
    };

    fetchBySlug();
  }, [categoryId]);

  const isProductInStock = async (productId: number) => {
    // Verificar se o produto tem tamanhos com estoque
    const { data: sizes, error } = await supabase
      .from("product_sizes")
      .select("stock")
      .eq("product_id", productId);

    if (error || !sizes || sizes.length === 0) return false;

    return sizes.some(size => size.stock > 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="text-center py-20">
            <p className="text-red-500 text-lg">{error}</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-2 uppercase tracking-wide animate-fade-in-up">
          {categoryName}
        </h1>

        {categoryId === "sale" && (
          <p className="text-muted-foreground mb-8 animate-fade-in-up [animation-delay:200ms]">
            Destaque-se nas ruas com a exclusividade dos nossos conjuntos NIKE TECH.
          </p>
        )}

        <p className="text-muted-foreground mb-8 animate-fade-in-up [animation-delay:200ms]">
          {products.length} {products.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
        </p>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product: any, index: number) => (
              <div
                key={product.id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <ProductCard
                  id={product.id}
                  name={product.name}
                  image={getImageUrl(product.display_image || product.image_url)}
                  originalPrice={Number(product.price)}
                  discountPercent={Number(product.discount_percentage) || 0}
                  categoryName={categoryName}
                  inStock={true}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 animate-fade-in">
            <p className="text-muted-foreground text-lg">
              Nenhum produto encontrado nesta categoria.
            </p>
            <p className="text-muted-foreground text-sm mt-2">
              Verifique se existem produtos cadastrados para esta categoria no banco de dados.
            </p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Categoria;