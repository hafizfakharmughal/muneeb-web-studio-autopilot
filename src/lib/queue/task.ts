import { createClient } from "@supabase/supabase-js";
export type TaskStatus = "queued" | "running" | "done" | "failed" | "stuck";
export async function enqueue(agent: string, input: unknown, leadId?: string) {
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  const { data, error } = await sb.from("tasks").insert({ agent, input, lead_id: leadId ?? null }).select().single();
  if (error) throw error;
  return data;
}
export async function nextTask() {
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  const { data } = await sb.from("tasks").select("*").eq("status", "queued").order("created_at").limit(1).single();
  return data;
}
