"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Radio,
  Star,
  History,
  UserCircle,
  ShieldCheck,
  Calculator,
  Award,
  Gift,
  LifeBuoy,
} from "lucide-react";
import { SportIcon } from "@/components/brand/SportIcons";

const MAIN_NAV = [
  { href: "/", label: "Início", icon: Home },
  { href: "/ao-vivo", label: "Ao vivo", icon: Radio, isLive: true },
];

const SPORTS_NAV = [
  { href: "/esportes/futebol", label: "Futebol", slug: "futebol" },
  { href: "/esportes/basquete", label: "Basquete", slug: "basquete" },
  { href: "/esportes/mma", label: "MMA / UFC", slug: "mma" },
  { href: "/esportes/boxe", label: "Boxe", slug: "boxe" },
  { href: "/esportes/nfl", label: "NFL", slug: "nfl" },
  { href: "/esportes/hoquei", label: "Hóquei (NHL)", slug: "hoquei" },
  { href: "/esportes/handebol", label: "Handebol", slug: "handebol" },
  { href: "/esportes/tenis", label: "Tênis", slug: "tenis" },
  { href: "/esportes/volei", label: "Vôlei", slug: "volei" },
  { href: "/esportes/esports", label: "eSports", slug: "esports" },
];

const USER_NAV = [
  { href: "/favoritos", label: "Favoritos", icon: Star },
  { href: "/historico", label: "Histórico", icon: History },
  { href: "/ranking", label: "Ranking", icon: Award },
  { href: "/comunidade", label: "Comunidade", icon: ShieldCheck },
  { href: "/promocoes", label: "Vantagens", icon: Gift },
  { href: "/calculadora", label: "Calculadora", icon: Calculator },
  { href: "/conta", label: "Minha conta", icon: UserCircle },
  { href: "/suporte", label: "Suporte", icon: LifeBuoy },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.isAdmin) setIsAdmin(true);
      })
      .catch(() => {});
  }, []);

  const linkClass = (active: boolean) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
      active
        ? "bg-[#F5C542]/15 text-[#F5C542] border border-[#F5C542]/30"
        : "text-[#929BAA] hover:text-white hover:bg-[#1B2430]/60"
    }`;

  return (
    <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-[#111722] border-r border-white/10 p-4 space-y-6 overflow-y-auto">
      <div className="space-y-1">
        <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#929BAA]/70 mb-2">
          Navegação
        </p>
        {MAIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className={linkClass(active)}>
              <Icon className={`w-4 h-4 ${item.isLive ? "text-[#EF4444]" : ""}`} />
              <span>{item.label}</span>
              {item.isLive && (
                <span className="ml-auto w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
              )}
            </Link>
          );
        })}
      </div>

      <div className="space-y-1">
        <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#929BAA]/70 mb-2">
          Modalidades
        </p>
        {SPORTS_NAV.map((sport) => {
          const active = pathname === sport.href;
          return (
            <Link key={sport.href} href={sport.href} className={linkClass(active)}>
              <SportIcon slug={sport.slug} className="w-4 h-4" />
              <span>{sport.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="space-y-1">
        <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#929BAA]/70 mb-2">
          Sua Área
        </p>
        {USER_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className={linkClass(active)}>
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        {isAdmin && (
          <Link href="/admin" className={linkClass(pathname === "/admin")}>
            <ShieldCheck className="w-4 h-4 text-[#F5C542]" />
            <span>Painel Admin</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
