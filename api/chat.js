
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "GEMINI_API_KEY belum dipasang di Vercel"
    });
  }

  const { message, employee = "manager" } = req.body || {};

  if (!message || typeof message !== "string") {
    return res.status(400).json({
      error: "Instruksi belum diisi"
    });
  }

  const roles = {
    manager: "AI Manager DANI AI COMPANY",
    copywriter: "AI Copywriter",
    designer: "AI Designer",
    developer: "AI Developer",
    marketing: "AI Marketing",
    finance: "AI Finance",
    support: "AI Customer Service"
  };

  const prompt = `
Kamu adalah ${roles[employee] || roles.manager}.
Kamu bekerja di DANI AI COMPANY.
Tugas CEO:
${message}

Jawab dalam Bahasa Indonesia.
Berikan hasil yang jelas dan terstruktur.
`;

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    45000
  );

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "gemini-3.8-flash",
          input: prompt,
          store: false
        }),
        signal: controller.signal
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API gagal"
      });
    }

    const answer = (data.steps || [])
      .filter(s => s.type === "model_output")
      .flatMap(s => s.content || [])
      .filter(p => p.type === "text")
      .map(p => p.text)
      .join("\n");

    if (!answer) {
      return res.status(502).json({
        error: "Gemini tidak memberikan jawaban teks."
      });
    }

    return res.status(200).json({
      ok: true,
      employee,
      answer
    });

  } catch (error) {
    return res.status(504).json({
      error: error.name === "AbortError"
        ? "Gemini terlalu lama merespons."
        : "Koneksi Gemini gagal: " + error.message
    });
  } finally {
    clearTimeout(timeout);
  }
}
