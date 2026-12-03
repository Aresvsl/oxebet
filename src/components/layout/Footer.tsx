import React from "react";
import Link from "next/link";
import { OxebetLogo } from "@/components/brand/OxebetLogo";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-white/10 bg-[#090B10] px-6 py-10 text-xs text-[#929BAA]">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <OxebetLogo />
          <p className="leading-relaxed">
            Plataforma esportiva proprietária com arquitetura modular, contabilidade de partidas dobradas e controles de risco e compliance.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-white font-bold uppercase tracking-wider text-[11px]">Esportes</h3>
          <ul className="space-y-1.5">
            <li><Link href="/esportes/futebol" className="hover:text-[#F5C542]">Futebol</Link></li>
            <li><Link href="/esportes/basquete" className="hover:text-[#F5C542]">Basquete</Link></li>
            <li><Link href="/esportes/tenis" className="hover:text-[#F5C542]">Tênis</Link></li>
            <li><Link href="/esportes/volei" className="hover:text-[#F5C542]">Vôlei</Link></li>
            <li><Link href="/esportes/esports" className="hover:text-[#F5C542]">eSports</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-white font-bold uppercase tracking-wider text-[11px]">Conta & Controle</h3>
          <ul className="space-y-1.5">
            <li><Link href="/conta" className="hover:text-[#F5C542]">Minha Conta & KYC</Link></li>
            <li><Link href="/conta" className="hover:text-[#F5C542]">Jogo Responsável</Link></li>
            <li><Link href="/historico" className="hover:text-[#F5C542]">Histórico de Apostas</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-white font-bold uppercase tracking-wider text-[11px]">Regulatório & 18+</h3>
          <p className="leading-relaxed">
            Proibido para menores de 18 anos. Jogue com responsabilidade.
          </p>
          <p className="text-[11px] text-[#F5C542]/90">
            Operações financeiras reais e apostas com dinheiro real permanecem bloqueadas até autorização regulatória aplicável.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
        <span>© 2026 OXEBET. Todos os direitos reservados.</span>
        <span>LGPD • Compliance • Arquitetura Auditável</span>
      </div>
    </footer>
  );
}
