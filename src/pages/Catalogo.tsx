// Catalogo.tsx
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { useEffect, useState, useMemo, useCallback } from "react";
import supabase from "@/utils/supabase";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Search, Loader2 } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { useSearchParams } from "react-router-dom";
import { OptimizedImage } from "@/components/OptimizedImages";
import { getOptimizedImageUrl, preloadCriticalImages } from "@/utils/imageUtils";

const PLACEHOLDER_IMAGE = "/favicon.ico";

const Catalogo = () => {
  const { data: products, isLoading } = useProducts();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [categories, setCategories] = useState<
    Array<{ id: number; name: string; slug: string }>
  >([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [productImages, setProductImages] = useState<Record<number, string>>({});
  const [loadingImages, setLoadingImages] = useState(false);

  // Rolar para o topo
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: 'instant'
    });
  }, []);

  // Verificar estoque
  const isProductInStock = useCallback((p: Tables<"products">) => {
    return p.stock ? p.stock > 0 : true;
  }, []);

  // Buscar categorias
  useEffect(() => {
    const fetchCategories = async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug")
        .order("name");

      if (error) {
        console.error("Erro ao buscar categorias:", error);
        return;
      }

      setCategories(data ?? []);
    };

    fetchCategories();
  }, []);

  // Filtrar produtos
  const filteredProducts = useMemo(() => {
    return (products || []).filter((p: Tables<"products">) => {
      const matchesSearch = p.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const categoryIdStr = p.category_id?.toString() || "";
      const matchesCategory =
        selectedCategory === "all" || categoryIdStr === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  // Ordenar produtos
  const sorted = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      const aOut = !isProductInStock(a);
      const bOut = !isProductInStock(b);
      if (aOut === bOut) return 0;
      return aOut ? 1 : -1;
    });
  }, [filteredProducts, isProductInStock]);

  // Buscar imagens dos produtos
  useEffect(() => {
    const fetchProductImages = async () => {
      if (!sorted.length) return;

      const productsWithoutImages = sorted.filter(
        product => !productImages[product.id]
      );

      if (productsWithoutImages.length === 0) return;

      setLoadingImages(true);

      try {
        const productIds = productsWithoutImages.map(p => p.id);
        
        const { data: imagesData, error } = await supabase
          .from("product_images")
          .select("product_id, image_url, position")
          .in("product_id", productIds)
          .order("position", { ascending: true });

        if (error) {
          console.error("Erro ao buscar imagens:", error);
          return;
        }

        const newImages: Record<number, string> = {};
        
        imagesData?.forEach(img => {
          if (!newImages[img.product_id]) {
            newImages[img.product_id] = getOptimizedImageUrl(img.image_url, { width: 400 });
          }
        });

        productsWithoutImages.forEach(product => {
          if (!newImages[product.id]) {
            newImages[product.id] = getOptimizedImageUrl(product.image_url, { width: 400 }) || PLACEHOLDER_IMAGE;
          }
        });

        setProductImages(prev => ({
          ...prev,
          ...newImages
        }));

        // Pré-carregar as primeiras imagens
        const imagesToPreload = Object.values(newImages).slice(0, 8);
        preloadCriticalImages(imagesToPreload);
        
      } catch (error) {
        console.error("Erro ao processar imagens:", error);
      } finally {
        setLoadingImages(false);
      }
    };

    fetchProductImages();
  }, [sorted]);

  // Sincronizar URL
  useEffect(() => {
    const categoriaSlug = searchParams.get("categoria");

    if (!categoriaSlug || categories.length === 0) return;

    const found = categories.find((c) => c.slug === categoriaSlug);

    if (found) {
      setSelectedCategory(found.id.toString());
    }
  }, [searchParams, categories]);

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-6 uppercase tracking-wide">
          Catálogo
        </h1>

        {/* FILTROS */}
        <div className="bg-card border border-border rounded-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {/* SEARCH */}
            <div className="md:col-span-2 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* SELECT CATEGORIA */}
            <Select
              value={selectedCategory}
              onValueChange={(val) => {
                setSelectedCategory(val);

                const cat = categories.find(
                  (c) => c.id.toString() === val
                );

                if (cat) {
                  window.history.replaceState(
                    null,
                    "",
                    `/catalogo?categoria=${cat.slug}`
                  );
                } else {
                  window.history.replaceState(null, "", "/catalogo");
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas as categorias" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id.toString()}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* LISTAGEM */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : sorted.length > 0 ? (
          <>
            {loadingImages && (
              <div className="flex items-center justify-center mb-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Carregando imagens...
              </div>
            )}
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {sorted.map((product, index) => (
                <div key={product.id}>
                  <ProductCard
                    id={product.id}
                    name={product.name}
                    image={productImages[product.id] || PLACEHOLDER_IMAGE}
                    originalPrice={Number(product.price)}
                    discountPercent={Number(product.discount_percentage) || 0}
                    categoryName={
                      categories.find(
                        (c) => c.id === product.category_id
                      )?.name || "Sem categoria"
                    }
                    inStock={isProductInStock(product)}
                  />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">
              Nenhum produto encontrado.
            </p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Catalogo;