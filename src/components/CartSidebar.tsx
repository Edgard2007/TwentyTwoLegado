import { useCart } from "@/contexts/CartContext";
import { X, Trash2, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Importar useNavigate

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

export const CartSidebar = ({ open, onClose }: CartSidebarProps) => {
  const { items, updateQuantity, removeItem, getTotal } = useCart();
  const navigate = useNavigate(); // Hook de navegação
  const subtotal = getTotal();
  const shipping = 0;
  const total = subtotal + shipping;

  // Fechar com tecla ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Função para ir ao carrinho
  const handleGoToCart = () => {
    onClose(); // Fecha a sidebar
    navigate("/carrinho"); // Navega para a página do carrinho
  };

  // Função alternativa se você quiser manter o WhatsApp como opção secundária
  const handleWhatsAppCheckout = () => {
    if (items.length === 0) return;

    let message = "*Pedido Twenty Two*\n\n";
    items.forEach((item, index) => {
      message += `*${index + 1}. ${item.name}*\n`;
      if (item.size) message += `   Tamanho: ${item.size}\n`;
      if (item.color) message += `   Cor: ${item.color}\n`;
      message += `   Quantidade: ${item.quantity}\n`;
      message += `   Preço: R$ ${item.price.toFixed(2)}\n\n`;
    });
    message += `*Total: R$ ${total.toFixed(2)}*\n\nGostaria de finalizar este pedido!`;
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/5511933358701?text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank");
  };

  return (
    <>
      {/* Fundo semitransparente */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-40 transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 right-0 h-screen w-screen sm:w-[480px] bg-background shadow-2xl z-50 border-l border-border flex flex-col transform transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-bold uppercase tracking-wide">
            Seu Carrinho
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Conteúdo principal */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <p className="text-muted-foreground text-center mt-20">
              Seu carrinho está vazio.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 border border-border rounded-lg p-3 bg-card"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-20 object-contain bg-muted rounded"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-medium">{item.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      R$ {item.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="text-sm w-6 text-center">
                        {item.quantity}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Rodapé fixo */}
        {items.length > 0 && (
          <div className="border-t border-border p-4 space-y-2 bg-background">
            <div className="flex justify-between text-sm">
              <span>Subtotal:</span>
              <span className="font-medium">R$ {subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Frete:</span>
              <span className="font-bold">GRÁTIS</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
              <span>Total:</span>
              <span>R$ {total.toFixed(2)}</span>
            </div>

            {/* Botão principal - Ir para o carrinho */}
            <Button
              size="lg"
              className="w-full uppercase tracking-wide hover:scale-105 transition-transform mt-2 bg-white text-black hover:bg-gray-200"
              onClick={handleGoToCart}
            >
              Ver Carrinho
            </Button>

            {/* Opção secundária - WhatsApp (opcional) */}
            <Button
              size="lg"
              variant="outline"
              className="w-full uppercase tracking-wide hover:scale-105 transition-transform mt-2 border-green-600 text-green-600 hover:bg-green-600 hover:text-white"
              onClick={handleWhatsAppCheckout}
            >
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.76.982.998-3.675-.236-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.9 6.994c-.004 5.45-4.438 9.88-9.888 9.88m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.333.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.333 11.893-11.893 0-3.18-1.24-6.162-3.495-8.411"/>
              </svg>
              Finalizar no WhatsApp
            </Button>
          </div>
        )}
      </aside>
    </>
  );
};