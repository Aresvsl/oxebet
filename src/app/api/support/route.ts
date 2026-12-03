import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedActor, hasRequiredRole } from "@/lib/security/rbac";
import { sanitizeText } from "@/lib/security/sanitize";

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  reply?: string;
  status: "open" | "answered";
  createdAt: string;
}

const ticketsStore: SupportTicket[] = [];

const createSchema = z.object({
  subject: z.string().min(3).max(120),
  message: z.string().min(5).max(800),
});

const replySchema = z.object({
  ticketId: z.string().min(1),
  reply: z.string().min(2).max(800),
});

export async function GET() {
  const actor = await getVerifiedActor();
  if (!actor) {
    return NextResponse.json({ tickets: [] });
  }

  const isStaff = hasRequiredRole(actor.roles, ["superadmin", "admin", "operator", "support"]);
  const list = isStaff
    ? ticketsStore
    : ticketsStore.filter((t) => t.userId === actor.userId);

  return NextResponse.json({ tickets: list });
}

export async function POST(req: NextRequest) {
  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? "guest";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Assunto ou mensagem inválidos." }, { status: 400 });
  }

  const ticket: SupportTicket = {
    id: `sup-${Date.now()}`,
    userId,
    userEmail: actor?.email ?? "Visitante",
    subject: sanitizeText(parsed.data.subject),
    message: sanitizeText(parsed.data.message),
    status: "open",
    createdAt: new Date().toISOString(),
  };
  ticketsStore.unshift(ticket);
  return NextResponse.json({ ticket }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const actor = await getVerifiedActor();
  if (!actor || !hasRequiredRole(actor.roles, ["superadmin", "admin", "operator", "support"])) {
    return NextResponse.json({ error: "Apenas equipe de suporte pode responder." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Resposta inválida." }, { status: 400 });
  }

  const found = ticketsStore.find((t) => t.id === parsed.data.ticketId);
  if (!found) {
    return NextResponse.json({ error: "Chamado não encontrado." }, { status: 404 });
  }

  found.reply = sanitizeText(parsed.data.reply);
  found.status = "answered";
  return NextResponse.json({ ticket: found });
}
