
# WA Autoresponder (Node.js)

Bot de WhatsApp (Cloud API) para atendimento e vendas com respostas automáticas:
- Disparo por **frase exata**: envia 3 mensagens em sequência.
- Resposta a **preço/valor/plano**: envia **imagem dos planos**.
- Resposta para **Smart TV**: texto + imagens **HD Player** e **Max Player**.
- Resposta para **TV Box**: texto + imagens **Downloader** e **MEGA**.

## 1) Variáveis de Ambiente
Crie no Render (Environment):
```
PORT=3000
VERIFY_TOKEN=megatvWebhook
WHATSAPP_TOKEN=SEU_TOKEN
PHONE_NUMBER_ID=1045060211996295
GRAPH_VERSION=v23.0
DELAY_MSG2=3000
DELAY_MSG3=3000
MEDIA_PLANOS_ID=
MEDIA_HD_PLAYER_ID=
MEDIA_MAX_PLAYER_ID=
MEDIA_DOWNLOADER_ID=
MEDIA_MEGA_ID=
```

## 2) Deploy no Render
- **New → Web Service**
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- Anote a URL pública, por ex.: `https://seuapp.onrender.com`
- **Callback URL no WhatsApp:** `https://seuapp.onrender.com/webhook`
- **Verify Token:** `megatvWebhook`
- Em *Manage Webhook Fields*, marque **messages**.

## 3) Upload das imagens (para obter MEDIA_ID)
Para cada imagem:
```
curl -X POST "https://graph.facebook.com/v23.0/PHONE_NUMBER_ID/media"   -H "Authorization: Bearer WHATSAPP_TOKEN"   -F "file=@/caminho/para/imagem.png"   -F "type=image/png"
```
Copie o `id` retornado e preencha nas variáveis `MEDIA_*_ID`.

## 4) Testes
- Envie **exatamente**: `Olá! Tenho interesse e queria mais informações, por favor.`
- Envie **valor/preço/plano** → recebe imagem dos planos
- Envie **Smart TV** → recebe texto + HD/Max Player
- Envie **TV Box** → recebe texto + Downloader/MEGA

## 5) Observações
- Use **token permanente (System User)** para produção.
- Lembre de manter a conversa **dentro de 24h** para enviar mensagens livres.
