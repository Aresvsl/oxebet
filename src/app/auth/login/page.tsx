"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OxebetLogo } from "@/components/brand/OxebetLogo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase Auth não configurado neste ambiente local. Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no .env.local."
      );
      setLoading(false);
      return;
    }

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push("/conta");
    router.refresh();
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="oxe-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <OxebetLogo />
          <h1 className="text-xl font-extrabold text-white pt-2">Entrar na OXEBET</h1>
          <p className="text-xs text-[#929BAA]">
            Acesse sua conta com autenticação segura e controle de sessão.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#929BAA] mb-1.5">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#F5C542]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#929BAA] mb-1.5">Senha</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#F5C542]"
            />
          </div>

          <div className="flex justify-end">
            <Link
              href="/auth/recuperar-senha"
              className="text-xs text-[#F5C542] hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] disabled:opacity-50 text-[#090B10] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {loading ? "Autenticando..." : "Entrar"}
          </button>
        </form>

        <p className="text-center text-xs text-[#929BAA]">
          Ainda não tem conta?{" "}
          <Link href="/auth/cadastro" className="text-[#F5C542] font-bold hover:underline">
            Criar cadastro
          </Link>
        </p>
      </div>
    </div>
  );
}
