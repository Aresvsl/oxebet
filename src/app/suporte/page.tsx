"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LifeBuoy, Send, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface SupportTicketItem {
  id: string;
  subject: string;
  message: string;
  reply?: string;
  status: "open" | "answered";
  createdAt: string;
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/support", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      if (res.ok) {
        setSubject("");
        setMessage("");
        await load();
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
          <LifeBuoy className="w-5 h-5 text-[#F5C542]" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">Central de Suporte OXEBET</h1>
          <p className="text-xs text-[#929BAA]">
            Abra um chamado para nossa equipe de atendimento e acompanhe a resposta.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="oxe-card rounded-2xl p-5 space-y-3">
        <div className="text-xs">
          <label className="block text-[#929BAA] mb-1">Assunto</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ex: Dúvida sobre bilhete, KYC ou conta"
            className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2 text-white"
          />
        </div>
        <div className="text-xs">
          <label className="block text-[#929BAA] mb-1">Mensagem</label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Descreva sua solicitação..."
            className="w-full bg-[#111722] border border-white/15 rounded-xl px-3.5 py-2 text-white"
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-extrabold cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          {sending ? "Enviando..." : "Abrir Chamado"}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#20C997]" />
          Meus Chamados
        </h2>
        {tickets.length === 0 ? (
          <div className="oxe-card rounded-2xl p-6 text-xs text-[#929BAA]">
            Nenhum chamado aberto ainda.
          </div>
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="oxe-card rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{t.subject}</span>
                <Badge variant={t.status === "answered" ? "success" : "warning"}>
                  {t.status === "answered" ? "Respondido" : "Aberto"}
                </Badge>
              </div>
              <p className="text-[#929BAA]">{t.message}</p>
              {t.reply && (
                <div className="rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 p-3 text-[#20C997]">
                  <strong>Resposta OXEBET:</strong> {t.reply}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
