import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { supabase } from "../lib/supabase";

import {
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

function ImamLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Page khulte hi check: pehle se login hai ya nahi
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const checkExistingLogin = async () => {
      try {
        // Local session check (tez): session nahi to seedha form dikhao
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) return;

        // Session hai: server se verify karo
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) return;

        // Imam profile check
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role, mosque_id")
          .eq("id", user.id)
          .single();

        if (
          !profileError &&
          profile &&
          profile.role === "imam" &&
          profile.mosque_id
        ) {
          // Login hai aur Imam hai -> seedha dashboard
          navigate("/imam/dashboard", { replace: true });
          return;
        }
      } catch (err) {
        console.error(err);
      } finally {
        // Redirect nahi hua to login form dikhao
        if (active) setChecking(false);
      }
    };

    checkExistingLogin();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      // Supabase authentication
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Check Imam profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, mosque_id")
        .eq("id", data.user.id)
        .single();

      if (
        profileError ||
        !profile ||
        profile.role !== "imam" ||
        !profile.mosque_id
      ) {
        await supabase.auth.signOut();

        throw new Error("You are not authorized as a mosque Imam.");
      }

      navigate("/imam/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  // Check chal raha hai: form ka flash na ho
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7f2]">
        <LoaderCircle className="animate-spin text-emerald-800" size={35} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7f2] px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-7 shadow-xl sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-800 text-white">
            <LockKeyhole size={30} />
          </div>

          <h1 className="text-2xl font-extrabold text-gray-900">Imam Login</h1>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to manage your mosque prayer times.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold">
              Email Address
            </label>

            <div className="flex items-center rounded-xl border border-gray-200 px-4 focus-within:border-emerald-700">
              <Mail size={19} className="text-gray-400" />

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-transparent px-3 py-3.5 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold"
            >
              Password
            </label>

            <div className="flex items-center rounded-xl border border-gray-200 px-4 focus-within:border-emerald-700">
              <LockKeyhole size={19} className="text-gray-400" />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-transparent px-3 py-3.5 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="text-gray-400"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3.5 font-bold text-white transition hover:bg-emerald-900 disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle className="animate-spin" size={20} />
                Signing in...
              </>
            ) : (
              "Login to Dashboard"
            )}
          </button>
        </form>

        <div className="mt-7 flex items-center justify-center gap-2 border-t border-gray-100 pt-6 text-xs text-gray-500">
          <ShieldCheck size={17} className="text-emerald-700" />
          Authorized Mosque Imam Access Only
        </div>
      </div>
    </div>
  );
}

export default ImamLogin;