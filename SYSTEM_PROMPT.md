# System prompt

The full system prompt for this site's backend is not stored in this repository.

Set it as the `SYSTEM_PROMPT` environment variable in Vercel (Project Settings -> Environment Variables). The backend reads it at runtime; if it is not set, the API uses a short generic fallback that identifies as Praneeth's AI assistant and answers only from his public profile.

Do not commit the full prompt, API keys, or personal details to this repo.
