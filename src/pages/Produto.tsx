import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useState, useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useQuery } from "@tanstack/react-query";
import supabase from "@/utils/supabase";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";

import product1 from "@/assets/product-1.jpg";
import product2 from "@/assets/product-2.jpg";
import product3 from "@/assets/product-3.jpg";
import product4 from "@/assets/product-4.jpg";
import product5 from "@/assets/product-5.jpg";

const fallbackImages = [product1, product2, product3, product4, product5];

// Definir os conjuntos de tamanhos por categoria (original)
const TAMANHOS_POR_CATEGORIA = {
  'tênis': ['37', '38', '39', '40', '41', '42', '43', '44'],
  'tenis': ['37', '38', '39', '40', '41', '42', '43', '44'],
  'sapatos': ['37', '38', '39', '40', '41', '42', '43', '44'],
  'calçados': ['37', '38', '39', '40', '41', '42', '43', '44'],
  'roupas': ['P', 'M', 'G', 'GG'],
  'camisetas': ['P', 'M', 'G', 'GG'],
  'camisas': ['P', 'M', 'G', 'GG'],
  'blusas': ['P', 'M', 'G', 'GG'],
  'calças': ['P', 'M', 'G', 'GG'],
  'bermudas': ['P', 'M', 'G', 'GG'],
  'jaquetas': ['P', 'M', 'G', 'GG'],
  'casacos': ['P', 'M', 'G', 'GG'],
  'conjuntos': ['P', 'M', 'G', 'GG'],
  'saias': ['P', 'M', 'G', 'GG'],
  'camisas de time': ['P', 'M', 'G', 'GG'],
  'feminino': ['P', 'M', 'G', 'GG'],
  'bonés': ['Único'],
  'óculos': ['Único'],
  'relógios': ['Único'],
  'cintos': ['Único'],
  'bolsas': ['Único'],
  'mochilas': ['Único'],
};

// Mapeamento de tamanhos por tipo físico (APENAS PARA SALE)
const TAMANHOS_POR_TIPO_FISICO = {
  'calcados': ['37', '38', '39', '40', '41', '42', '43', '44'],
  'roupas': ['P', 'M', 'G', 'GG'],
  'unico': ['Único'],
};

