Ya bos! Jita ready bos: export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).json({ ok: true });
  }

  try {
    let body = req.body || {};

    if (typeof body === "string") {
      body = JSON.parse(body);
    }

    // Baca data mesej Fonnte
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

    const sender = body.sender || body.pengirim || "";
    const message = String(
      body.message || body.pesan || body.text || ""
    ).trim();

    if (!sender || !message || body.isgroup === true) {
      return res.status(200).json({ ok: true });
    }

    // Pengguna mesti menaip BOS di depan
    if (!/^bos\b/i.test(message)) {
      await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: process.env.FONNTE_TOKEN || process.env.FONNTE,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          target: sender,
          message: "Sila taip BOS di depan soalan. Contoh: bos apa itu AI?"
        })
      });

      return res.status(200).json({ ok: true });
    }

    const question = message.replace(/^bos\b[\s,:-]*/i, "").trim();

    if (!question) {
      return res.status(200).json({ ok: true });
    }

    const ai = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY || process.env.GROQ}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content:
                "Kau ialah Mario, pembantu AI WhatsApp yang mesra. Cakap Melayu Sabah santai. Jawab pelbagai jenis soalan dengan jelas, berguna dan ringkas. Jangan hadkan jawapan kepada JITA PLANTATION sahaja."
            },
            {
              role: "user",
              content: question
            }
          ],
          temperature: 0.7,
          max_tokens: 700
        })
      }
    );

    const data = await ai.json();

    if (!ai.ok) {
      console.error("GROQ ERROR:", data);
      throw new Error("AI gagal menjawab");
    }

    const answer =
      data.choices?.[0]?.message?.content ||
      "Maaf bos, cuba tanya sekali lagi.";

    const sent = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: process.env.FONNTE_TOKEN || process.env.FONNTE,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        target: sender,
        message: answer
      })
    });

    const sendResult = await sent.json();
    console.log("FONNTE RESULT:", sendResult);

    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error("WEBHOOK ERROR:", error);
    return res.status(500).json({ ok: false });
  }
} bos.

> _Sent via fonnte.com_
