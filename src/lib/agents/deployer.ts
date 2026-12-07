import { createClient } from "@supabase/supabase-js";
import { makeReport } from "@/lib/report";

export async function deployDemo(taskId: string, input: { leadId: string; previewUrl: string }) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  // Demo stays on studio hosting; just record.
  await sb.from("leads").update({ state: "demo_ready" }).eq("id", input.leadId);
  return makeReport({ taskId, agent: "deployer", whatItDid: "recorded demo preview", result: { previewUrl: input.previewUrl }, attempts: 1, links: [input.previewUrl], start });
}

export async function deployFinal(taskId: string, input: { leadId: string; domain: string }) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  // Only after payment confirmed by owner.
  const { data: lead } = await sb.from("leads").select("state").eq("id", input.leadId).single();
  if (lead?.state !== "paid") throw new Error("payment not confirmed");
  await sb.from("leads").update({ state: "deploying_final" }).eq("id", input.leadId);
  // deployment to customer domain handled externally; record handover
  await sb.from("leads").update({ state: "delivered" }).eq("id", input.leadId);
  return makeReport({ taskId, agent: "deployer", whatItDid: "final deploy + handover", result: { domain: input.domain }, attempts: 1, links: [], start });
}
