"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, CheckCircle2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OxebetLogo } from "@/components/brand/OxebetLogo";

export default function RecoverPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase Auth não configurado neste ambiente local.");
      setLoading(false);
      return;
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/conta`,
    });

    if (resetError) {
      setError(resetError.message);
    } else {
      setMessage("Se o e-mail existir, enviamos as instruções de recuperação de senha.");
    }
    setLoading(false);
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="oxe-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <OxebetLogo />
          <h1 className="text-xl font-extrabold text-white pt-2">Recuperar Senha</h1>
          <p className="text-xs text-[#929BAA]">
            Informe seu e-mail cadastrado para receber o link de redefinição.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="p-3 rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 text-xs text-[#20C997] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleReset} className="space-y-4">
          <input
            type="email"
            required
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#F5C542]"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] text-[#090B10] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            {loading ? "Enviando..." : "Enviar link de recuperação"}
          </button>
        </form>

        <p className="text-center text-xs">
          <Link href="/auth/login" className="text-[#929BAA] hover:text-white">
            Voltar ao login
          </Link>
        </p>
      </div>
    </div>
  );
}
