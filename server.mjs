import express from "express";
import axios from "axios";
import fs from "fs";
import FormData from "form-data";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());

const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const TOKEN = process.env.TOKEN;
const LOG_FILE = "log.txt";

function logMessage(msg) {
  const line = `[${new Date().toLocaleString()}] ${msg}\n`;
  fs.appendFileSync(LOG_FILE, line);
  console.log(line.trim());
}

// ✅ Rota de status
app.get("/", (req, res) => {
  res.send("✅ Servidor Meta ativo!");
});

// ✅ Webhook para receber mensagens
app.post("/webhook", async (req, res) => {
  const entry = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (entry) {
    const from = entry.from;
    const msg = entry.text?.body || "[MENSAGEM DE ÁUDIO/IMAGEM]";
    logMessage(`📩 ${from}: ${msg}`);
  }
  res.sendStatus(200);
});

// ✅ Rota para enviar áudio
app.post("/send-audio", async (req, res) => {
  const { to } = req.body;
  const audioPath = "Audio_dosEnvios.mp3";

  const formData = new FormData();
  formData.append("file", fs.createReadStream(audioPath));
  formData.append("type", "audio/mpeg");
  formData.append("messaging_product", "whatsapp");

  try {
    const upload = await axios.post(
      `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/media`,
      formData,
      { headers: { Authorization: `Bearer ${TOKEN}`, ...formData.getHeaders() } }
    );
    const mediaId = upload.data.id;

    await axios.post(
      `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to,
        type: "audio",
        audio: { id: mediaId },
      },
      { headers: { Authorization: `Bearer ${TOKEN}` } }
    );

    logMessage(`📤 Enviado para ${to}`);
    res.json({ success: true });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor online na porta ${PORT}`));
