export interface WhatsAppAdapter {
  sendText(to: string, body: string): Promise<{ id: string }>;
  sendTemplate(to: string, name: string, params: string[]): Promise<{ id: string }>;
}
export function getWhatsApp(): WhatsAppAdapter {
  // Cloud API default; swap later.
  return {
    async sendText(to, body) {
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      const token = process.env.WHATSAPP_ACCESS_TOKEN;
      if (!phoneId || !token) throw new Error("WhatsApp env missing");
      const res = await fetch(`https://graph.facebook.com/v19.0/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
      });
      const j = await res.json();
      return { id: j?.messages?.[0]?.id ?? "" };
    },
    async sendTemplate(to, name, params) {
      return this.sendText(to, `[template:${name}] ${params.join(" ")}`);
    },
  };
}