// Função auxiliar para ordenar tamanhos
const ordenarTamanhos = (tamanhos: string[]): string[] => {
  const ordemRoupas = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XXG'];
  const saoRoupas = tamanhos.some(t => /[A-Za-z]/.test(t));

  if (saoRoupas) {
    return tamanhos.sort((a, b) => {
      const indexA = ordemRoupas.indexOf(a.toUpperCase());
      const indexB = ordemRoupas.indexOf(b.toUpperCase());
      if (indexA === -1 && indexB === -1) return a.localeCompare(b);
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  } else {
    return tamanhos.sort((a, b) => {
      const numA = parseFloat(a);
      const numB = parseFloat(b);
      return numA - numB;
    });
  }
};

// Função auxiliar para buscar imagens de um produto
const fetchProductImages = async (productId: string, mainImageUrl: string | null) => {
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
    display_image: allImages.length > 0 ? allImages[0] : fallbackImages[0]
  };
};

// Coleções promocionais (sale)
const SALE_COLLECTIONS = new Set([
  'tech day 22/10',
  'as mina veste 22',
]);

const Produto = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: 'instant'
    });
  }, [id]);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    enabled: !!id,
    queryFn: async () => {
      const { data: product, error } = await supabase
        .from("products")
        .select(`
          *,
          categories ( name )
        `)
        .eq("id", id)
        .single();

      if (error) throw error;

      const { data: sizes } = await supabase
        .from("product_sizes")
        .select("id, size, stock")
        .eq("product_id", product.id)
        .order("size");

      const { data: images } = await supabase
        .from("product_images")
        .select("image_url")
        .eq("product_id", product.id)
        .order("position", { ascending: true });

      return {
        ...product,
        product_sizes: sizes || [],
        all_images: images?.map(img => img.image_url) || [],
      };
    },
  });

  const { data: relatedProducts } = useQuery({
    queryKey: ["related-products", product?.category_id, product?.id],
    enabled: !!product,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(`
          *,
          categories ( name )
        `)
        .eq("category_id", product.category_id)
        .neq("id", product.id)
        .limit(6);

      if (error) throw error;

      const productsWithImages = await Promise.all(
        data.map(async (relatedProduct) => {
          const images = await fetchProductImages(relatedProduct.id, relatedProduct.image_url);
          return {
            ...relatedProduct,
            ...images
          };
        })
      );

      const shuffled = productsWithImages.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, 4);
    },
  });

  const allProductImages = useMemo(() => {
    if (!product) return [];
    const images = product.image_url ? [product.image_url] : [];
    const additionalImages = product.all_images?.filter(img => img !== product.image_url) || [];
    return [...images, ...additionalImages];
  }, [product]);

  // Determinar quais tamanhos mostrar baseado na categoria
  const tamanhosDisponiveis = useMemo(() => {
    if (!product?.categories?.name) return [];

    const categoriaNome = product.categories.name.toLowerCase();
    
    // Verificar se é uma coleção promocional (sale)
    const isSaleCollection = SALE_COLLECTIONS.has(categoriaNome);
    
    // PARA CATEGORIAS SALE: Usar physical_type
    if (isSaleCollection) {
      // Se tiver physical_type definido, usar os tamanhos correspondentes
      if (product.physical_type) {
        const tamanhos = TAMANHOS_POR_TIPO_FISICO[product.physical_type as keyof typeof TAMANHOS_POR_TIPO_FISICO];
        if (tamanhos) {
          return tamanhos;
        }
      }
      // Se não tiver physical_type, tentar usar tamanhos do banco
      if (product.product_sizes && product.product_sizes.length > 0) {
        const tamanhos = product.product_sizes.map(s => s.size);
        return ordenarTamanhos(tamanhos);
      }
      return [];
    }
    
    // PARA CATEGORIAS NORMAIS: Usar TAMANHOS_POR_CATEGORIA (comportamento original)
    for (const [categoriaKey, tamanhos] of Object.entries(TAMANHOS_POR_CATEGORIA)) {
      if (categoriaNome.includes(categoriaKey)) {
        return tamanhos;
      }
    }
    
    // Fallback: usar tamanhos do banco se existirem
    if (product.product_sizes && product.product_sizes.length > 0) {
      const tamanhos = product.product_sizes.map(s => s.size);
      return ordenarTamanhos(tamanhos);
    }
    
    return [];
  }, [product]);

  const stockPorTamanho = useMemo(() => {
    if (!product?.product_sizes) return {};
    return product.product_sizes.reduce((acc, curr) => {
      acc[curr.size] = curr.stock;
      return acc;
    }, {} as Record<string, number>);
  }, [product]);

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="flex justify-center items-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold mb-4">Produto não encontrado</h2>
            <Button onClick={() => navigate("/")}>Voltar para a página inicial</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const handleAddToCart = () => {
    if (!selectedSize) return;

    const stock = stockPorTamanho[selectedSize];
    if (stock === 0) {
      alert("Este tamanho está esgotado!");
      return;
    }

    const precoFinal = product.discount_price && product.discount_price < product.price
      ? Number(product.discount_price)
      : Number(product.price);

    addItem({
      id: `${product.id}-${selectedSize}`,
      name: product.name,
      price: precoFinal,
      image: allProductImages[0] || fallbackImages[0],
      quantity,
      size: selectedSize,
    });

    navigate("/carrinho");
  };

  const isSizeOutOfStock = (size: string) => {
    const stock = stockPorTamanho[size];
    return stock === 0;
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) =>
      prev === allProductImages.length - 1 ? 0 : prev + 1
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) =>
      prev === 0 ? allProductImages.length - 1 : prev - 1
    );
  };

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="grid md:grid-cols-2 gap-12">
          {/* CARROSSEL DE IMAGENS */}
          <div className="space-y-4">
            <div className="relative aspect-square overflow-hidden bg-gray-100 rounded-lg group">
              {allProductImages.length > 0 ? (
                <>
                  <img
                    src={allProductImages[currentImageIndex]}
                    alt={`${product.name} - Imagem ${currentImageIndex + 1}`}
                    className="w-full h-full object-cover transition-transform duration-500"
                  />

                  {allProductImages.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>

                      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 text-white text-sm px-3 py-1 rounded-full">
                        {currentImageIndex + 1} / {allProductImages.length}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-200">
                  <ImageIcon className="w-12 h-12 text-gray-400" />
                </div>
              )}
            </div>

            {allProductImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {allProductImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition ${currentImageIndex === index
                      ? 'border-black'
                      : 'border-transparent hover:border-gray-300'
                      }`}
                  >
                    <img
                      src={img}
                      alt={`Miniatura ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {allProductImages.length === 0 && (
              <p className="text-sm text-gray-500 text-center">
                Nenhuma imagem disponível para este produto
              </p>
            )}
          </div>

          {/* INFO */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <p className="text-sm text-muted-foreground">
                  {product.categories?.name}
                </p>

                {product.is_imported !== undefined && (
                  <Badge
                    variant={product.is_imported ? "default" : "outline"}
                    className={product.is_imported
                      ? "bg-blue-600 hover:bg-blue-700 text-white text-xs"
                      : "border-green-600 text-green-600 text-xs"
                    }
                  >
                    {product.is_imported ? (
                      <>
                        <span className="mr-1">✈️</span> IMPORTADO
                      </>
                    ) : (
                      <>
                        <span className="mr-1">🇧🇷</span> NACIONAL
                      </>
                    )}
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl font-bold mb-4">
                {product.name}
              </h1>

              <div className="flex items-center gap-4">
                {product.discount_price && product.discount_price < product.price ? (
                  <>
                    <span className="text-2xl font-bold text-red-600">
                      R$ {Number(product.discount_price).toFixed(2)}
                    </span>
                    <span className="text-lg text-gray-400 line-through">
                      R$ {Number(product.price).toFixed(2)}
                    </span>
                    <Badge variant="destructive" className="ml-2">
                      -{Math.round(((product.price - product.discount_price) / product.price) * 100)}%
                    </Badge>
                  </>
                ) : (
                  <span className="text-2xl font-bold">
                    R$ {Number(product.price).toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            {/* TAMANHOS */}
            <div>
              <label className="block text-sm font-medium mb-3 uppercase">
                Tamanho
              </label>

              {tamanhosDisponiveis.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tamanhosDisponiveis.map((size) => (
                    <Button
                      key={size}
                      variant={
                        selectedSize === size
                          ? "default"
                          : "outline"
                      }
                      disabled={isSizeOutOfStock(size)}
                      onClick={() => setSelectedSize(size)}
                      className="w-16"
                    >
                      {size}
                    </Button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Produto sem tamanhos cadastrados
                </p>
              )}
            </div>

            {/* QUANTIDADE */}
            <div>
              <label className="block text-sm font-medium mb-3 uppercase">
                Quantidade
              </label>

              <Input
                type="number"
                min={1}
                max={10}
                value={quantity}
                onChange={(e) => {
                  const value = parseInt(e.target.value) || 1;
                  setQuantity(Math.min(Math.max(value, 1), 10));
                }}
                className="w-24"
              />
            </div>

            {/* BOTÃO */}
            <Button
              size="lg"
              className="w-full uppercase"
              disabled={!selectedSize || isSizeOutOfStock(selectedSize)}
              onClick={handleAddToCart}
            >
              {!selectedSize
                ? "Selecione um Tamanho"
                : isSizeOutOfStock(selectedSize)
                  ? "Tamanho Esgotado"
                  : "Adicionar ao Carrinho"}
            </Button>

            {/* DESCRIÇÃO */}
            <div className="border-t pt-6">
              <h3 className="font-bold mb-4 uppercase">
                Descrição
              </h3>
              <p className="text-muted-foreground whitespace-pre-line">
                {product.description ||
                  "Produto fabricado com material premium e acabamento de alta qualidade."}
              </p>
            </div>
          </div>
        </div>

        {/* SEÇÃO DE PRODUTOS RELACIONADOS */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold mb-8 uppercase tracking-wide">
              Você pode ter interesse em
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard
                  key={relatedProduct.id}
                  id={relatedProduct.id}
                  name={relatedProduct.name}
                  image={relatedProduct.display_image}
                  originalPrice={Number(relatedProduct.price)}
                  discountPercent={Number(relatedProduct.discount_percentage) || 0}
                  categoryName={relatedProduct.categories?.name || "Sem categoria"}
                  inStock={true}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Produto;