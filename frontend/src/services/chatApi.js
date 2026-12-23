import { postChat } from "./api";

/* Mengirim pesan ke asisten lewat back-end Express (POST /chat).
   Front-end tidak pernah memanggil layanan AI langsung. */
export async function sendChatMessage({ pesan, sessionId, history = [] }) {
  const data = await postChat({ pesan, sessionId, channel: "web", history });
  if (!data || !data.jawaban) throw new Error("Respons chatbot tidak valid.");
  return data;
}

/* Ubah daftar pesan UI menjadi riwayat untuk konteks asisten (maks 8 giliran, 500 karakter per pesan). */
export function toHistory(messages) {
  return messages
    .filter((m) => m && m.text && (m.from === "me" || m.from === "bot"))
    .slice(-8)
    .map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: String(m.text).slice(0, 500) }));
}
