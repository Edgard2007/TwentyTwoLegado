// Home.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import toast from "react-hot-toast";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OptimizedImage } from "@/components/OptimizedImages";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

import { useCarouselImages } from "@/hooks/useImages";
import supabase from "@/utils/supabase";
import { getOptimizedImageUrl, preloadCriticalImages } from "@/utils/imageUtils";

// Assets
import storeImage from "@/assets/loja.jpg";
import bannerImage from "@/assets/bannercover.JPG.jpeg";
import icone from "@/assets/icone fundo preto.jpg";
import logo from "@/assets/logo.png";
import newlogo from "@/assets/logoo.png";
import bg from "@/assets/background.jpg";

// Pré-carregar imagens críticas
preloadCriticalImages([bannerImage, newlogo, bg]);

const Home = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const { addItem } = useCart();

  const { data: carouselData, loading: carouselLoading } = useCarouselImages();
  const carouselImages = carouselData?.length
    ? carouselData.map(c => c.image_url)
    : [icone, logo].map(img => getOptimizedImageUrl(img, { width: 1920 }));

  // Buscar categorias com imagens otimizadas
  const fetchCategoriesWithImages = async () => {
    if (!supabase) return;

    try {
      const { data: cats, error } = await supabase
        .from("categories")
        .select("id, name, slug, image_url, created_at")
        .order("created_at", { ascending: false })
        .limit(8);

      if (error || !cats) {
        console.error("Error fetching categories:", error);
        setCategories([]);
        return;
      }

      const mapped = cats.map((category) => ({
        ...category,
        image: getOptimizedImageUrl(category.image_url || logo, { width: 400, height: 400 })
      }));

      setCategories(mapped);
    } catch (error) {
      console.error("Error in fetchCategoriesWithImages:", error);
      setCategories([]);
    }
  };

  useEffect(() => {
    fetchCategoriesWithImages();
  }, []);

  // Buscar produtos mais vendidos
  useEffect(() => {
    const fetchTopSelling = async () => {
      if (!supabase) return;

      setLoadingProducts(true);

      try {
        const { data: config, error: configError } = await supabase
          .from("site_config")
          .select("value")
          .eq("key", "top_selling_products")
          .single();

        if (configError) {
          console.error("Error fetching config:", configError);
          setTopProducts([]);
          return;
        }

        let productIds = [];
        if (config?.value) {
          productIds = typeof config.value === 'string'
            ? JSON.parse(config.value)
            : config.value;
        }

        if (productIds.length === 0) {
          setTopProducts([]);
          return;
        }

        const { data: products, error: productsError } = await supabase
          .from("products")
          .select(`
            id, 
            name, 
            price, 
            discount_price, 
            discount_percentage, 
            image_url, 
            stock,
            category_id
          `)
          .in("id", productIds);

        if (productsError) {
          console.error("Error fetching products:", productsError);
          setTopProducts([]);
          return;
        }

        const categoryIds = products?.map(p => p.category_id).filter(Boolean) || [];
        const { data: categoriesData } = await supabase
          .from("categories")
          .select("id, name")
          .in("id", categoryIds);

        const categoryMap = new Map();
        categoriesData?.forEach(cat => {
          categoryMap.set(cat.id, cat.name);
        });

        const orderedProducts = productIds
          .map(id => {
            const product = products?.find(p => p.id === id);
            if (!product) return null;

            const finalPrice = product.discount_price && product.discount_price < product.price
              ? Number(product.discount_price)
              : Number(product.price);

            return {
              id: product.id,
              name: product.name,
              price: finalPrice,
              originalPrice: Number(product.price),
              discountPrice: product.discount_price ? Number(product.discount_price) : null,
              discountPercentage: product.discount_percentage || 0,
              image: getOptimizedImageUrl(product.image_url || logo, { width: 400, height: 400 }),
              stock: product.stock,
              categoryName: categoryMap.get(product.category_id) || "Sem categoria",
              inStock: product.stock > 0
            };
          })
          .filter(p => p !== null);

        setTopProducts(orderedProducts);
      } catch (error) {
        console.error("Error in fetchTopSelling:", error);
        setTopProducts([]);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchTopSelling();
  }, []);

  return (
    <div
      className="min-h-screen text-white relative"
      style={{
        backgroundImage: `url(${getOptimizedImageUrl(bg, { width: 1920 })}`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-black/70" />

      <div className="relative z-10">
        <Header />

        {/* Carrossel */}
        <section className="pt-20">
          <Carousel className="w-full">
            <CarouselContent className="m-0 p-0">
              {carouselImages.map((image, index) => (
                <CarouselItem key={index} className="p-0 m-0 basis-full">
                  <div className="relative w-full">
                    <div className="w-full min-h-[300px] sm:min-h-[400px] md:min-h-[500px] lg:min-h-[600px] flex items-center justify-center bg-black">
                      <img
                        src={image}
                        alt={`Slide ${index + 1}`}
                        className="w-full h-full object-contain max-h-[85vh]"
                        style={{
                          objectFit: 'contain',
                          width: '100%',
                          height: 'auto',
                          maxHeight: '85vh'
                        }}
                      />
                    </div>
                    <div className="absolute inset-0 bg-black pointer-events-none -z-10"></div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </section>

        {/* Produtos mais vendidos */}
        <section className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="flex flex-col md:flex-row justify-between items-center mb-4 sm:mb-8">
            <div className="text-center md:text-left mb-4 md:mb-0">
              <h2 className="text-4xl sm:text-3xl md:text-4xl font-bold uppercase tracking-wide">
                Mais Vendidos
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-gray-300 mt-2">
                Selecionados especialmente para você
              </p>
            </div>

            <Link to="/catalogo">
              <Button
                variant="outline"
                className="uppercase tracking-wide hover:scale-105 transition-transform mt-4 md:mt-0 w-full sm:w-auto text-xs sm:text-sm"
              >
                Ver Catálogo Completo
              </Button>
            </Link>
          </div>

          {loadingProducts ? (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-white"></div>
            </div>
          ) : topProducts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400 text-base">
                Nenhum produto em destaque no momento.
              </p>
              <Link to="/catalogo">
                <Button className="mt-4 bg-white text-black hover:bg-gray-100 text-sm">
                  Explorar Produtos
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {topProducts.slice(0, 8).map((product, index) => (
                  <div
                    key={product.id}
                    className="animate-fade-in-up"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <ProductCard
                      id={product.id}
                      name={product.name}
                      image={product.image}
                      originalPrice={product.originalPrice}
                      discountPercent={product.discountPercentage}
                      categoryName={product.categoryName}
                      inStock={product.inStock}
                    />
                  </div>
                ))}
              </div>

              {topProducts.length > 8 && (
                <div className="text-center mt-6 sm:mt-8">
                  <Link to="/catalogo?filter=mais-vendidos">
                    <Button variant="outline" className="uppercase tracking-wide text-xs sm:text-sm">
                      Ver Todos os Mais Vendidos ({topProducts.length})
                    </Button>
                  </Link>
                </div>
              )}
            </>
          )}
        </section>

        <hr className="my-6 border-gray-700 mx-4 sm:mx-6" />

        {/* Categorias com imagens otimizadas */}
        <section className="container mx-auto px-4 sm:px-6 py-12 sm:py-20 overflow-hidden">
          <div className="flex flex-col md:flex-row justify-between items-center mb-8 sm:mb-12">
            <div className="text-center md:text-left mb-4 md:mb-0">
              <h2 className="text-3xl sm:text-3xl md:text-4xl font-bold uppercase tracking-wide">
                Navegue por Categorias
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-gray-300 mt-2">
                Encontre exatamente o que define seu estilo
              </p>
            </div>

            <Link to="/catalogo">
              <Button
                variant="outline"
                className="uppercase tracking-wide hover:scale-105 transition-transform mt-4 md:mt-0 w-full sm:w-auto"
              >
                Ver Todas Categorias
              </Button>
            </Link>
          </div>

          {/* Versão Desktop */}
          <div className="hidden md:block">
            <div className="relative">
              <div
                className="overflow-x-auto pb-6 px-4 scrollbar-thin scrollbar-thumb-primary/50 scrollbar-track-gray-800/30"
                style={{
                  scrollbarWidth: 'thin',
                  scrollbarColor: 'rgba(255, 255, 255, 0.5) rgba(31, 41, 55, 0.3)',
                }}
              >
                <div className="flex gap-8 min-w-max px-4">
                  {categories.map((category, index) => (
                    <Link
                      key={category.id}
                      to={`/catalogo?categoria=${category.slug}`}
                      className="group animate-fade-in-up flex-shrink-0"
                      style={{
                        animationDelay: `${index * 100}ms`,
                        width: '320px'
                      }}
                    >
                      <div className="bg-card border border-border overflow-hidden rounded-xl 
                                      hover:border-primary transition-all duration-300 
                                      hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2
                                      w-full h-[420px]">
                        <div className="h-[320px] bg-muted overflow-hidden">
                          <OptimizedImage
                            src={category.image}
                            alt={category.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            width={320}
                            height={320}
                            priority={index < 2} // Primeiras 2 categorias têm prioridade
                          />
                        </div>
                        <div className="p-6 text-center">
                          <h3 className="font-bold text-xl uppercase tracking-wider group-hover:text-primary transition-colors">
                            {category.name}
                          </h3>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Versão Mobile */}
          <div className="md:hidden">
            <div className="overflow-x-auto overflow-y-hidden scrollbar-thin px-2">
              <div className="flex gap-3 sm:gap-4 py-2 px-1">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    to={`/catalogo?categoria=${category.slug}`}
                    className="flex-shrink-0 w-[160px] sm:w-[180px]"
                  >
                    <div className="bg-card border border-border overflow-hidden rounded-lg">
                      <div className="w-full h-[140px] sm:h-[160px] bg-muted overflow-hidden">
                        <OptimizedImage
                          src={category.image}
                          alt={category.name}
                          className="w-full h-full object-cover"
                          width={180}
                          height={160}
                        />
                      </div>
                      <div className="p-3 text-center">
                        <h3 className="font-semibold text-sm uppercase tracking-wide line-clamp-2">
                          {category.name}
                        </h3>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Seção Principal */}
        <section className="relative overflow-hidden py-8 sm:py-16 md:py-24 animate-fade-in">
          <div className="absolute inset-0">
            <OptimizedImage
              src={bannerImage}
              alt="Background Tech Day"
              className="w-full h-full object-cover"
              width={1920}
              priority={true}
            />
          </div>

          <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/60 to-black/70 backdrop-blur-[2px]"></div>

          <div className="container mx-auto px-4 sm:px-6 relative z-10">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
              <OptimizedImage
                src={logo}
                alt="Twenty Two Imports"
                className="w-[160px] sm:w-[220px] md:w-[300px] mb-4 sm:mb-6 drop-shadow-2xl opacity-80"
                width={300}
                priority={true}
              />

              <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-black mb-3 sm:mb-4 animate-fade-in-up px-2">
                <span className="bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
                  AS RUAS PRECISAM DO HEXA
                </span>
              </h1>

              <div className="flex items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-6 px-2">
                <div className="w-8 sm:w-12 h-1 bg-gradient-to-r from-transparent to-white/60"></div>
                <span className="text-gray-300 uppercase text-xs font-semibold tracking-widest">
                  Coleção Exclusiva
                </span>
                <div className="w-8 sm:w-12 h-1 bg-gradient-to-r from-white/60 to-transparent"></div>
              </div>

              <p className="text-sm sm:text-lg md:text-xl lg:text-2xl text-gray-200 mb-6 sm:mb-8 max-w-2xl leading-relaxed font-light px-4">
                A gente não torce, a gente vibra!
                <br />
              </p>

              <Link to="/categoria/sale2" className="px-2">
                <Button className="group relative overflow-hidden bg-gradient-to-r from-white via-gray-100 to-gray-200 text-black font-bold px-6 sm:px-10 py-3 sm:py-5 rounded-full hover:scale-105 transition-all duration-500 transform hover:shadow-xl sm:hover:shadow-2xl hover:shadow-white/40 uppercase tracking-widest text-xs sm:text-sm w-full max-w-xs sm:max-w-sm">
                  <span className="relative z-10 flex items-center justify-center gap-1 sm:gap-2">
                    EXPLORAR COLEÇÃO
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 sm:group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </span>
                  <span className="absolute inset-0 bg-gradient-to-r from-gray-200 via-white to-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></span>
                </Button>
              </Link>

              <div className="mt-6 sm:mt-8 bg-gradient-to-br from-red-700/30 via-red-600/30 to-red-800/30 backdrop-blur-sm border border-red-500/30 text-white px-3 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-bold uppercase tracking-wider text-[10px] sm:text-sm shadow-xl sm:shadow-2xl shadow-red-900/30 mx-2">
                <span className="flex items-center justify-center gap-1 sm:gap-2">
                  <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 2a2 2 0 00-2 2v14l3.5-2 3.5 2 3.5-2 3.5 2V4a2 2 0 00-2-2H5zm4.707 3.707a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L8.414 9H10a3 3 0 013 3v1a1 1 0 102 0v-1a5 5 0 00-5-5H8.414l1.293-1.293z" clipRule="evenodd" />
                  </svg>
                  OFERTAS ESPECIAIS DISPONÍVEIS
                </span>
              </div>


            </div>
          </div>
        </section>

        <hr className="my-6 border-gray-700 mx-4 sm:mx-6" />

        {/* Seção da loja física */}
        <section className="container mx-auto px-4 sm:px-6 py-6 sm:py-12">
          <div className="bg-black-950/90 border border-gray-700/50 rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 backdrop-blur-sm">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-6 md:gap-8">
              {/* Texto da loja */}
              <div className="text-center lg:text-left lg:w-1/2 w-full">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold uppercase mb-4 sm:mb-6 text-white">
                  Conheça Nossa Loja
                </h2>

                <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm md:text-base">
                  {/* Endereço */}
                  <div className="flex flex-col items-center lg:items-start gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 w-full">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-3 h-3 sm:w-4 sm:h-4 text-primary"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-semibold text-white text-xs sm:text-sm">Endereço:</p>
                        <p className="text-gray-300 mt-0.5 text-xs sm:text-sm">
                          Rua 15 de novembro, 118 - Centro de Santana de Parnaíba, 06501-145
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Telefone */}
                  <div className="flex flex-col items-center lg:items-start gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 w-full">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-3 h-3 sm:w-4 sm:h-4 text-primary"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-semibold text-white text-xs sm:text-sm">Telefone:</p>
                        <p className="text-gray-300 mt-0.5 text-xs sm:text-sm">(11) 2296-6763</p>
                      </div>
                    </div>
                  </div>

                  {/* Horário */}
                  <div className="flex flex-col items-center lg:items-start gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 w-full">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-3 h-3 sm:w-4 sm:h-4 text-primary"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-semibold text-white text-xs sm:text-sm">Horário:</p>
                        <p className="text-gray-300 mt-0.5 text-xs sm:text-sm">
                          Segunda à sábado: 09:00 às 19:00<br />
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* WhatsApp */}
                  <div className="flex flex-col items-center lg:items-start gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 w-full">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-3 h-3 sm:w-4 sm:h-4 text-primary"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 01-2-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                          />
                        </svg>
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-semibold text-white text-xs sm:text-sm">WhatsApp:</p>
                        <p className="text-gray-300 mt-0.5 text-xs sm:text-sm">(11) 93335-8701</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botão para contato no mobile */}
                <div className="mt-4 sm:mt-6 lg:hidden">
                  <a
                    href="https://wa.me/5511933358701"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block w-full"
                  >
                    <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 sm:py-3 rounded-lg transition-all duration-300 text-xs sm:text-sm">
                      <span className="flex items-center justify-center gap-1 sm:gap-2">
                        <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.76.982.998-3.675-.236-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.9 6.994c-.004 5.45-4.438 9.88-9.888 9.88m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.333.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.333 11.893-11.893 0-3.18-1.24-6.162-3.495-8.411" />
                        </svg>
                        Falar no WhatsApp
                      </span>
                    </Button>
                  </a>
                </div>
              </div>

              {/* Imagem da loja */}
              <div className="lg:w-1/2 w-full mt-4 lg:mt-0">
                <div className="relative w-full h-[180px] sm:h-[220px] md:h-[280px] lg:h-[320px] rounded-lg sm:rounded-xl overflow-hidden shadow-xl sm:shadow-2xl shadow-black/50">
                  <OptimizedImage
                    src={storeImage}
                    alt="Interior da loja Twenty Two Imports"
                    className="absolute inset-0 w-full h-full object-cover transform hover:scale-105 transition-transform duration-700"
                    width={640}
                    height={320}
                    priority={true}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="my-6 border-gray-700 mx-4 sm:mx-6" />

        <Footer />
      </div>
    </div>
  );
};

export default Home;