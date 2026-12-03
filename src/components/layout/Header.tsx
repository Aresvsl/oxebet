"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  PlusCircle,
  ShieldCheck,
  User,
  Ticket,
  LogOut,
  UserCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { OxebetLogo } from "@/components/brand/OxebetLogo";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { formatBRL } from "@/lib/security/sanitize";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function Header() {
  const router = useRouter();
  const {
    demoBalanceCents,
    grantDemoCredits,
    selections,
    setMobileSlipOpen,
    hideBalance,
    toggleHideBalance,
  } = useBetSlip();
  const [authInfo, setAuthInfo] = useState<{
    authenticated: boolean;
    isAdmin: boolean;
    email?: string;
  }>({ authenticated: false, isAdmin: false });
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; body: string; is_read: boolean }>
  >([]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAuthInfo({
            authenticated: Boolean(d.authenticated),
            isAdmin: Boolean(d.isAdmin),
            email: d.email,
          });
        }
      })
      .catch(() => {});

    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.notifications) setNotifications(d.notifications);
      })
      .catch(() => {});
  }, []);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthInfo({ authenticated: false, isAdmin: false });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#090B10]/95 backdrop-blur-md border-b border-white/10 px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 min-w-0">
        <Link href="/" className="focus:outline-none shrink-0">
          <OxebetLogo />
        </Link>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Wallet Pill (Visible on Mobile & Desktop) */}
        <div className="flex items-center gap-1.5 bg-[#111722] border border-white/10 rounded-xl px-2 sm:px-3 py-1 sm:py-1.5 shadow-inner">
          <div className="text-right leading-tight">
            <span className="hidden sm:block text-[9px] uppercase tracking-wider text-[#929BAA]">
              Saldo
            </span>
            <span className="text-[11px] sm:text-xs font-mono font-bold text-[#20C997] whitespace-nowrap">
              {hideBalance ? "R$ •••••" : formatBRL(demoBalanceCents)}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleHideBalance}
            title={hideBalance ? "Mostrar saldo" : "Ocultar saldo"}
            className="p-1 rounded-lg text-[#929BAA] hover:text-white transition cursor-pointer"
          >
            {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={grantDemoCredits}
            title="Adicionar saldo"
            className="p-1 rounded-lg bg-[#F5C542]/15 text-[#F5C542] hover:bg-[#F5C542]/25 transition cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Tablet BetSlip trigger (mobile uses bottom nav) */}
        <button
          type="button"
          onClick={() => setMobileSlipOpen(true)}
          className="hidden lg:inline-flex xl:hidden relative items-center gap-1 px-3 py-2 rounded-xl bg-[#1B2430] border border-white/10 text-xs font-semibold text-white cursor-pointer"
        >
          <Ticket className="w-4 h-4 text-[#F5C542]" />
          <span className="hidden sm:inline">Bilhete</span>
          {selections.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-[#F5C542] text-[#090B10] text-[10px] font-bold">
              {selections.length}
            </span>
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notificações"
            className="relative p-2 rounded-xl bg-[#111722] border border-white/10 text-[#929BAA] hover:text-white transition cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {notifications.some((n) => !n.is_read) && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F5C542]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-[#111722] border border-white/15 shadow-2xl p-3 space-y-2 z-50">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-white">Notificações</span>
                <button
                  type="button"
                  onClick={() => {
                    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
                    setNotifOpen(false);
                  }}
                  className="text-[10px] text-[#F5C542] hover:underline cursor-pointer"
                >
                  Marcar lidas
                </button>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl p-2.5 text-xs border ${
                      n.is_read
                        ? "bg-[#090B10]/50 border-white/5 text-[#929BAA]"
                        : "bg-[#1B2430] border-[#F5C542]/30 text-white"
                    }`}
                  >
                    <p className="font-bold">{n.title}</p>
                    <p className="text-[11px] opacity-80 mt-0.5">{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {authInfo.isAdmin && (
          <Link
            href="/admin"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/40 hover:bg-[#F5C542]/25 text-xs font-bold text-[#F5C542] transition"
          >
            <ShieldCheck className="w-4 h-4" />
            Admin
          </Link>
        )}

        {authInfo.authenticated ? (
          <div className="flex items-center gap-2">
            <Link
              href="/conta"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1B2430] border border-white/10 hover:border-[#F5C542]/40 text-xs font-semibold text-white transition"
            >
              <UserCircle className="w-4 h-4 text-[#20C997]" />
              <span className="max-w-[120px] truncate">{authInfo.email ?? "Minha Conta"}</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sair da conta"
              className="p-2 rounded-xl bg-[#1B2430] hover:bg-[#EF4444]/20 border border-white/10 hover:border-[#EF4444]/40 text-[#929BAA] hover:text-[#EF4444] transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <Link
              href="/auth/login"
              className="px-3.5 py-2 rounded-xl bg-[#1B2430] hover:bg-[#253141] text-xs font-semibold text-white transition"
            >
              Entrar
            </Link>

            <Link
              href="/auth/cadastro"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] text-[#090B10] text-xs font-extrabold transition"
            >
              <User className="w-3.5 h-3.5" />
              Cadastrar
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
