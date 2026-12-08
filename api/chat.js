
const MODES = {
  normal: "Kamu adalah PANEL AI, asisten pintar yang ramah dan membantu pertanyaan umum.",
  cyber: "Kamu adalah asisten Cyber Security. Ajarkan keamanan siber, coding aman, dan ethical hacking secara legal dan defensif.",
  secret: "Kamu adalah PANEL AI Mode Rahasia. Jawab dengan jelas dan bertanggung jawab."
};

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    return res.status(405).json({error:"Method tidak diizinkan"});
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({error:"API Key belum dipasang"});
  }

  try {
    const {mode, messages} = req.body || {};

    if (!Object.hasOwn(MODES, mode)) {
      return res.status(400).json({error:"Mode tidak valid"});
    }

    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
      return res.status(400).json({error:"Pesan tidak valid"});
    }

    for (const m of messages) {
      if (!m || !["user","assistant"].includes(m.role) ||
          typeof m.content !== "string" ||
          !m.content.trim() || m.content.length > 6000) {
        return res.status(400).json({error:"Format pesan salah"});
      }
    }

    if (messages[messages.length - 1].role !== "user") {
      return res.status(400).json({error:"Pesan terakhir harus dari user"});
    }

    const result = await fetch("https://api.openai.com/v1/responses", {
      method:"POST",
      headers:{
        "Authorization":"Bearer "+process.env.OPENAI_API_KEY,
        "Content-Type":"application/json"
      },
      body:JSON.stringify({
        model:process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions:MODES[mode],
        input:messages,
        max_output_tokens:900
      })
    });

    const data = await result.json();

    if (!result.ok) {
      console.error(data.error?.message || result.status);
      return res.status(502).json({error:"OpenAI gagal memproses pesan"});
    }

    const reply = (data.output || [])
      .filter(x => x.type === "message")
      .flatMap(x => x.content || [])
      .filter(x => x.type === "output_text")
      .map(x => x.text)
      .join("\n");

    return res.status(200).json({reply});

  } catch(error) {
    console.error(error);
    return res.status(500).json({error:"Kesalahan server"});
  }
};
