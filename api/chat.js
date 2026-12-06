// Vercel serverless function: POST /api/chat
// Env vars in Vercel (never in the repo): META_API_KEY, MONTHLY_SPEND_CAP_USD=50,
// SYSTEM_PROMPT (the full system prompt; see SYSTEM_PROMPT.md)
// Cost guard: $0.02 per reply as a safe overestimate. Rate limit: 20/min per instance.
// For production traffic, move rate limit and spend tracking to a shared store.
const SYSTEM_PROMPT = process.env.SYSTEM_PROMPT || "You are Praneeth Sholapur's AI assistant. Always identify as his AI assistant, never as Praneeth himself, and never claim to be Praneeth live. Answer only from his public profile and project data. If you do not know something, say so and offer what is known. Deflect salary, work authorization, and phone number questions to a direct conversation with Praneeth.";
const MODEL = "muse-wonder-1.0";
const API_URL = "https://api.meta.ai/v1/chat/completions";
let minuteStart = Date.now(), minuteCount = 0, spendMonth = new Date().toISOString().slice(0,7), spendUsd = 0;
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({error: "POST only"});
  const now = Date.now();
  if (now - minuteStart > 60000) { minuteStart = now; minuteCount = 0; }
  if (++minuteCount > 20) return res.status(429).json({error: "Too many messages, please try again in a minute."});
  const month = new Date().toISOString().slice(0,7);
  if (spendMonth !== month) { spendMonth = month; spendUsd = 0; }
  if (spendUsd + 0.02 > Number(process.env.MONTHLY_SPEND_CAP_USD || 50)) return res.status(503).json({error: "Chat is paused for this month."});
  const messages = (req.body?.messages || []).slice(-8);
  if (!messages.some(m => m.role === "user")) return res.status(400).json({error: "No user message"});
  const r = await fetch(API_URL, {method: "POST", headers: {"Content-Type": "application/json", "Authorization": "Bearer " + process.env.META_API_KEY}, body: JSON.stringify({model: MODEL, messages: [{role: "system", content: SYSTEM_PROMPT}, ...messages], max_tokens: 4000, temperature: 0.7})});
  if (!r.ok) return res.status(502).json({error: "AI service is unavailable right now."});
  const data = await r.json();
  spendUsd += 0.02;
  res.status(200).json({reply: data.choices?.[0]?.message?.content || "Sorry, I could not answer that. Please try again."});
}
