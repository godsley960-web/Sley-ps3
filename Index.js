const express = require("express");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");
const pino = require("pino");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
let sock = null;
let lastPairingCode = null;

async function startWhatsApp(phoneNumber) {
  const { state, saveCreds } = await useMultiFileAuthState("./auth_info");
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    logger: pino({ level: "silent" }),
    auth: state,
    printQRInTerminal: false
  });

  sock.ev.on("creds.update", saveCreds);

  if (phoneNumber && !sock.authState.creds.registered) {
    const cleanNumber = phoneNumber.replace(/[^0-9]/g, "");
    lastPairingCode = await sock.requestPairingCode(cleanNumber);
  }
}

startWhatsApp();

app.get("/", (req, res) => {
  res.json({ status: "online", service: "Sley-ps3" });
});

app.post("/pair", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "Numéro de téléphone requis" });
    }
    await startWhatsApp(phone);
    res.json({ pairingCode: lastPairingCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/action", (req, res) => {
  res.json({ received: true, payload: req.body });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
