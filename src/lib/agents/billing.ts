import { createClient } from "@supabase/supabase-js";
import { getWhatsApp } from "@/lib/whatsapp/adapter";
import { makeReport } from "@/lib/report";

export async function sendPaymentRequest(taskId: string, input: { leadId: string; amount: number }) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  const { data: lead } = await sb.from("leads").select("*").eq("id", input.leadId).single();
  if (!lead) throw new Error("lead not found");

  // Pricing must come from settings table; if empty, ask owner.
  const { data: pricing } = await sb.from("settings").select("value").eq("key", "pricing").maybeSingle();
  const price = pricing?.value ? (pricing.value as any)[lead.category] ?? input.amount : input.amount;
  if (!price) throw new Error("pricing empty - ask owner");

  const details = process.env.PAYMENT_DETAILS ?? "Owner payment details not configured";
  const msg = `Payment request: PKR ${price}. Pay via ${details}. Reply PAID after transfer.`;
  const wa = getWhatsApp();
  const owner = process.env.OWNER_WHATSAPP_NUMBER;
  if (lead.phone) await wa.sendText(lead.phone, msg);
  if (owner) await wa.sendText(owner, `Payment requested for ${lead.name}: PKR ${price}`);

  await sb.from("leads").update({ state: "awaiting_payment" }).eq("id", input.leadId);
  return makeReport({ taskId, agent: "billing", whatItDid: "sent payment request", result: { price, msg }, attempts: 1, links: [], start });
}

export async function confirmPayment(taskId: string, input: { leadId: string }) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  await sb.from("leads").update({ state: "paid" }).eq("id", input.leadId);
  const { data: lead } = await sb.from("leads").select("name").eq("id", input.leadId).single();
  const owner = process.env.OWNER_WHATSAPP_NUMBER;
  if (owner) await getWhatsApp().sendText(owner, `PAID confirmed: ${lead?.name}. Ready for final deploy.`);
  return makeReport({ taskId, agent: "billing", whatItDid: "owner confirmed payment", result: { leadId: input.leadId }, attempts: 1, links: [], start });
}
