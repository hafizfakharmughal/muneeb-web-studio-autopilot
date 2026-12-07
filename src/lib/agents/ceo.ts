import { getLlm } from "@/lib/llm/provider";
import { getWhatsApp } from "@/lib/whatsapp/adapter";
import { makeReport } from "@/lib/report";

export async function ceoSummarize(taskId: string, reports: string[]) {
  const start = Date.now();
  const llm = getLlm();
  const text = await llm.complete(
    "Summarize these agent reports for the owner in simple Roman Urdu, short:\n" + reports.join("\n")
  );
  const owner = process.env.OWNER_WHATSAPP_NUMBER;
  if (owner) await getWhatsApp().sendText(owner, text);
  return makeReport({ taskId, agent: "ceo", whatItDid: "summarized reports to owner", result: { text }, attempts: 1, links: [], start });
}
