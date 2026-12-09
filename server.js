const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/index.html") {
    const htmlPath = path.join(__dirname, "index.html");
    fs.readFile(htmlPath, (err, content) => {
      if (err) {
        res.writeHead(500);
        res.end("Erreur index.html");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(content);
    });
  } else if (req.url === "/manifest.json") {
    const manifestPath = path.join(__dirname, "manifest.json");
    fs.readFile(manifestPath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end("Manifest introuvable");
        return;
      }
      res.writeHead(200, { "Content-Type": "application/manifest+json; charset=utf-8" });
      res.end(content);
    });
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

const wss = new WebSocket.Server({ server, path: "/audio" });

wss.on("connection", (ws, req) => {
  const clientType = req.url && req.url.includes("role=esp32") ? "esp32" : "phone";
  ws.clientType = clientType;
  console.log("Client connecté :", clientType);

  ws.on("message", (data, isBinary) => {
    const targetType = clientType === "esp32" ? "phone" : "esp32";
    wss.clients.forEach((client) => {
      if (
        client !== ws &&
        client.clientType === targetType &&
        client.readyState === WebSocket.OPEN
      ) {
        client.send(data, { binary: isBinary });
      }
    });
  });

  ws.on("close", () => {
    console.log("Client déconnecté :", clientType);
  });
});

server.listen(PORT, () => {
  console.log("Serveur interphone actif sur le port", PORT);
});
