
import express from "express";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());

const {
  PORT = 3000,
  VERIFY_TOKEN,                 // ex.: megatvWebhook
  WHATSAPP_TOKEN,               // token (recomenda-se o permanente System User)
  PHONE_NUMBER_ID,              // ex.: 1045060211996295
  GRAPH_VERSION = "v23.0",

  // Delays entre as mensagens da sequência (em ms)
  DELAY_MSG2 = 3000,
  DELAY_MSG3 = 3000,

  // IDs de mídia (preencher após upload)
  MEDIA_PLANOS_ID,              // imagem dos planos
  MEDIA_HD_PLAYER_ID,           // imagem HD Player
  MEDIA_MAX_PLAYER_ID,          // imagem Max Player
  MEDIA_DOWNLOADER_ID,          // imagem Downloader
  MEDIA_MEGA_ID                 // imagem MEGA
} = process.env;

const WA_URL = `https://graph.facebook.com/${GRAPH_VERSION}/${PHONE_NUMBER_ID}/messages`;

/* ------------------ Textos (ajustados e profissionais) ------------------ */

// 1) Sequência para a frase exata
const MSG_PRINCIPAL =
`🚨✨ **TODA A PROGRAMAÇÃO LIBERADA PARA VOCÊ!** ✨🚨

📡 Assista **o que quiser**, **quando quiser** e **de onde estiver**, com um servidor completo, rápido e extremamente estável.

🎯 **Canais Exclusivos e de Alta Qualidade**
Première • Sportv • ESPN • Combate • TeleCine • HBO • Notícias • Infantil • Documentários • Variedades • Música
*(Conteúdo adulto opcional)*

🎬 **Filmes e Séries das Principais Plataformas**
Netflix • Prime Video • GloboPlay • Disney+ • Novelas • Animes • Doramas

📊 **Catálogo gigante e sempre atualizado**
- 📺 1328 Canais ao Vivo (HD / Full HD)
- 🎞️ 10.002 Filmes
- 📚 1767 Séries completas
- 👶 158 Séries Infantis
- 💘 199 Novelas
- 🎌 87 Doramas
- 🎥 184 Programas de TV
- 🌀 155 Animes

✨ **Total: 116.633 conteúdos disponíveis!**

🚀 **Vantagens Exclusivas**
✔ Servidor rápido e estável (sem travamentos)
✔ Atualizações automáticas
✔ Funciona em Smart TV, Celular, Tablet, TV Box e PC
✔ Qualidade HD / Full HD / 4K
✔ Conteúdo para toda a família`;

const MSG_APARELHO =
"📲 **Você pretende usar em qual aparelho?**
Smart TV, TV Box ou Celular?";

const MSG_TESTE =
"Perfeito! Assim que você me informar o dispositivo, eu te envio o aplicativo correto para download e já libero um **acesso de teste de 1 hora**.";

// 2) Legenda para a imagem de planos
const LEG_PLANOS =
"**Aqui estão nossos valores atualizados 👇**
Planos Mensal, Trimestral, Semestral e Anual — todos com qualidade HD/FHD/4K e conteúdo completo.";

// 3) Texto para Smart TV
const MSG_SMART =
"📺 **Smart TV identificada!**
Para continuar, por favor instale um destes aplicativos (se já tiver, me avise):

➡ **HD Player**
➡ **Max Player**";

// 4) Texto para TV Box
const MSG_TVBOX =
"📦 **TV Box identificada!**
Verifique se sua TV Box já possui um destes aplicativos instalados. Se não tiver, é só baixar pela loja ou via Downloader:

➡ **Downloader**
➡ **MEGA**";

/* ------------------ Utilidades ------------------ */

// Normaliza string para comparação (sem acentos e em minúsculas)
function norm(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

const EXACT_TRIGGER = norm("Olá! Tenho interesse e queria mais informações, por favor.");
const PRICE_KEYWORDS = ["qual o valor","valor","preço","preco","mensalidade","plano","planos"];
const SMART_KEYWORDS = ["tv smart","smart tv","smart","smartv"];
const TVBOX_KEYWORDS  = ["tv box","box"];

// delays util
const sleep = (ms) => new Promise(res => setTimeout(res, ms));

async function sendText(to, body) {
  return axios.post(
    WA_URL,
    {
      messaging_product: "whatsapp",
      to,
      text: { body }
    },
    {
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type": "application/json"
      }
    }
  );
}

async function sendImageById(to, mediaId, caption = "") {
  if (!mediaId) {
    // Se faltar o ID, não quebra o fluxo
    return sendText(to, (caption ? caption + "
" : "") + "(imagem indisponível no momento)");
  }
  return axios.post(
    WA_URL,
    {
      messaging_product: "whatsapp",
      to,
      type: "image",
      image: { id: mediaId, caption }
    },
    {
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type": "application/json"
      }
    }
  );
}

/* ------------------ Webhook (verificação) ------------------ */
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

/* ------------------ Webhook (mensagens) ------------------ */
app.post("/webhook", async (req, res) => {
  try {
    const changes = req.body?.entry?.[0]?.changes?.[0];
    const value = changes?.value || {};
    const msgs  = value?.messages || [];

    for (const msg of msgs) {
      if (msg.type !== "text") continue;

      const from = msg.from;
      const textRaw = msg.text?.body || "";
      const text = norm(textRaw);

      // 1) Frase exata → sequência 1-2-3
      if (text === EXACT_TRIGGER) {
        await sendText(from, MSG_PRINCIPAL);
        await sleep(Number(DELAY_MSG2));
        await sendText(from, MSG_APARELHO);
        await sleep(Number(DELAY_MSG3));
        await sendText(from, MSG_TESTE);
        continue;
      }

      // 2) Preço / valor / plano → imagem de planos
      if (PRICE_KEYWORDS.some(k => text.includes(norm(k)))) {
        await sendImageById(from, MEDIA_PLANOS_ID, LEG_PLANOS);
        continue;
      }

      // 3) Smart TV
      if (SMART_KEYWORDS.some(k => text.includes(norm(k)))) {
        await sendText(from, MSG_SMART);
        await sendImageById(from, MEDIA_HD_PLAYER_ID, "HD Player");
        await sendImageById(from, MEDIA_MAX_PLAYER_ID, "Max Player");
        continue;
      }

      // 4) TV Box
      if (TVBOX_KEYWORDS.some(k => text.includes(norm(k)))) {
        await sendText(from, MSG_TVBOX);
        await sendImageById(from, MEDIA_DOWNLOADER_ID, "Downloader");
        await sendImageById(from, MEDIA_MEGA_ID, "MEGA");
        continue;
      }

      // (Opcional) fallback simples
      // await sendText(from, "Como posso ajudar? Você pode escrever 'valor', 'Smart TV' ou 'TV Box'.");
    }

    return res.sendStatus(200);
  } catch (err) {
    console.error("Erro no webhook:", err?.response?.data || err.message);
    return res.sendStatus(200);
  }
});

/* ------------------ Healthcheck opcional ------------------ */
app.get("/", (_, res) => res.status(200).send("OK"));

app.listen(PORT, () => console.log(`WA bot online na porta ${PORT}`));
