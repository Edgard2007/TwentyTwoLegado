  import { Button } from "@/components/ui/button";
  import { Input } from "@/components/ui/input";
  import { Label } from "@/components/ui/label";
  import { Mail, Lock } from "lucide-react";
  import { useState } from "react";
  import { useNavigate } from "react-router-dom";
  import  supabase  from "@/utils/supabase";
  import { useToast } from "@/hooks/use-toast";
  import logo from "@/assets/logo.png";

  const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();

    const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);

      try {
        // 1. Fazer login no Supabase Auth
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        if (data.user) {
          console.log("Usuário autenticado:", data.user.id);
          
          // 2. Verificar se é admin - CORREÇÃO: Não há coluna 'role', usar 'admin_role'
          const { data: roleData, error: roleError } = await supabase
            .from("user_roles")
            .select("admin_role, new_app_role") // Buscar ambos os campos
            .eq("user_id", data.user.id)
            .maybeSingle();

          if (roleError) {
            console.error("Erro ao verificar role:", roleError);
            await supabase.auth.signOut();
            toast({
              variant: "destructive",
              title: "Erro de verificação",
              description: "Não foi possível verificar suas permissões.",
            });
            return;
          }

          console.log("Dados da role encontrados:", roleData);

          // 3. Verificar se é admin de alguma forma
          let isAdmin = false;
          
          // Verificar pelo campo admin_role (boolean)
          if (roleData?.admin_role === true) {
            isAdmin = true;
          }
          
          // Verificar pelo campo new_app_role (se for string/enum)
          if (!isAdmin && roleData?.new_app_role) {
            const roleValue = roleData.new_app_role;
            if (typeof roleValue === 'string' && roleValue.toLowerCase() === 'admin') {
              isAdmin = true;
            }
          }

          if (!isAdmin) {
            console.log("Usuário não é admin. Role data:", roleData);
            await supabase.auth.signOut();
            toast({
              variant: "destructive",
              title: "Acesso negado",
              description: "Você não tem permissão de administrador.",
            });
            return;
          }

          // 4. Login bem-sucedido
          toast({
            title: "Login realizado!",
            description: "Bem-vindo ao painel administrativo.",
          });
          navigate("/admin/dashboard");
        }
      } catch (error: any) {
        console.error("Erro no login:", error);
        toast({
          variant: "destructive",
          title: "Erro ao fazer login",
          description: error.message || "Verifique suas credenciais e tente novamente.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-card border border-border rounded-lg p-8">
            <div className="flex justify-center mb-6">
              <img src={logo} alt="Twenty Two" className="h-16" />
            </div>
            
            <h1 className="text-2xl font-bold text-center mb-8 uppercase tracking-wide text-muted-foreground">
              Admin Panel
            </h1>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@twentytwo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="········"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                size="lg" 
                className="w-full uppercase tracking-wide"
                disabled={isLoading}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Acesso restrito a administradores
              </p>
            </form>
          </div>
        </div>
      </div>
    );
  };

  export default Login;