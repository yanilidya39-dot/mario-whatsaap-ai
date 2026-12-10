export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).json({ ok: true });
  }

  try {
    let body = req.body || {};

    if (typeof body === "string") {
      body = JSON.parse(body);
    }

    for (let i = 0; i < 3; i++) {
      if (
        typeof body.message === "string" &&
        body.message.trim().startsWith("{")
      ) {
        try {
          body = JSON.parse(body.message);
        } catch {
          break;
        }
      } else {
        break;
      }
    }

    const sender = String(
      body.sender || body.pengirim || ""
    ).trim();

    const message = String(
      body.message || body.pesan || body.text || ""
    ).trim();

    const isGroup =
      body.isgroup === true ||
      String(body.isgroup).toLowerCase() === "true";

    console.log("INCOMING:", {
      sender,
      message,
      isGroup
    });

    if (!sender || !message || isGroup) {
      return res.status(200).json({ ok: true });
    }

    const groqKey = process.env.GROQ_API_KEY || process.env.GROQ;
    const fonnteToken =
      process.env.FONNTE_TOKEN || process.env.FONNTE;

    if (!groqKey || !fonnteToken) {
      console.error("API KEY MISSING");
      return res.status(500).json({
        ok: false,
        error: "API key missing"
      });
    }

    const ai = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content:
                "Kau ialah Mario, pembantu AI WhatsApp yang mesra. Cakap Melayu Sabah santai. Jawab semua jenis soalan dengan jelas, berguna dan ringkas. Jangan wajibkan pengguna menaip BOS. Jangan hadkan jawapan kepada JITA PLANTATION sahaja."
            },
            {
              role: "user",
              content: message
            }
          ],
          temperature: 0.7,
          max_tokens: 700
        })
      }
    );

    const data = await ai.json();

    console.log("GROQ STATUS:", ai.status);

    if (!ai.ok) {
      console.error("GROQ ERROR:", data);
      throw new Error("Groq gagal menjawab");
    }

    const answer =
      data.choices?.[0]?.message?.content ||
      "Maaf, Mario belum dapat menjawab. Cuba sekali lagi.";

    const sent = await fetch(
      "https://api.fonnte.com/send",
      {
        method: "POST",
        headers: {
          Authorization: fonnteToken,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          target: sender,
          message: answer
        })
      }
    );

    const sendResult = await sent.text();

    console.log("FONNTE STATUS:", sent.status);
    console.log("FONNTE RESULT:", sendResult);

    if (!sent.ok) {
      throw new Error("Fonnte gagal menghantar mesej");
    }

    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error("WEBHOOK ERROR:", error);

    return res.status(500).json({
      ok: false,
      error: error.message
    });
  }
}
