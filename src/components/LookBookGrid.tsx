// components/LookbookGrid.tsx
"use client";

import  supabase  from "@/utils/supabase";

interface LookbookItem {
  id: string;
  image_path: string;
  title: string;
  description: string;
  order: number;
}

interface LookbookGridProps {
  items: LookbookItem[];
}

const LookbookGrid = ({ items }: LookbookGridProps) => {
  if (!items || items.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-lg text-muted-foreground">
          Lookbook em construção. Volte em breve!
        </p>
      </div>
    );
  }

  return (
    <section className="mb-20">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {items.map((item) => (
          <div
            key={item.id}
            className="group relative overflow-hidden rounded-lg transition-transform duration-300 hover:scale-[1.02]"
          >
            {/* Imagem do Supabase Storage */}
            <div 
              className="aspect-[3/4] w-full bg-cover bg-center"
              style={{
                backgroundImage: `url(${supabase.storage
                  .from('lookbook-images')
                  .getPublicUrl(item.image_path).data.publicUrl})`,
              }}
            />
            
            {/* Overlay com informações */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
              <h3 className="text-2xl font-bold text-white mb-2">
                {item.title}
              </h3>
              <p className="text-white/80">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default LookbookGrid;