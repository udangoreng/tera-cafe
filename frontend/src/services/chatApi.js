
const API_BASE_URL =
  process.env.REACT_APP_API_URL ||
  "https://tera-cafe.vercel.app/api/v1";

export async function sendChatMessage({
  pesan,
  sessionId,
  history = [],
}) {
  const response = await fetch(
    `${API_BASE_URL.replace(/\/$/, "")}/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pesan,
        sessionId,
        channel: "web",
        history,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || "Gagal menghubungi chatbot."
    );
  }

  const data = result.data || result;

  if (!data.jawaban) {
    throw new Error("Respons chatbot tidak valid.");
  }

  return data;
}
