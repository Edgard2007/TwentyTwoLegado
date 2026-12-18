import { ShoppingCart, Menu, X, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import logo from "@/assets/logo.png";
import { useCart } from "@/contexts/CartContext";
import { useState } from "react";
import { CartSidebar } from "@/components/CartSidebar";

export const Header = () => {
  const { getItemCount } = useCart();
  const itemCount = getItemCount();

  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);

  const navigate = useNavigate();

  // MAPA DE CATEGORIAS (nome exibido + slug usado no catálogo)
  const categories = [
    { label: "Início", slug: "home" },
    { label: "Catálogo Completo", slug: null },
    { label: "Acessórios", slug: "acessorios" },
    { label: "Tênis", slug: "tenis" },
    { label: "Perfumes", slug: "perfumes" },
    { label: "AS RUAS PRECISAM DO HEXA", slug: "sale2", highlight: true },
    { label: "AS MINA VESTEM 22", slug: "sale1", highlight: true },
    { label: "Lookbook", slug: "lookbook" },
  ];

  const handleNavigate = (slug: string | null) => {
    if (!slug) {
      navigate("/catalogo");
    } else {
      navigate(`/categoria/${slug}`);
    }
    setMenuOpen(false);

    if (slug === "lookbook") {
      navigate("/blog");
    }

    setMenuOpen(false);

    if (slug === "home") {
      navigate("/home");
    }

    setMenuOpen(false);
  };

  return (
    <header className="fixed top-0 w-full z-50 bg-black">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between relative">

        {/* LOGO */}
        <Link to="/home">
          <img src={logo} alt="Logo" className="h-10" />
        </Link>

        {/* NAV DESKTOP */}
        <nav className="hidden lg:flex gap-8 text-sm uppercase tracking-wide text-white">
          {categories.map((cat) => (
            <button
              key={cat.label}
              onClick={() => handleNavigate(cat.slug)}
              className={`transition hover:text-zinc-300 ${cat.highlight ? "text-red-500 hover:text-red-400" : ""
                }`}
            >
              {cat.label}
            </button>
          ))}
        </nav>

        {/* ACTIONS */}
        <div className="flex items-center gap-4 text-white">

          {/* SEARCH */}
          <button
            onClick={() => navigate("/catalogo")}
            className="hover:text-zinc-300 transition"
          >
            <Search className="h-5 w-5" />
          </button>

          {/* CART */}
          <button
            onClick={() => setCartOpen(true)}
            className="relative hover:text-zinc-300 transition"
          >
            <ShoppingCart className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-white text-black text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>

          {/* MOBILE MENU BUTTON */}
          <button
            onClick={() => setMenuOpen(true)}
            className="lg:hidden ml-2"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <aside
        className={`fixed inset-0 bg-black z-[999] transform transition-transform duration-300 lg:hidden
        ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <img src={logo} alt="Logo" className="h-9" />
          <button onClick={() => setMenuOpen(false)}>
            <X className="h-6 w-6 text-white" />
          </button>
        </div>

        <nav className="flex flex-col gap-4 p-6 text-white uppercase tracking-wide">
          {categories.map((cat) => (
            <button
              key={cat.label}
              onClick={() => handleNavigate(cat.slug)}
              className={`py-2 border-b border-white/10 text-left hover:text-zinc-300 ${cat.highlight ? "text-red-500" : ""
                }`}
            >
              {cat.label}
            </button>
          ))}
        </nav>
      </aside>

      <CartSidebar open={isCartOpen} onClose={() => setCartOpen(false)} />
    </header>
  );
};
