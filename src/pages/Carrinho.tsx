import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2, MapPin, Loader2, Tag, Truck } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Endereço da loja
const LOJA_ENDERECO = {
  cep: "06501-145",
  logradouro: "Rua 15 de Novembro",
  numero: "118",
  bairro: "Centro",
  cidade: "Santana de Parnaíba",
  uf: "SP"
};

// Tabela de fretes por região (valores em R$)
const FRETE_VALORES = {
  local: 0, // Santana de Parnaíba - GRÁTIS
  grande_sp: 15.90, // Grande São Paulo
  interior_sp: 25.90, // Interior de SP
  sudeste: 35.90, // Outros estados do Sudeste (RJ, MG, ES)
  sul: 45.90, // Região Sul
  centro_oeste: 55.90, // Região Centro-Oeste
  nordeste: 65.90, // Região Nordeste
  norte: 75.90, // Região Norte
};

// Prazos de entrega por região (em dias úteis)
const PRAZOS_ENTREGA = {
  local: 1, // Santana de Parnaíba - 1 dia útil
  grande_sp: 2, // Grande São Paulo - 2 dias úteis
  interior_sp: 4, // Interior de SP - 4 dias úteis
  sudeste: 5, // Sudeste - 5 dias úteis
  sul: 7, // Sul - 7 dias úteis
  centro_oeste: 9, // Centro-Oeste - 9 dias úteis
  nordeste: 12, // Nordeste - 12 dias úteis
  norte: 15, // Norte - 15 dias úteis
};

// Mapeamento de UFs por região
const REGIOES_UF = {
  sudeste: ["SP", "RJ", "MG", "ES"],
  sul: ["PR", "SC", "RS"],
  centro_oeste: ["DF", "GO", "MT", "MS"],
  nordeste: ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  norte: ["AC", "AP", "AM", "PA", "RO", "RR", "TO"],
};

interface AddressData {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
  complemento?: string;
}

interface FreteData {
  valor: number;
  prazo: number;
  regiao: string;
}

