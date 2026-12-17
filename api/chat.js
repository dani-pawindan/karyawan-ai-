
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
    manager: "AI Manager yang mengatur seluruh karyawan DANI AI COMPANY.",
    copywriter: "AI Copywriter yang ahli menulis konten dan promosi.",
    designer: "AI Designer yang ahli konsep desain dan visual.",
    developer: "AI Developer yang ahli membuat aplikasi dan kode.",
    marketing: "AI Marketing yang ahli strategi pemasaran.",
    finance: "AI Finance yang ahli laporan dan analisis keuangan.",
    support: "AI Customer Service yang melayani pelanggan."
  };

  const prompt = `
Kamu adalah karyawan DANI AI COMPANY.

Jabatan:
${roles[employee] || roles.manager}

Tugas dari CEO:
${message}

Jawab dalam Bahasa Indonesia.
Berikan hasil kerja yang jelas dan terstruktur.
`;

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
          model: "gemini-4-hydrogen",
          input: prompt,
          store: false
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API gagal"
      });
    }

    const answer = (data.steps || [])
      .filter(step => step.type === "model_output")
      .flatMap(step => step.content || [])
      .filter(part => part.type === "text")
      .map(part => part.text)
      .join("\n");

    return res.status(200).json({
      ok: true,
      employee,
      answer
    });

  } catch (error) {
    return res.status(500).json({
      error: "Gagal menghubungkan ke Gemini"
    });
  }
}
