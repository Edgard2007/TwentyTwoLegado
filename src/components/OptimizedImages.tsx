// components/OptimizedImage.tsx
import { useState, useEffect, useRef } from 'react';
import { getOptimizedImageUrl } from '@/utils/imageUtils';
import { ImageOff } from 'lucide-react';

interface OptimizedImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  quality?: number;
  priority?: boolean;
  objectFit?: 'cover' | 'contain' | 'fill' | 'scale-down' | 'none';
  onLoad?: () => void;
  onError?: () => void;
  fallbackSrc?: string;
  showFallback?: boolean;
}

export const OptimizedImage = ({
  src,
  alt,
  className = '',
  width,
  height,
  quality = 80,
  priority = false,
  objectFit = 'cover',
  onLoad,
  onError,
  fallbackSrc = '/favicon.ico',
  showFallback = true
}: OptimizedImageProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(priority);
  const imgRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout>();

  // URL otimizada
  const imageUrl = error 
    ? fallbackSrc 
    : getOptimizedImageUrl(src, { width, height, quality });

  // Intersection Observer para lazy loading
  useEffect(() => {
    if (priority || !imgRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            observerRef.current?.disconnect();
          }
        });
      },
      {
        rootMargin: '100px',
        threshold: 0.01
      }
    );

    observerRef.current.observe(imgRef.current);

    return () => observerRef.current?.disconnect();
  }, [priority]);

  // Timeout para evitar loading infinito
  useEffect(() => {
    if (inView && !isLoaded && !error) {
      timeoutRef.current = setTimeout(() => {
        if (!isLoaded) {
          console.log('Timeout loading image:', src);
          setError(true);
          setIsLoaded(true);
        }
      }, 10000); // 10 segundos timeout
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [inView, isLoaded, error, src]);

  // Reset quando src muda
  useEffect(() => {
    setError(false);
    setIsLoaded(false);
  }, [src]);

  const handleImageLoad = () => {
    setIsLoaded(true);
    setError(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    onLoad?.();
  };

  const handleImageError = () => {
    setError(true);
    setIsLoaded(true);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    onError?.();
  };

  // Fallback visual quando a imagem não carrega
  if (error && showFallback) {
    return (
      <div 
        ref={imgRef}
        className={`relative overflow-hidden bg-gray-900 flex flex-col items-center justify-center ${className}`}
        style={{ 
          aspectRatio: width && height ? `${width}/${height}` : undefined,
        }}
      >
        <ImageOff className="w-8 h-8 text-gray-600 mb-2" />
        <span className="text-xs text-gray-500 text-center px-2 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div 
      ref={imgRef}
      className={`relative overflow-hidden ${className}`}
      style={{ 
        aspectRatio: width && height ? `${width}/${height}` : undefined,
        backgroundColor: 'rgba(0,0,0,0.2)'
      }}
    >
      {/* Placeholder com shimmer */}
      {!isLoaded && inView && (
        <div className="absolute inset-0 bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 animate-pulse">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent shimmer" />
        </div>
      )}

      {/* Imagem principal */}
      {inView && imageUrl && (
        <img
          src={imageUrl}
          alt={alt}
          className={`w-full h-full transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ objectFit }}
          loading={priority ? 'eager' : 'lazy'}
          onLoad={handleImageLoad}
          onError={handleImageError}
          width={width}
          height={height}
        />
      )}
    </div>
  );
};