const Carrinho = () => {
  const { items, updateQuantity, removeItem, getTotal } = useCart();
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMessage, setCouponMessage] = useState({ type: "", text: "" });
  const [cep, setCep] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);
  const [address, setAddress] = useState<AddressData | null>(null);
  const [cepError, setCepError] = useState("");
  const [frete, setFrete] = useState<FreteData | null>(null);
  const [calculatingFrete, setCalculatingFrete] = useState(false);

  // Função para determinar região baseado no UF
  const determinarRegiao = (uf: string): string => {
    // Primeiro verifica se é Santana de Parnaíba (local)
    if (address?.cidade?.toLowerCase().includes("santana de parnaíba")) {
      return "local";
    }

    // Verifica se é Grande SP (cidades da região metropolitana de SP)
    const grandeSP = [
      "são paulo", "guarulhos", "campinas", "são bernardo", "santo andré",
      "osasco", "são josé dos campos", "ribeirão preto", "sorocaba", "santos",
      "diadema", "mauá", "carapicuíba", "itaquaquecetuba", "barueri",
      "taboão da serra", "suzano", "sumaré", "indaiatuba", "jundiaí"
    ];

    if (uf === "SP") {
      const cidadeLower = address?.cidade?.toLowerCase() || "";
      if (grandeSP.some(cidade => cidadeLower.includes(cidade))) {
        return "grande_sp";
      }
      return "interior_sp";
    }

    // Verifica outras regiões
    for (const [regiao, ufs] of Object.entries(REGIOES_UF)) {
      if (ufs.includes(uf)) {
        return regiao;
      }
    }

    return "sudeste"; // Padrão
  };

  // Função para calcular frete
  const calcularFrete = (uf: string, cidade: string) => {
    setCalculatingFrete(true);

    // Simula um pequeno delay para dar feedback visual
    setTimeout(() => {
      const regiao = determinarRegiao(uf);
      const valor = FRETE_VALORES[regiao as keyof typeof FRETE_VALORES] || FRETE_VALORES.sudeste;
      const prazo = PRAZOS_ENTREGA[regiao as keyof typeof PRAZOS_ENTREGA] || PRAZOS_ENTREGA.sudeste;

      setFrete({
        valor,
        prazo,
        regiao
      });

      setCalculatingFrete(false);
    }, 500);
  };

  const handleCepBlur = async () => {
    const cleanCep = cep.replace(/\D/g, "");

    if (cleanCep.length !== 8) {
      setCepError("CEP deve ter 8 dígitos");
      setAddress(null);
      setFrete(null);
      return;
    }

    setLoadingCep(true);
    setCepError("");

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();

      if (data.erro) {
        setCepError("CEP não encontrado");
        setAddress(null);
        setFrete(null);
      } else {
        const newAddress = {
          cep: data.cep,
          logradouro: data.logradouro,
          bairro: data.bairro,
          cidade: data.localidade,
          uf: data.uf,
          complemento: data.complemento
        };

        setAddress(newAddress);
        setCepError("");

        // Calcula frete automaticamente após buscar o CEP
        calcularFrete(data.uf, data.localidade);
      }
    } catch (error) {
      setCepError("Erro ao buscar CEP");
      setAddress(null);
      setFrete(null);
    } finally {
      setLoadingCep(false);
    }
  };

  const formatCep = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 5) return numbers;
    if (numbers.length <= 8) return `${numbers.slice(0, 5)}-${numbers.slice(5)}`;
    return numbers.slice(0, 8).replace(/(\d{5})(\d{3})/, "$1-$2");
  };

  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCep(e.target.value);
    setCep(formatted);
    if (formatted.length === 9) {
      setTimeout(() => handleCepBlur(), 300);
    }
  };

  const subtotal = getTotal(); // Preço original sem desconto
  const shipping = frete?.valor || 0; // Frete calculado

  // Função para verificar se um produto é Air Force
  const isAirForce = (productName: string) => {
    return productName.toLowerCase().includes("air force");
  };

  // Função para calcular o total com desconto do cupom FORCE22
  const calculateTotalWithForce22 = () => {
    if (appliedCoupon !== "FORCE22") return subtotal;

    let total = 0;
    let airForceCount = 0;

    items.forEach(item => {
      if (isAirForce(item.name)) {
        airForceCount += item.quantity;
      }
    });

    if (airForceCount < 2) return subtotal;

    let discountedAirForceCount = 0;

    items.forEach(item => {
      if (isAirForce(item.name)) {
        for (let i = 0; i < item.quantity; i++) {
          if (discountedAirForceCount < 2) {
            total += 0;
            discountedAirForceCount++;
          } else {
            total += item.price;
          }
        }
      } else {
        total += item.price * item.quantity;
      }
    });

    return total;
  };

  const totalWithDiscount = calculateTotalWithForce22();
  const discountAmount = subtotal - totalWithDiscount;
  const totalComFrete = totalWithDiscount + shipping;

  // Função para aplicar o cupom
  const applyCoupon = () => {
    const couponCode = coupon.trim().toUpperCase();

    if (couponCode === "FORCE22") {
      const airForceCount = items.filter(item => isAirForce(item.name))
        .reduce((total, item) => total + item.quantity, 0);

      if (airForceCount >= 2) {
        setAppliedCoupon("FORCE22");
        setCouponMessage({
          type: "success",
          text: "Cupom não está mais disponível"
        });
      } else {
        setCouponMessage({
          type: "error",
          text: "Cupom não está mais disponível"
        });
        setAppliedCoupon(null);
      }
    } else {
      setCouponMessage({
        type: "error",
        text: "Cupom inválido."
      });
      setAppliedCoupon(null);
    }
  };

  // Função para remover o cupom
  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCoupon("");
    setCouponMessage({ type: "", text: "" });
  };

  // Efeito para verificar se ainda tem Air Force suficiente quando os itens mudam
  useEffect(() => {
    if (appliedCoupon === "FORCE22") {
      const airForceCount = items.filter(item => isAirForce(item.name))
        .reduce((total, item) => total + item.quantity, 0);

      if (airForceCount < 2) {
        setAppliedCoupon(null);
        setCouponMessage({
          type: "error",
          text: "Cupom não está mais disponível"
        });

        setTimeout(() => {
          setCouponMessage({ type: "", text: "" });
        }, 3000);
      }
    }
  }, [items, appliedCoupon]);

  const handleWhatsAppCheckout = () => {
    if (items.length === 0) return;

    let message = "*Pedido Twenty Two*\n\n";

    let airForceCount = 0;

    items.forEach((item, index) => {
      const isAirForceItem = isAirForce(item.name);

      message += `*${index + 1}. ${item.name}*\n`;
      if (item.size) message += `   Tamanho: ${item.size}\n`;
      if (item.color) message += `   Cor: ${item.color}\n`;
      message += `   Quantidade: ${item.quantity}\n`;

      if (isAirForceItem && appliedCoupon === "FORCE22") {
        let itemsProcessed = 0;
        for (let i = 0; i < item.quantity; i++) {
          if (airForceCount < 2) {
            message += `   Preço com desconto: R$ 100,00\n`;
            airForceCount++;
            itemsProcessed++;
          }
        }
        if (itemsProcessed < item.quantity) {
          const regularPriceCount = item.quantity - itemsProcessed;
          message += `   Preço normal: R$ ${item.price.toFixed(2)} (${regularPriceCount} unidade${regularPriceCount > 1 ? 's' : ''})\n`;
        }
      } else {
        message += `   Preço: R$ ${item.price.toFixed(2)}\n`;
      }

      message += `   Subtotal: R$ ${(item.price * item.quantity).toFixed(2)}\n\n`;
    });

    message += `*Resumo do Pedido:*\n`;
    message += `Subtotal: R$ ${subtotal.toFixed(2)}\n`;

    if (discountAmount > 0) {
      message += `Desconto (FORCE22): -R$ ${discountAmount.toFixed(2)}\n`;
    }

    if (frete) {
      message += `Frete (${frete.regiao.replace('_', ' ')}): R$ ${frete.valor.toFixed(2)}\n`;
      message += `Prazo de entrega: ${frete.prazo} dia${frete.prazo > 1 ? 's' : ''} útil(eis)\n`;
    } else {
      message += `Frete: GRÁTIS\n`;
    }

    message += `*Total: R$ ${totalComFrete.toFixed(2)}*\n\n`;

    if (appliedCoupon === "FORCE22") {
      message += `*Promoção FORCE22:*\n`;
      message += `2 produtos Air Force por R$ 100 cada\n\n`;
    }

    if (address) {
      message += `*Endereço de Entrega:*\n`;
      message += `${address.logradouro}\n`;
      if (address.complemento) message += `${address.complemento}\n`;
      message += `${address.bairro}\n`;
      message += `${address.cidade} - ${address.uf}\n`;
      message += `CEP: ${address.cep}\n\n`;
    }

    message += `Gostaria de finalizar este pedido!`;

    const encodedMessage = encodeURIComponent(message);
    const whatsappNumber = "5511933358701";
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

    window.open(whatsappUrl, "_blank");
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen">
        <Header />

        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="text-center py-20 animate-fade-in">
            <h1 className="text-4xl font-bold mb-4 uppercase tracking-wide animate-fade-in-up">Carrinho Vazio</h1>
            <p className="text-muted-foreground mb-8 animate-fade-in-up [animation-delay:200ms]">Adicione produtos para começar suas compras</p>
            <Button
              onClick={() => window.location.href = "/catalogo"}
              className="animate-fade-in-up [animation-delay:400ms] hover:scale-105 transition-transform w-full sm:w-auto"
            >
              Ver Catálogo
            </Button>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-2 uppercase tracking-wide animate-fade-in-up">Seu Carrinho</h1>
        <p className="text-muted-foreground mb-8 animate-fade-in-up [animation-delay:200ms]">Revise seus itens antes de finalizar</p>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item, index) => {
              const isAirForceItem = isAirForce(item.name);

              return (
                <div
                  key={item.id}
                  className={`bg-card border ${isAirForceItem ? 'border-primary/30 bg-primary/5' : 'border-border'} p-6 animate-fade-in-up hover:border-primary transition-all`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex flex-col sm:flex-row gap-6">
                    <img src={item.image} alt={item.name} className="w-20 h-20 sm:w-24 sm:h-24 object-contain bg-muted rounded" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium">{item.name}</h3>
                        {isAirForceItem && (
                          <span className="text-xs px-2 py-1 bg-primary/20 text-primary rounded-full flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            Air Force
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2 mb-3">
                        {item.size && (
                          <span className="text-xs px-2 py-1 bg-secondary rounded">Tamanho: {item.size}</span>
                        )}
                        {item.color && (
                          <span className="text-xs px-2 py-1 bg-secondary rounded">Cor: {item.color}</span>
                        )}
                      </div>

                      {appliedCoupon === "FORCE22" && isAirForceItem && (
                        <div className="mb-3 text-sm">
                          <span className="text-green-500 font-medium">Promoção FORCE22:</span>
                          <span className="text-muted-foreground ml-2">
                            {item.quantity} unidade{item.quantity > 1 ? 's' : ''} -
                            {item.quantity === 1 ? (
                              <span> R$ 100,00 (primeiro Air Force)</span>
                            ) : (
                              <span> 2 por R$ 200,00 (R$ 100 cada)</span>
                            )}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground">Quantidade:</span>
                          <div className="flex items-center border border-border rounded">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center text-sm">{item.quantity}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Preço unitário</p>
                          {appliedCoupon === "FORCE22" && isAirForceItem ? (
                            <>
                              <p className="font-bold text-green-500">R$ 100,00 (promoção)</p>
                              <p className="text-xs text-muted-foreground line-through">R$ {item.price.toFixed(2)}</p>
                            </>
                          ) : (
                            <p className="font-bold">R$ {item.price.toFixed(2)}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive self-start sm:self-auto mt-2 sm:mt-0"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-4">
            <div className="bg-card border border-border p-6 animate-fade-in-up [animation-delay:400ms] lg:sticky lg:top-28 lg:self-start">
              <h2 className="text-xl font-bold mb-6 uppercase tracking-wide">Resumo do Pedido</h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal ({items.length} {items.length === 1 ? 'item' : 'itens'})</span>
                  <span className="font-medium">R$ {subtotal.toFixed(2)}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-500">
                    <span className="font-medium">Desconto FORCE22</span>
                    <span className="font-bold">-R$ {discountAmount.toFixed(2)}</span>
                  </div>
                )}

                {frete && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Truck className="h-4 w-4" />
                      Frete ({frete.regiao.replace('_', ' ')})
                    </span>
                    {frete.valor === 0 ? (
                      <span className="font-bold text-green-500">GRÁTIS</span>
                    ) : (
                      <span className="font-medium">R$ {frete.valor.toFixed(2)}</span>
                    )}
                  </div>
                )}

                {frete && frete.prazo > 0 && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Prazo de entrega</span>
                    <span>{frete.prazo} dia{frete.prazo > 1 ? 's' : ''} útil(eis)</span>
                  </div>
                )}
              </div>

              {/* Seção de Cupom */}
              <div className="mb-6">
                <Label className="text-sm text-muted-foreground mb-2 block">
                  Cupom de Desconto
                </Label>

                {appliedCoupon ? (
                  <Alert className="bg-green-500/10 border-green-500/20 mb-3">
                    <AlertDescription className="text-sm flex items-center justify-between">
                      <div>
                        <span className="flex items-center gap-2 mb-1">
                          <Tag className="h-4 w-4 text-green-500" />
                          <span className="font-medium">Cupom FORCE22 aplicado!</span>
                        </span>
                        <p className="text-xs text-muted-foreground">
                          2 produtos Air Force por R$ 100 cada
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs hover:bg-red-500/10 hover:text-red-500"
                        onClick={removeCoupon}
                      >
                        Remover
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      placeholder="Digite o cupom"
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={applyCoupon}
                    >
                      Aplicar
                    </Button>
                  </div>
                )}

                {couponMessage.text && !appliedCoupon && (
                  <p className={`text-xs mt-2 ${couponMessage.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                    {couponMessage.text}
                  </p>
                )}

                {!appliedCoupon && (
                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    FORCE22: 2 produtos Air Force por R$ 100 cada
                  </p>
                )}
              </div>

              {/* Seção de CEP */}
              <div className="mb-6">
                <Label className="text-sm text-muted-foreground mb-2 block">
                  Calcular Frete
                </Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="CEP"
                      value={cep}
                      onChange={handleCepChange}
                      onBlur={handleCepBlur}
                      className="pl-9"
                      maxLength={9}
                    />
                  </div>
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={handleCepBlur}
                    disabled={loadingCep || calculatingFrete}
                  >
                    {loadingCep || calculatingFrete ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {loadingCep ? "Buscando..." : "Calculando..."}
                      </>
                    ) : (
                      "Calcular"
                    )}
                  </Button>
                </div>

                {cepError && (
                  <p className="text-xs text-red-500 mt-2">
                    {cepError}
                  </p>
                )}

                {address && (
                  <Alert className="mt-3 bg-secondary/50 border-border">
                    <AlertDescription className="text-sm">
                      <p className="font-medium mb-1">Endereço encontrado:</p>
                      <p>{address.logradouro}</p>
                      {address.complemento && <p>{address.complemento}</p>}
                      <p>{address.bairro}</p>
                      <p>{address.cidade} - {address.uf}</p>

                      {frete && frete.valor > 0 && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium flex items-center gap-1">
                              <Truck className="h-4 w-4" />
                              Frete para sua região:
                            </span>
                            <span className="font-bold">R$ {frete.valor.toFixed(2)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Prazo estimado: {frete.prazo} dia{frete.prazo > 1 ? 's' : ''} útil(eis)
                          </p>
                        </div>
                      )}

                      {frete && frete.valor === 0 && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <div className="flex items-center gap-1 text-green-500 font-medium">
                            <Truck className="h-4 w-4" />
                            <span>Frete grátis para sua região!</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Prazo estimado: {frete.prazo} dia{frete.prazo > 1 ? 's' : ''} útil(eis)
                          </p>
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                <p className="text-xs text-muted-foreground mt-2">
                  Digite seu CEP para calcular o frete
                </p>
              </div>

              <div className="border-t border-border pt-4 mb-6">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>R$ {totalComFrete.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <p className="text-xs text-green-500 text-right mt-1">
                    Você economizou R$ {discountAmount.toFixed(2)}
                  </p>
                )}
              </div>

              <Button
                size="lg"
                className="w-full uppercase tracking-wide hover:scale-105 transition-transform"
                onClick={handleWhatsAppCheckout}
              >
                Finalizar no WhatsApp
              </Button>
              <p className="text-xs text-center text-muted-foreground mt-3">
                Você será redirecionado para o WhatsApp para confirmar seu pedido
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Carrinho;