import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import  supabase  from "@/utils/supabase";

export const useAdminAuth = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate("/admin/login");
        return;
      }

      const { data: role } = await supabase
        .from("user_roles")
        .select("admin_role, new_app_role")
        .eq("user_id", user.id)
        .maybeSingle();

      const isAdminUser =
        role?.admin_role === true ||
        role?.new_app_role === "admin";

      if (!isAdminUser) {
        navigate("/admin/login");
        return;
      }

      if (mounted) {
        setIsAdmin(true);
        setIsLoading(false);
      }
    };

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  return { isAdmin, isLoading };
};
