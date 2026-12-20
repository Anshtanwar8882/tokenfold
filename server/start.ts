import { gzipSync } from "node:zlib";
import { sharing } from "./share.ts";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { api, ledger } from "./api.ts";
// Container deployments keep relative SQLite paths outside the read-only app.
const dataDir = process.env.TOKENFOLD_DATA_DIR || ".";
const databasePath = (path: string) =>
  path === ":memory:" ? path : resolve(dataDir, path);
const intake = api(
  ledger(databasePath(process.env.LEDGER_PATH || "usage.sqlite")),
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
  databasePath(process.env.REPORT_PATH || "reports.sqlite"),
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
const compressed = new Map<string, Buffer>();
createServer(async (req, res) => {
  if (req.url?.startsWith("/api/reports") || req.url?.startsWith("/r/"))
    return reports(req, res);
  if (req.url === "/api/intake") return intake(req, res);
  const path = req.url === "/" ? "/index.html" : req.url?.split("?")[0] || "";
  if (path === "/index.html" || /^\/assets\/[\w.-]+\.(js|css)$/.test(path)) {
    try {
      const asset = path.startsWith("/assets/");
      const useGzip =
        asset &&
        req.headers["accept-encoding"]
          ?.split(",")
          .some((token) => token.trim().toLowerCase() === "gzip");
      let file = useGzip ? compressed.get(path) : undefined;
      if (!file) {
        file = await readFile("dist" + path);
        if (useGzip) {
          file = gzipSync(file);
          compressed.set(path, file);
        }
      }
      res.writeHead(200, {
        "Content-Type": types[extname(path)],
        "Cache-Control": asset
          ? "public, max-age=31536000, immutable"
          : "no-cache",
        Vary: "Accept-Encoding",
        ...(useGzip ? { "Content-Encoding": "gzip" } : {}),
      });
      res.end(file);
      return;
    } catch {}
  }
  res.writeHead(404);
  res.end();
}).listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("Tokenfold listening on port", port),
);
