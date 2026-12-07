// AgentMail adapter — optional, env-gated. Used only for email outreach.
export interface AgentMailAdapter {
  send(to: string, subject: string, body: string): Promise<{ id: string }>;
}
export function getAgentMail(): AgentMailAdapter | null {
  const key = process.env.AGENTMAIL_API_KEY;
  if (!key) return null;
  return {
    async send(to, subject, body) {
      const res = await fetch("https://api.agentmail.to/v0/messages", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, body }),
      });
      const j = await res.json();
      return { id: j?.id ?? "" };
    },
  };
}
