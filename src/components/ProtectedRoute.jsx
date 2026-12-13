
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { supabase } from "../lib/supabase";

function ProtectedRoute({ children }) {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const checkImam = async () => {
      try {
        const { data: { user } } =
          await supabase.auth.getUser();

        if (!user) {
          if (active) setAuthorized(false);
          return;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("role, mosque_id")
          .eq("id", user.id)
          .single();

        if (error) throw error;

        if (active) {
          setAuthorized(
            data.role === "imam" && !!data.mosque_id
          );
        }

      } catch (error) {
        console.error("Authorization error:", error);

        if (active) setAuthorized(false);

      } finally {
        if (active) setLoading(false);
      }
    };

    checkImam();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Checking authorization...
      </div>
    );
  }

  if (!authorized) {
    return <Navigate to="/imam/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
