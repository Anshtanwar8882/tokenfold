import { sharing } from "./share.ts";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { api, ledger } from "./api.ts";
// Container deployments keep relative SQLite paths outside the read-only app.
const dataDir = process.env.TOKENFOLD_DATA_DIR || ".";
const intake = api(
  ledger(resolve(dataDir, process.env.LEDGER_PATH || "usage.sqlite")),
  process.env.GEMINI_API_KEY,
);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
};
const port = Number(process.env.PORT || 4180);
const publicOrigin = process.env.PUBLIC_ORIGIN;
const domain = process.env.RAILWAY_PUBLIC_DOMAIN;
const reports = sharing(
  resolve(dataDir, process.env.REPORT_PATH || "reports.sqlite"),
  {
    origin:
      domain && (!publicOrigin || publicOrigin === "http://127.0.0.1:4180")
        ? "https://" + domain
        : publicOrigin || "http://127.0.0.1:" + port,
    key: process.env.RESEND_API_KEY,
    brevoKey: process.env.BREVO_API_KEY,
    brevoFrom: process.env.BREVO_FROM,
    from: process.env.REPORT_FROM,
  },
);
createServer(async (req, res) => {
  if (req.url?.startsWith("/api/reports") || req.url?.startsWith("/r/"))
    return reports(req, res);
  if (req.url === "/api/intake") return intake(req, res);
  const path = req.url === "/" ? "/index.html" : req.url?.split("?")[0] || "";
  if (path === "/index.html" || /^\/assets\/[\w.-]+\.(js|css)$/.test(path)) {
    try {
      const file = await readFile("dist" + path);
      res.writeHead(200, { "Content-Type": types[extname(path)] });
      res.end(file);
      return;
    } catch {}
  }
  res.writeHead(404);
  res.end();
}).listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("Tokenfold listening on port", port),
);
