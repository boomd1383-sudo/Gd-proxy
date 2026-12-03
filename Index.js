const express = require("express");
const app = express();

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.raw({ type: "*/*", limit: "10mb" }));

app.all("*", async (req, res) => {
  try {
    let target = req.originalUrl.slice(1);
    if (target.startsWith("?url=")) target = decodeURIComponent(target.slice(5));
    if (target.startsWith("proxy/")) target = decodeURIComponent(target.slice(6));

    if (!target.startsWith("http://") && !target.startsWith("https://")) {
      return res.status(200).send("GD Proxy Live");
    }

    const headers = { "User-Agent": "" };
    if (req.headers["content-type"]) {
      headers["Content-Type"] = req.headers["content-type"];
    }

    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "POST" && req.body?.length ? req.body : undefined,
      redirect: "follow"
    });

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    const contentType = upstream.headers.get("content-type");
    if (contentType) res.setHeader("Content-Type", contentType);
    res.send(buffer);
  } catch (err) {
    res.status(502).send("Proxy error: " + err.message);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Listening on " + PORT));
