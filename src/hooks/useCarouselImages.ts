// hooks/useCarouselImages.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/utils/supabase";
import { toast } from "sonner";

export interface CarouselImage {
  id: number; // Mudar para number porque é GENERATED ALWAYS AS IDENTITY
  image_url: string | null;
  image_path: string;
  order_position: string;
  active: boolean;
  created_at?: string;
}

export const useCarouselImages = (includeInactive = false) => {
  return useQuery({
    queryKey: ["carousel-images", includeInactive],
    queryFn: async () => {
      try {
        let query = supabase
          .from("carousel_images")
          .select("*");

        if (!includeInactive) {
          query = query.eq("active", true);
        }

        const { data, error } = await query;
        
        if (error) {
          console.error("Erro na query:", error);
          throw error;
        }

        if (!data || data.length === 0) {
          return [];
        }

        // Processar cada imagem para garantir URL válida
        const processedImages = await Promise.all(
          data.map(async (img) => {
            let imageUrl = img.image_url;

            // Se não tiver image_url mas tiver image_path, gerar URL pública
            if (!imageUrl && img.image_path) {
              try {
                const { data: urlData } = supabase.storage
                  .from("carousel")
                  .getPublicUrl(img.image_path);
                
                imageUrl = urlData?.publicUrl || null;
                
                // Atualizar o registro com a URL gerada (opcional, não precisa esperar)
                if (imageUrl) {
                  supabase
                    .from("carousel_images")
                    .update({ image_url: imageUrl })
                    .eq("id", img.id)
                    .then(({ error }) => {
                      if (error) console.warn("Erro ao atualizar image_url:", error);
                    });
                }
              } catch (storageError) {
                console.warn("Erro ao gerar URL pública:", storageError);
              }
            }

            // Se ainda não tem URL, usar placeholder
            if (!imageUrl) {
              imageUrl = '/favicon.ico';
            }

            return {
              ...img,
              image_url: imageUrl,
            };
          })
        );

        // Ordenar por order_position (convertendo para número)
        return processedImages.sort((a, b) => {
          const aPos = parseInt(a.order_position) || 0;
          const bPos = parseInt(b.order_position) || 0;
          return aPos - bPos;
        }) as CarouselImage[];
        
      } catch (error) {
        console.error("Erro ao buscar imagens do carrossel:", error);
        return [];
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutos
    retry: 2,
  });
};

export const useUploadCarouselImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      try {
        const fileExt = file.name.split(".").pop();
        const fileName = `carousel-${Date.now()}-${crypto.randomUUID()}.${fileExt}`;

        // Upload para o storage
        const { error: uploadError } = await supabase.storage
          .from("carousel")
          .upload(fileName, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        // Obter URL pública
        const { data: urlData } = supabase.storage
          .from("carousel")
          .getPublicUrl(fileName);

        if (!urlData?.publicUrl) {
          throw new Error("Erro ao gerar URL pública");
        }

        // Buscar última posição
        const { data: lastImages, error: lastError } = await supabase
          .from("carousel_images")
          .select("order_position")
          .order("order_position", { ascending: false, nullsFirst: false })
          .limit(1);

        if (lastError) throw lastError;

        const nextOrder = lastImages && lastImages.length > 0
          ? (parseInt(lastImages[0].order_position) + 1).toString()
          : "0";

        // Inserir no banco
        const { error: insertError } = await supabase
          .from("carousel_images")
          .insert({
            image_url: urlData.publicUrl,
            image_path: fileName,
            order_position: nextOrder,
            active: true,
          });

        if (insertError) {
          // Rollback: deletar arquivo do storage
          await supabase.storage.from("carousel").remove([fileName]);
          throw insertError;
        }

        return true;
        
      } catch (error: any) {
        console.error("Erro no upload:", error);
        throw new Error(error.message || "Erro ao fazer upload");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["carousel-images"] });
      toast.success("Imagem adicionada ao carrossel!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao fazer upload");
    },
  });
};

export const useUpdateCarouselImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      active,
      order_position,
    }: {
      id: number; // Mudar para number
      active?: boolean;
      order_position?: string;
    }) => {
      const updates: any = {};
      if (active !== undefined) updates.active = active;
      if (order_position !== undefined) updates.order_position = order_position;

      const { error } = await supabase
        .from("carousel_images")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["carousel-images"] });
      toast.success("Imagem atualizada!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao atualizar imagem");
    },
  });
};

export const useDeleteCarouselImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => { // Mudar para number
      if (!id) throw new Error("ID inválido");

      try {
        // Buscar dados da imagem
        const { data: imageData, error: fetchError } = await supabase
          .from("carousel_images")
          .select("image_path, image_url")
          .eq("id", id)
          .single();

        if (fetchError) {
          console.error("Erro ao buscar imagem:", fetchError);
          throw fetchError;
        }

        // Deletar do storage se tiver image_path
        if (imageData?.image_path) {
          console.log("Deletando do storage:", imageData.image_path);
          
          const { error: storageError } = await supabase.storage
            .from("carousel")
            .remove([imageData.image_path]);

          if (storageError) {
            console.warn("Erro ao deletar do storage:", storageError);
            // Continua mesmo com erro no storage
          }
        }

        // Deletar do banco
        const { error: deleteError } = await supabase
          .from("carousel_images")
          .delete()
          .eq("id", id);

        if (deleteError) {
          console.error("Erro ao deletar do banco:", deleteError);
          throw deleteError;
        }

        return true;
        
      } catch (error) {
        console.error("Erro na exclusão:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["carousel-images"] });
      toast.success("Imagem removida com sucesso!");
    },
    onError: (error: any) => {
      console.error("Erro no hook de delete:", error);
      toast.error(error.message || "Erro ao remover imagem");
    },
  });
};