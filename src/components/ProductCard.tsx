// components/ProductCard.tsx
import { Link, useNavigate } from "react-router-dom"; // Adicione useNavigate
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingBag, Eye, ImageOff } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import toast from "react-hot-toast";

interface ProductCardProps {
  id: string | number;
  name: string;
  image: string;
  price?: number; // Preço final (já com desconto)
  originalPrice?: number; // Preço original (para mostrar riscado)
  discountPrice?: number | null;
  discountPercent?: number;
  categoryName?: string;
  inStock?: boolean;
  className?: string;
}

export const ProductCard = ({
  id,
  name,
  image,
  price,
  originalPrice,
  discountPrice,
  discountPercent,
  categoryName,
  inStock = true,
  className = "",
}: ProductCardProps) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const { addItem } = useCart();
  const navigate = useNavigate(); // Adicione o hook useNavigate

  // Determinar se tem desconto
  const hasDiscount = discountPercent && discountPercent > 0;

  // Preço final calculado (aplica o desconto se houver)
  const finalPrice = hasDiscount && originalPrice
    ? originalPrice * (1 - discountPercent! / 100)
    : price || originalPrice || 0;

  // Preço original para mostrar riscado
  const displayOriginalPrice = hasDiscount ? originalPrice : null;

  // Formatar preço
  const formatPrice = (value: number) => {
    return value.toFixed(2).replace('.', ',');
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!inStock) {
      toast.error("Produto indisponível");
      return;
    }

    // Navegar para a página do produto para selecionar o tamanho
    navigate(`/produto/${id}`);
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoading(false);
    console.log(`Erro ao carregar imagem para o produto: ${name}`, image);
  };

  const handleImageLoad = () => {
    setImageLoading(false);
  };

  // URL do favicon para usar como placeholder enquanto a imagem carrega
  const placeholderSrc = '/favicon.ico';

  // Caso a imagem falhe, ainda mantenho um fallback simples em SVG que mostra o nome do produto
  const errorFallbackSvg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%232a2a2a'/%3E%3Ctext x='50' y='45' font-size='40' text-anchor='middle' fill='%23666'%3E🖼️%3C/text%3E%3Ctext x='50' y='70' font-size='12' text-anchor='middle' fill='%23666'%3E${encodeURIComponent(name)}%3C/text%3E%3C/svg%3E`;

  return (
    <div className={`group relative bg-[#1a1a1a] rounded-lg overflow-hidden border border-gray-800 hover:border-gray-600 transition-all duration-300 flex flex-col h-full ${className}`}>
      {/* Link para detalhes do produto */}
      <Link to={`/produto/${id}`} className="flex flex-col h-full">
        {/* Container da imagem - altura fixa para consistência */}
        <div className="relative aspect-square w-full overflow-hidden bg-gray-900">
          {/* Loading skeleton */}
          {imageLoading && !imageError && (
            <div className="absolute inset-0 bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 animate-pulse" />
          )}

          {/* Imagem ou fallback */}
          {imageError ? (
            // Fallback visual quando a imagem não carrega
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900 p-4">
              <ImageOff className="w-12 h-12 text-gray-600 mb-2" />
              <span className="text-xs text-gray-500 text-center line-clamp-2">
                {name}
              </span>
            </div>
          ) : (
            <img
              // usa favicon enquanto a imagem não terminou de carregar
              src={imageLoading ? placeholderSrc : image || placeholderSrc}
              alt={name}
              className={`w-full h-full object-cover transition-all duration-500 ${imageLoading ? 'opacity-0 scale-110' : 'opacity-100 scale-100 group-hover:scale-110'
                }`}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          )}

          {/* Badge de desconto */}
          {hasDiscount && !imageError && (
            <Badge
              variant="destructive"
              className="absolute top-2 left-2 text-xs font-bold px-2 py-1 z-10"
            >
              -{discountPercent}%
            </Badge>
          )}

          {/* Badge de esgotado */}
          {!inStock && (
            <Badge
              variant="outline"
              className="absolute top-2 right-2 text-xs font-bold px-2 py-1 bg-black/50 border-red-500 text-red-400 z-10"
            >
              ESGOTADO
            </Badge>
          )}

          {/* Overlay com botão de ver detalhes no hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-20">
            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 backdrop-blur-sm border-white/20 text-white hover:bg-white/20"
            >
              <Eye className="w-4 h-4 mr-2" />
              Ver Detalhes
            </Button>
          </div>
        </div>

        {/* Informações do produto - altura flexível mas consistente */}
        <div className="p-3 sm:p-4 flex flex-col flex-1">
          {/* Categoria (opcional) */}
          {categoryName && (
            <p className="text-xs text-gray-400 mb-1 uppercase tracking-wider">
              {categoryName}
            </p>
          )}

          {/* Nome do produto - linha limitada para consistência */}
          <h3 className="font-semibold text-sm sm:text-base text-white line-clamp-2 min-h-[2.5rem] sm:min-h-[3rem] mb-2">
            {name}
          </h3>

          {/* Preços - altura fixa para alinhamento */}
          <div className="mt-auto pt-2">
            {hasDiscount ? (
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-lg sm:text-xl font-bold text-white">
                  R$ {formatPrice(finalPrice)}
                </span>
                {displayOriginalPrice && (
                  <span className="text-xs sm:text-sm line-through text-gray-500">
                    R$ {formatPrice(displayOriginalPrice)}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-lg sm:text-xl font-bold text-white">
                R$ {formatPrice(finalPrice)}
              </span>
            )}
          </div>

          {/* Botão de compra - sempre na parte inferior */}
          <Button
            onClick={handleAddToCart}
            disabled={!inStock}
            className={`w-full mt-3 text-xs sm:text-sm ${inStock
                ? 'bg-white text-black hover:bg-gray-200'
                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
              }`}
            size="sm"
          >
            <ShoppingBag className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            {inStock ? 'Comprar' : 'Indisponível'}
          </Button>
        </div>
      </Link>
    </div>
  );
};