// components/ImageUpload.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ImageUploadProps {
  onImageUrlChange: (url: string) => void;
  currentUrl?: string;
}

const ImageUpload = ({ onImageUrlChange, currentUrl = "" }: ImageUploadProps) => {
  const [preview, setPreview] = useState<string>(currentUrl);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Criar preview local
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setPreview(result);
        onImageUrlChange(result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="imageUrl">URL da Imagem</Label>
        <Input
          id="imageUrl"
          value={currentUrl}
          onChange={(e) => {
            setPreview(e.target.value);
            onImageUrlChange(e.target.value);
          }}
          placeholder="https://exemplo.com/imagem.jpg"
        />
      </div>

      <div>
        <Label>Ou faça upload</Label>
        <Input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="cursor-pointer"
        />
      </div>

      {preview && (
        <div className="mt-4">
          <Label>Pré-visualização</Label>
          <div 
            className="aspect-[3/4] w-48 mt-2 border rounded overflow-hidden"
            style={{
              backgroundImage: `url(${preview})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          />
        </div>
      )}
    </div>
  );
};

export default ImageUpload;