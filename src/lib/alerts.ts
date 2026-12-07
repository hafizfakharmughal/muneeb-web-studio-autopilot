import { getWhatsApp } from "@/lib/whatsapp/adapter";
export async function alertOwner(msg: string) {
  const owner = process.env.OWNER_WHATSAPP_NUMBER;
  if (!owner) return;
  try { await getWhatsApp().sendText(owner, msg); } catch { /* best effort */ }
}
