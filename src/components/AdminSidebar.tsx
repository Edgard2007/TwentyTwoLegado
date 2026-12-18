import {
  Home,
  Package,
  ShoppingCart,
  BarChart3,
  LogOut,
  Image,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import logo from "@/assets/newlogo.png";

interface AdminSidebarProps {
  onClose?: () => void;
}

export const AdminSidebar = ({ onClose }: AdminSidebarProps) => {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { path: "/admin/dashboard", label: "Dashboard", icon: Home },
    { path: "/admin/produtos", label: "Produtos", icon: Package },
    { path: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
    { path: "/admin/estoque", label: "Estoque", icon: BarChart3 },
    { path: "/admin/CarouselImages", label: "Carrossel", icon: Image  },
    { path: "/admin/AdminLookbook", label: "Lookbook", icon: Image  },
    { path: "/admin/AdminCategoriesImage", label: "Categorias", icon: Image  },
    { path: "/admin/topselling", label: "Mais Vendidos", icon: Image  },


  ];

  return (
    <aside className="relative w-64 bg-sidebar border-r border-sidebar-border min-h-screen p-4 flex flex-col">

      {/* BOTÃO FECHAR — MOBILE */}
      <button
        onClick={onClose}
        className="lg:hidden absolute top-4 right-4 text-sidebar-foreground hover:opacity-80 transition"
        aria-label="Fechar menu"
      >
        <X size={20} />
      </button>

      {/* LOGO */}
      <div className="mb-8 px-2">
        <img src={logo} alt="Twenty Two" className="h-12 mb-2" />
        <p className="text-xs text-muted-foreground uppercase tracking-wide">
          Twenty Two Admin
        </p>
      </div>

      {/* MENU */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors
                ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }
              `}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* LOGOUT */}
      <Link
        to="/admin/login"
        onClick={onClose}
        className="flex items-center gap-3 px-3 py-2 rounded-md text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
      >
        <LogOut className="h-5 w-5 shrink-0" />
        <span className="text-sm font-medium">Sair</span>
      </Link>
    </aside>
  );
};
