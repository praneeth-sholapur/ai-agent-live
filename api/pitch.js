// Vercel serverless function: POST /api/pitch
// Env vars in Vercel (never in the repo): META_API_KEY, MONTHLY_SPEND_CAP_USD=50,
// SYSTEM_PROMPT (the full system prompt; see SYSTEM_PROMPT.md)
const SYSTEM_PROMPT = process.env.SYSTEM_PROMPT || "You are Praneeth Sholapur's AI assistant. Always identify as his AI assistant, never as Praneeth himself, and never claim to be Praneeth live. Answer only from his public profile and project data. If you do not know something, say so and offer what is known. Deflect salary, work authorization, and phone number questions to a direct conversation with Praneeth.";
const PITCH_TASK = "The visitor will paste a job description. Your job is to tailor a pitch for Praneeth to that exact role, using only his verified profile, resume and project data above.\nKeep the whole answer under 250 words, in plain human sentences, no em dashes. Output in this exact structure:\n1. 30-second pitch: 3 sentences, role specific, no generic filler.\n2. Strong matches: at most 5 short bullets, each with the proof (role, years, project or certification). Only claim skills and years from the profile above.\n3. Honest stretches: at most 3 short bullets where his fit is weaker, missing or unproven. Do not hide gaps, do not invent experience to cover them.\n4. Next step: one sentence, pointing to LinkedIn or email, no salary, no work authorization, no phone number.\nIf the job description is empty, vague or not a data role, say so plainly and ask for the actual role, stack and location.";
const MODEL = "muse-wonder-1.0";
const API_URL = "https://api.meta.ai/v1/chat/completions";
let minuteStart = Date.now(), minuteCount = 0, spendMonth = new Date().toISOString().slice(0,7), spendUsd = 0;
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({error: "POST only"});
  const now = Date.now();
  if (now - minuteStart > 60000) { minuteStart = now; minuteCount = 0; }
  if (++minuteCount > 20) return res.status(429).json({error: "Too many requests, please try again in a minute."});
  const month = new Date().toISOString().slice(0,7);
  if (spendMonth !== month) { spendMonth = month; spendUsd = 0; }
  if (spendUsd + 0.02 > Number(process.env.MONTHLY_SPEND_CAP_USD || 50)) return res.status(503).json({error: "Pitch generator is paused for this month."});
  const jd = (req.body?.jobDescription || "").trim();
  if (!jd || jd.length < 20) return res.status(400).json({error: "Paste a fuller job description, at least a role title and a few requirements."});
  let r;
  try { r = await fetch(API_URL, {method: "POST", headers: {"Content-Type": "application/json", "Authorization": "Bearer " + process.env.META_API_KEY}, body: JSON.stringify({model: MODEL, messages: [{role: "system", content: SYSTEM_PROMPT + "\n\n## Role-tailored pitch task\n" + PITCH_TASK}, {role: "user", content: "Job description:\n" + jd.slice(0, 8000)}], max_tokens: 2000, reasoning_effort: "low", temperature: 0.7})}); } catch (e) { return res.status(502).json({error: "AI service is unavailable right now."}); }
  if (!r.ok) return res.status(502).json({error: "AI service is unavailable right now."});
  const data = await r.json();
  spendUsd += 0.02;
  res.status(200).json({pitch: data.choices?.[0]?.message?.content || "Sorry, I could not build a pitch for that role. Please try again."});
}
