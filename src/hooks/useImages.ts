    // hooks/useImages.ts
import { useEffect, useState } from 'react';
import supabase from '@/utils/supabase';
import { getOptimizedImageUrl, preloadCriticalImages } from '@/utils/imageUtils';

export const useCarouselImages = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const { data: images, error } = await supabase
          .from('carousel_images')
          .select('*')
          .eq('active', true)
          .order('order_position', { ascending: true });

        if (error) throw error;

        // Transformar URLs para usar CDN
        const transformedImages = images?.map(img => ({
          ...img,
          image_url: getOptimizedImageUrl(img.image_url || img.image_path, { width: 1920 })
        })) || [];

        setData(transformedImages);

        // Pré-carregar primeiras 2 imagens do carrossel
        if (transformedImages.length > 0) {
          const imagesToPreload = transformedImages
            .slice(0, 2)
            .map(img => img.image_url);
          preloadCriticalImages(imagesToPreload);
        }
      } catch (error) {
        console.error('Erro ao buscar imagens do carrossel:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchImages();
  }, []);

  return { data, loading };
};

export const useProductImages = (productId: number) => {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const { data, error } = await supabase
          .from('product_images')
          .select('image_url')
          .eq('product_id', productId)
          .order('position', { ascending: true });

        if (error) throw error;

        const transformedImages = data?.map(img => 
          getOptimizedImageUrl(img.image_url, { width: 800 })
        ) || [];

        setImages(transformedImages);
      } catch (error) {
        console.error('Erro ao buscar imagens do produto:', error);
      } finally {
        setLoading(false);
      }
    };

    if (productId) fetchImages();
  }, [productId]);

  return { images, loading };
};

export const useCategoryImages = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase
          .from('categories')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8);

        if (error) throw error;

        const transformedCategories = data?.map(cat => ({
          ...cat,
          image_url: getOptimizedImageUrl(cat.image_url, { width: 400, height: 400 })
        })) || [];

        setCategories(transformedCategories);
      } catch (error) {
        console.error('Erro ao buscar categorias:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return { categories, loading };
};