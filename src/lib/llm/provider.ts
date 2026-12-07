// Pluggable LLM provider. Gemini default; swap by env.
export interface LlmProvider {
  complete(prompt: string): Promise<string>;
}
export function getLlm(): LlmProvider {
  return {
    async complete(prompt) {
      const key = process.env.GEMINI_API_KEY;
      if (!key) throw new Error("GEMINI_API_KEY missing");
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + key,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) }
      );
      const j = await res.json();
      return j?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    },
  };
}
