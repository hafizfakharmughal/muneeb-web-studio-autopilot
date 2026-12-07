import { createClient } from "@supabase/supabase-js";
import { getWhatsApp } from "@/lib/whatsapp/adapter";
import { makeReport } from "@/lib/report";

const DAILY_CAP = Number(process.env.DAILY_NEW_CONTACT_CAP ?? 15);

function inWindowPKT(): boolean {
  const now = new Date();
  const pkt = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const h = pkt.getUTCHours();
  return h >= 10 && h < 19;
}

function isOptOut(text: string): boolean {
  const t = text.toLowerCase();
  return ["stop", "nahi", "band karo", "unsubscribe", "no more"].some((w) => t.includes(w));
}

export async function outreachSend(taskId: string, input: { leadId: string; messageText: string; demoUrl?: string }) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  const dryRun = process.env.DRY_RUN !== "false";

  const { data: lead } = await sb.from("leads").select("*").eq("id", input.leadId).single();
  if (!lead) throw new Error("lead not found");
  if (lead.do_not_contact) throw new Error("do_not_contact");
  if (!lead.phone) throw new Error("no phone");

  // approval check
  const { data: approval } = await sb.from("approvals").select("*").eq("lead_id", lead.id).eq("kind", "contact").eq("status", "approved").maybeSingle();
  if (!approval) throw new Error("owner approval missing");

  // daily cap
  const today = new Date().toISOString().slice(0, 10);
  const { count } = await sb.from("messages").select("*", { count: "exact", head: true }).gte("created_at", today + "T00:00:00").eq("direction", "out");
  if ((count ?? 0) >= DAILY_CAP) throw new Error("daily cap reached");

  if (!inWindowPKT()) throw new Error("outside 10-19 PKT window");

  const body = input.demoUrl ? `${input.messageText}\nDemo: ${input.demoUrl}` : input.messageText;
  const optOutLine = "\n\nReply STOP to opt out.";
  const full = body + optOutLine;

  let status = "queued";
  let msgId = "";
  if (dryRun) {
    status = "dry_run";
  } else {
    const wa = getWhatsApp();
    const r = await wa.sendText(lead.phone, full);
    msgId = r.id;
    status = "sent";
  }

  await sb.from("messages").insert({ lead_id: lead.id, direction: "out", channel: "whatsapp", body: full, dry_run: dryRun, status });
  await sb.from("leads").update({ state: "demo_sent" }).eq("id", lead.id);

  return makeReport({ taskId, agent: "outreach", whatItDid: dryRun ? "dry-run message queued" : "sent WhatsApp", result: { status, msgId, dryRun }, attempts: 1, links: [], start });
}

export async function handleReply(leadId: string, text: string) {
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  if (isOptOut(text)) {
    await sb.from("leads").update({ do_not_contact: true, state: "do_not_contact" }).eq("id", leadId);
    return "opted_out";
  }
  const lower = text.toLowerCase();
  if (lower.includes("yes") || lower.includes("haan")) {
    await sb.from("leads").update({ state: "customer_yes" }).eq("id", leadId);
    return "customer_yes";
  }
  if (lower.includes("no") || lower.includes("nahi")) {
    await sb.from("leads").update({ state: "not_interested" }).eq("id", leadId);
    return "not_interested";
  }
  return "unclear_forward_to_owner";
}
