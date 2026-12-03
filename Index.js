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
    let target = req.url.slice(1);
    if (target.startsWith("?url=")) target = decodeURIComponent(target.slice(5));
    if (target.startsWith("proxy/")) target = decodeURIComponent(target.slice(6));

    if (!target.startsWith("http://") && !target.startsWith("https://")) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end("GD Proxy Live");
    }

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;

    const headers = { "User-Agent": "" };
    if (req.headers["content-type"]) {
      headers["Content-Type"] = req.headers["content-type"];
    }

    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "POST" ? body : undefined,
      redirect: "follow"
    });

    const data = Buffer.from(await upstream.arrayBuffer());
    const outHeaders = { "Access-Control-Allow-Origin": "*" };
    const ct = upstream.headers.get("content-type");
    if (ct) outHeaders["Content-Type"] = ct;

    res.writeHead(upstream.status, outHeaders);
    res.end(data);
  } catch (err) {
    res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Proxy Error: " + err.message);
  }
});

server.listen(process.env.PORT || 3000, () => {
  console.log("Server running");
});
