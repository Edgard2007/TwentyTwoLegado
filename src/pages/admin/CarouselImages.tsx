import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import {
  useCarouselImages,
  useUploadCarouselImage,
  useUpdateCarouselImage,
  useDeleteCarouselImage,
  type CarouselImage,
} from "@/hooks/useCarouselImages";
import { Loader2, ArrowUp, ArrowDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";

type PreviewImage = {
  id: string;
  url: string;
  file: File;
};

const CarouselImages = () => {
  const { data: carouselImages = [], isLoading, refetch } =
    useCarouselImages(true);

  const uploadImageMutation = useUploadCarouselImage();
  const updateImageMutation = useUpdateCarouselImage();
  const deleteImageMutation = useDeleteCarouselImage();

  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<PreviewImage[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  /* =========================
     LIMPEZA DE URLS
  ========================= */

  useEffect(() => {
    return () => {
      previewUrls.forEach(p => URL.revokeObjectURL(p.url));
    };
  }, [previewUrls]);

  /* =========================
     ORDENAÇÃO CORRETA
  ========================= */

  const sortedImages = [...carouselImages].sort((a, b) => {
    const aPos = parseInt(a.order_position) || 0;
    const bPos = parseInt(b.order_position) || 0;
    return aPos - bPos;
  });

  /* =========================
     UPLOAD / PREVIEW
  ========================= */

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected) return;

    const arr = Array.from(selected).slice(0, 10 - files.length);

    const previews: PreviewImage[] = arr.map(file => ({
      id: crypto.randomUUID(),
      url: URL.createObjectURL(file),
      file,
    }));

    setFiles(prev => [...prev, ...arr]);
    setPreviewUrls(prev => [...prev, ...previews]);
  };

  const handleRemovePreview = (id: string) => {
    const preview = previewUrls.find(p => p.id === id);
    if (!preview) return;

    URL.revokeObjectURL(preview.url);

    setPreviewUrls(prev => prev.filter(p => p.id !== id));
    setFiles(prev => prev.filter(file => file !== preview.file));
  };

  const handleClearAll = () => {
    if (!window.confirm("Deseja remover todas as previews?")) return;

    previewUrls.forEach(p => URL.revokeObjectURL(p.url));
    setPreviewUrls([]);
    setFiles([]);

    const input = document.getElementById("carousel-files") as HTMLInputElement;
    if (input) input.value = "";

    setMessage("Previews limpos!");
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSave = async () => {
    if (files.length === 0) return;

    setMessage("Fazendo upload...");

    try {
      for (const file of files) {
        await uploadImageMutation.mutateAsync(file);
      }

      previewUrls.forEach(p => URL.revokeObjectURL(p.url));
      setPreviewUrls([]);
      setFiles([]);

      const input = document.getElementById("carousel-files") as HTMLInputElement;
      if (input) input.value = "";

      setMessage("Imagens adicionadas com sucesso!");
      refetch();
    } catch (err) {
      console.error(err);
      setMessage("Erro ao fazer upload");
    }

    setTimeout(() => setMessage(null), 3000);
  };

  /* =========================
     AÇÕES NAS IMAGENS
  ========================= */

  const handleToggleActive = async (image: CarouselImage) => {
    try {
      await updateImageMutation.mutateAsync({
        id: image.id,
        active: !image.active,
      });

      setMessage(image.active ? "Imagem desativada" : "Imagem ativada");
      refetch();
    } catch {
      setMessage("Erro ao atualizar imagem");
    }

    setTimeout(() => setMessage(null), 3000);
  };

  const handleRemoveImage = async (image: CarouselImage) => {
    if (!image.id) return;
    if (!window.confirm("Deseja remover esta imagem?")) return;

    try {
      await deleteImageMutation.mutateAsync(image.id);
      setMessage("Imagem removida!");
      refetch();
    } catch (err) {
      console.error(err);
      setMessage("Erro ao remover imagem");
    }

    setTimeout(() => setMessage(null), 3000);
  };

  const handleMoveImage = async (
    image: CarouselImage,
    direction: "up" | "down"
  ) => {
    // Obter array já ordenado
    const sorted = [...carouselImages].sort((a, b) => {
      const aPos = parseInt(a.order_position) || 0;
      const bPos = parseInt(b.order_position) || 0;
      return aPos - bPos;
    });

    const currentIndex = sorted.findIndex(img => img.id === image.id);
    if (currentIndex === -1) return;

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    // Encontrar as imagens que serão trocadas
    const currentImage = sorted[currentIndex];
    const targetImage = sorted[targetIndex];

    try {
      // Trocar as posições de ordem
      await updateImageMutation.mutateAsync({
        id: currentImage.id,
        order_position: targetImage.order_position,
      });

      await updateImageMutation.mutateAsync({
        id: targetImage.id,
        order_position: currentImage.order_position,
      });

      setMessage("Ordem atualizada!");
      refetch();
    } catch (err) {
      console.error(err);
      setMessage("Erro ao reordenar imagens");
    }

    setTimeout(() => setMessage(null), 3000);
  };

  /* =========================
     RENDER
  ========================= */

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 py-12">
        <div className="flex justify-between mb-8">
          <h1 className="text-2xl font-bold">Gerenciar Carrossel</h1>
          <Link to="/admin/dashboard" className="text-sm hover:underline">
            Voltar ao dashboard
          </Link>
        </div>

        {/* UPLOAD */}
        <div className="p-6 border rounded-lg mb-8 bg-card">
          <input
            id="carousel-files"
            type="file"
            multiple
            accept="image/*"
            onChange={handleAddFiles}
          />

          {previewUrls.length > 0 && (
            <>
              <div className="flex justify-between my-4">
                <span>Pré-visualização ({previewUrls.length})</span>
                <Button variant="outline" size="sm" onClick={handleClearAll}>
                  Limpar tudo
                </Button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {previewUrls.map(p => (
                  <div key={p.id} className="border rounded p-2">
                    <img
                      src={p.url}
                      className="w-full aspect-video object-cover rounded"
                    />
                    <button
                      onClick={() => handleRemovePreview(p.id)}
                      className="text-red-400 text-sm mt-2"
                    >
                      Remover
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          <Button
            onClick={handleSave}
            disabled={files.length === 0 || uploadImageMutation.isPending}
            className="mt-4"
          >
            {uploadImageMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Salvar imagens
          </Button>
        </div>

        {/* LISTA */}
        <h2 className="text-lg font-semibold mb-4">Imagens do Carrossel</h2>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin" />
          </div>
        ) : sortedImages.length === 0 ? (
          <p className="text-gray-500">Nenhuma imagem no carrossel</p>
        ) : (
          sortedImages.map((image, index) => (
            <div
              key={image.id}
              className={`flex flex-col md:flex-row gap-4 p-4 border rounded mb-3 ${
                !image.active ? "opacity-60" : ""
              }`}
            >
              <img
                src={image.image_url}
                className="w-full md:w-48 aspect-video object-cover rounded"
              />

              <div className="flex-1">
                <div className="flex justify-between">
                  <span>
                    Posição: {index + 1}
                  </span>

                  <Switch
                    checked={image.active}
                    onCheckedChange={() => handleToggleActive(image)}
                  />
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={index === 0}
                    onClick={() => handleMoveImage(image, "up")}
                  >
                    <ArrowUp size={16} />
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={index === sortedImages.length - 1}
                    onClick={() => handleMoveImage(image, "down")}
                  >
                    <ArrowDown size={16} />
                  </Button>

                  <Button
                    size="sm"
                    variant="destructive"
                    className="ml-auto"
                    onClick={() => handleRemoveImage(image)}
                  >
                    Remover
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}

        {message && (
          <div className="mt-6 text-sm text-green-400">{message}</div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CarouselImages;