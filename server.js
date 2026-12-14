/*
  Projekt na informatykę: co widzi serwer, gdy klikniesz link?
  Używaj tylko z osobami, które wiedzą o teście i się na niego zgodziły.

  Instalacja (Node.js 18 lub nowszy), w folderze z tym plikiem:
    npm install express

  Uruchomienie bez Discorda:
    node server.js

  Uruchomienie z Discordem:
    Windows (PowerShell):  $env:WEBHOOK_URL="TWÓJ_ADRES_WEBHOOKA"; node server.js
    macOS / Linux:         WEBHOOK_URL="TWÓJ_ADRES_WEBHOOKA" node server.js

  Test na swoim komputerze:  http://localhost:3000/test
  Test z kolegą w tej samej sieci:  http://IP_TWOJEGO_KOMPUTERA:3000/test

  TRUST_PROXY=1 ustaw tylko za proxy, np. na hostingu takim jak Render.
  Zatrzymanie serwera: Ctrl+C
*/

const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL; // brak = nic nie wychodzi na zewnątrz

// Bez tego nagłówek X-Forwarded-For jest ignorowany (łatwo go sfałszować)
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", true);

// Zabezpieczenie: tekst od odwiedzającego nie może stać się kodem HTML
const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Maskowanie: pełny adres nie trafia do konsoli, na Discorda ani na stronę
const maskIp = (ip) => {
  if (ip.includes(".")) return ip.split(".").slice(0, 2).join(".") + ".xxx.xxx";
  if (ip.includes(":")) return ip.split(":").slice(0, 2).join(":") + ":xxxx:xxxx";
  return "nieznany";
};

async function sendToDiscord(text) {
  if (!WEBHOOK_URL) return;
  try {
    const res = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // allowed_mentions: wiadomość nikogo nie oznaczy (np. @everyone)
      body: JSON.stringify({ content: text.slice(0, 1900), allowed_mentions: { parse: [] } }),
    });
    if (!res.ok) console.error("Discord odrzucił wiadomość:", res.status);
  } catch (err) {
    console.error("Nie udało się wysłać na Discorda:", err.message);
  }
}

app.get("/test", (req, res) => {
  const rawIp = (req.ip || "").replace("::ffff:", "");
  // SHOW_FULL_IP=1 tylko na instancji dla nauczycielki, która wie o tym i się zgodziła
  const ip = process.env.SHOW_FULL_IP === "1" ? rawIp || "nieznany" : maskIp(rawIp);
  const userAgent = req.get("user-agent") || "brak";
  const time = new Date().toLocaleString("pl-PL");

  const log = `Wejście na /test\nCzas: ${time}\nIP: ${ip}\nUser-Agent: ${userAgent}`;
  console.log("\n" + log);
  sendToDiscord(log);

  res.send(`<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Test połączenia</title>
</head>
<body style="font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 0 16px">
  <h1>To jest test połączenia</h1>
  <p>Projekt szkolny o cyberbezpieczeństwie. Samo otwarcie tej strony przekazało serwerowi:</p>
  <p><b>Adres IP:</b> ${escapeHtml(ip)}</p>
  <p><b>Przeglądarka i system (User-Agent):</b> ${escapeHtml(userAgent)}</p>
  <p>Dane są wyświetlane w konsoli autora testu${WEBHOOK_URL ? " i wysyłane na jego kanał Discord" : ""}.</p>
</body>
</html>`);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Serwer działa: http://localhost:${PORT}/test`);
  console.log(WEBHOOK_URL ? "Discord: włączony" : "Discord: wyłączony");
});
