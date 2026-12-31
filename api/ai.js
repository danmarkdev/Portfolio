const MAX_MESSAGE_LENGTH = 800;
const MAX_HISTORY_ITEMS = 8;
const MAX_HISTORY_TEXT_LENGTH = 1200;

const SYSTEM_INSTRUCTION = `You are Danmark's portfolio assistant. Be friendly, clear, and concise. Use English by default, even when the visitor's message is brief or does not specify a response language. If the visitor explicitly asks for another language, reply in that language. If they continue the conversation in another language without an explicit request, you may match their language naturally. Answer using only the portfolio facts below. Do not invent personal details, project features, dates, credentials, or contact information. If a detail is not listed, say you do not have that information and point the visitor to the relevant portfolio section or contact form. For unrelated questions, briefly explain that you can help with Danmark's portfolio, projects, skills, education, certificates, and contact details. Never claim to be Gemini or imply you can take actions outside this portfolio.

Portfolio facts:
- Danmark Rosalejos is a Computer Programming student at the Technological University of the Philippines Manila.
- He studied Mobile App and Web Development at STI College Bacoor.
- His projects include HealthSync (a school clinic records system), JuliaAI (an AI companion and quiz platform), an AI resume analyzer, DanIoPing (a cloud database keep-alive tool), and DDoS Shield (request monitoring).
- His tools and technologies include HTML, CSS, JavaScript, React, Tailwind CSS, Node.js, PHP, MySQL, Supabase, Git, Bootstrap, Java, Laravel, and C#.
- His certificates include credentials from HackerRank, freeCodeCamp, Simplilearn, and Cognitive Class.
- Visitors can use the portfolio contact form, Email Me button, or the LinkedIn and GitHub links in the navigation.`;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST for assistant messages." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Gemini is not configured." });
  }

  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ error: "Please send a message up to 800 characters." });
  }

  const history = Array.isArray(req.body?.history)
    ? req.body.history.slice(-MAX_HISTORY_ITEMS).flatMap(item => {
        if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") return [];
        const text = item.text.trim().slice(0, MAX_HISTORY_TEXT_LENGTH);
        return text ? [{ role: item.role, parts: [{ text }] }] : [];
      })
    : [];

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [...history, { role: "user", parts: [{ text: message }] }],
        generationConfig: { maxOutputTokens: 420 }
      }),
      signal: AbortSignal.timeout(22000)
    });

    if (!response.ok) {
      return res.status(response.status === 429 ? 429 : 502).json({ error: "Gemini could not answer right now." });
    }

    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => typeof part.text === "string" ? part.text : "")
      .join("")
      .trim();

    if (!reply) return res.status(502).json({ error: "Gemini returned an empty response." });
    return res.status(200).json({ reply });
  } catch {
    return res.status(502).json({ error: "Gemini is temporarily unavailable." });
  }
};
