// utils/imageUtils.ts
import supabase from "@/utils/supabase";

interface ImageOptions {
  width?: number;
  height?: number;
  quality?: number;
}

export const getOptimizedImageUrl = (
  path: string | null | undefined, 
  options: ImageOptions = {}
): string => {
  if (!path) return '';
  
  const { width, quality = 80 } = options;
  
  // Se já for uma URL completa
  if (path.startsWith('http')) {
    // Se for do Supabase Storage, adicionar parâmetros de transformação
    if (path.includes('supabase.co/storage')) {
      try {
        const url = new URL(path);
        const transformParams: string[] = [];
        
        if (width) transformParams.push(`width=${width}`);
        if (quality) transformParams.push(`quality=${quality}`);
        
        if (transformParams.length > 0) {
          url.searchParams.set('transform', transformParams.join(','));
        }
        
        return url.toString();
      } catch {
        return path;
      }
    }
    return path;
  }
  
  // Se for caminho relativo (assets locais)
  if (path.startsWith('/') || path.startsWith('./') || path.startsWith('../')) {
    return path;
  }
  
  // Se for caminho relativo do storage
  try {
    const { data } = supabase.storage
      .from('images')
      .getPublicUrl(path);
    
    const publicUrl = data?.publicUrl || path;
    
    if (publicUrl && width) {
      try {
        const url = new URL(publicUrl);
        url.searchParams.set('transform', `width=${width},quality=${quality}`);
        return url.toString();
      } catch {
        return publicUrl;
      }
    }
    
    return publicUrl;
  } catch {
    return path;
  }
};

// Pré-carregamento de imagens críticas
export const preloadCriticalImages = (imageUrls: string[]) => {
  if (typeof window === 'undefined') return;
  
  imageUrls.forEach(url => {
    if (url) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = url;
      document.head.appendChild(link);
    }
  });
};