"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserPlus, ShieldAlert, CheckCircle2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OxebetLogo } from "@/components/brand/OxebetLogo";
import { ComplianceEngine } from "@/modules/compliance-engine/service";

export default function CadastroPage() {
  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const ageCheck = ComplianceEngine.verifyMinimumAge(birthDate);
    if (!ageCheck.valid) {
      setError("Cadastro permitido apenas para maiores de 18 anos (Proteção de Menores).");
      return;
    }

    if (!lgpdAccepted) {
      setError("É necessário aceitar os termos de privacidade e LGPD.");
      return;
    }

    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase Auth não configurado neste ambiente local. Configure as variáveis NEXT_PUBLIC_SUPABASE_* no .env.local."
      );
      setLoading(false);
      return;
    }

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          birth_date: birthDate,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
    } else {
      setSuccess("Cadastro realizado! Verifique seu e-mail para confirmar a conta.");
    }
    setLoading(false);
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="oxe-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <OxebetLogo />
          <h1 className="text-xl font-extrabold text-white pt-2">Criar Conta OXEBET</h1>
          <p className="text-xs text-[#929BAA]">
            Verificação de idade (18+), e-mail, telefone e preparação para KYC.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 text-xs text-[#20C997] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#929BAA] mb-1">Nome completo</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#F5C542]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#929BAA] mb-1">
                Nascimento (18+)
              </label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F5C542]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#929BAA] mb-1">Telefone</label>
              <input
                type="tel"
                required
                placeholder="(11) 99999-9999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F5C542]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#929BAA] mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#F5C542]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#929BAA] mb-1">Senha forte</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#F5C542]"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-[#929BAA] cursor-pointer">
            <input
              type="checkbox"
              checked={lgpdAccepted}
              onChange={(e) => setLgpdAccepted(e.target.checked)}
              className="mt-0.5 accent-[#F5C542]"
            />
            <span>
              Declaro ter 18 anos ou mais e concordo com a Política de Privacidade (LGPD) e Jogo Responsável.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] disabled:opacity-50 text-[#090B10] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {loading ? "Criando conta..." : "Cadastrar"}
          </button>
        </form>

        <p className="text-center text-xs text-[#929BAA]">
          Já possui conta?{" "}
          <Link href="/auth/login" className="text-[#F5C542] font-bold hover:underline">
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}
