const http = require("http");

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  try {
    const rawUrl = req.url.slice(1);
    const targetUrl = rawUrl.startsWith("http")
      ? rawUrl
      : decodeURIComponent(rawUrl.replace(/^(\?url=|proxy\/)/, ""));

    if (!targetUrl.startsWith("http")) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end("GD Proxy Running");
    }

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;

    const headers = { "User-Agent": "" };
    if (req.headers["content-type"]) {
      headers["Content-Type"] = req.headers["content-type"];
    }

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: req.method === "POST" ? body : undefined,
    });

    const data = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(upstream.status, {
      "Content-Type": upstream.headers.get("content-type") || "text/plain",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(data);
  } catch (err) {
    res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Proxy Error: " + err.message);
  }
});

server.listen(process.env.PORT || 3000);
