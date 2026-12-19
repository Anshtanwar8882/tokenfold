import type { IncomingMessage, ServerResponse } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { privateReports } from "./reports.ts";
import type { Scenario, report } from "../src/recommend.ts";

import { quote, display, currencies, type Currency } from "../src/currency.ts";
const form = z.strictObject({
  currency: z.enum(currencies).default("USD"),
  lines: z.array(z.unknown()).min(1).max(50),
  email: z.email().max(254),
  company: z.string().trim().max(100),
  role: z.string().trim().max(80),
  band: z.enum(["", "Under $500", "$500–$5,000", "Over $5,000"]),
  alerts: z.boolean(),
});
function project(
  lines: Scenario[],
  result: ReturnType<typeof report>,
  currency: Currency,
) {
  return {
    fx: quote(currency),
    current: result.current,
    monthly: result.monthly,
    saved: result.saved,
    rows: result.rows.map(({ best, count }, i) => ({
      model: lines[i].model,
      requests: lines[i].requests,
      target: best.model,
      routed: best.kind === "route" ? count : 0,
      saved: best.saved,
    })),
  };
}
type Summary = ReturnType<typeof project>;

function headline(s: Summary) {
  const { money } = display(s.fx);
  return s.saved <= 0
    ? s.saved < 0
      ? money(-s.saved) + " more per month"
      : "No monthly change"
    : money(s.saved) + " estimated monthly savings";
}
async function card(s: Summary) {
  const { money } = display(s.fx);
  const title = headline(s);
  return sharp(
    Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
 <rect width="1200" height="630" fill="#102f2a"/><circle cx="1100" cy="600" r="264" fill="#164939"/>
 <g font-family="Arial" fill="#effff7"><text x="72" y="110" font-size="44" font-weight="bold">Tokenfold</text>
 <text x="72" y="300" font-size="${Math.min(65, Math.floor(1710 / title.length))}" fill="#bdf779" font-weight="bold">${title}</text>
 <text x="72" y="390" font-size="34">${money(s.current)} → ${money(s.monthly)} / month</text>
 <text x="72" y="550" font-size="28">Compare your own AI costs →</text></g></svg>`),
  )
    .png()
    .toBuffer();
}
function page(s: Summary, url: string) {
  const { money, note } = display(s.fx);
  const title = headline(s);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title} | Tokenfold</title><meta name="robots" content="noindex">
 <meta property="og:title" content="${title} | Tokenfold"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${url}.png">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:image" content="${url}.png">
 <style>body{background:#f5f7f3;color:#102f2a;font:17px/1.5 Arial;margin:6vh auto;padding:0 6%;max-width:800px;overflow-wrap:anywhere}h1{font-size:clamp(32px,6vw,62px);line-height:1.08;letter-spacing:-.04em}article{padding:20px;border:1px solid #dce4de;background:white;border-radius:16px;margin:14px 0}a{display:inline-block;background:#102f2a;color:white;border-radius:12px;padding:14px 20px;margin-top:12px}strong{color:#08775c}</style></head>
 <body><main><strong>Tokenfold · Shared estimate</strong><p>${note}</p><h1>${title}</h1><p>Current ${money(s.current)} → Estimated ${money(s.monthly)} per month</p>
 ${s.rows.map((r) => `<article><b>${r.model}</b> · ${r.requests.toLocaleString("en-US")} requests/month<br>${r.routed ? "Route " + r.routed.toLocaleString("en-US") + " requests to " + r.target + " and keep the rest" : r.model === r.target ? "Keep current model" : "Switch to " + r.target}<br><strong>${money(Math.abs(r.saved))} ${r.saved < 0 ? "extra cost" : "saved"} per month</strong></article>`).join("")}
 <p>Based on modeled text usage and discounts. Check quality on your own examples before switching.</p><a href="/">Compare your AI costs →</a></main></body></html>`;
}
export function sharing(
  path: string,
  config: {
    origin: string;
    key?: string;
    from?: string;
    brevoKey?: string;
    brevoFrom?: string;
  },
  send = fetch,
  clock = Date.now,
) {
  const origin = new URL(config.origin).origin;
  const store = privateReports(path, clock);
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS public_reports(id TEXT PRIMARY KEY, expires INTEGER, summary TEXT);
 CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY,expires INTEGER,contact TEXT);
 CREATE TABLE IF NOT EXISTS report_limits(bucket TEXT PRIMARY KEY,expires INTEGER,n INTEGER);`);
  const reserve = db.prepare(
    "INSERT INTO report_limits VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1 WHERE n<5 RETURNING n",
  );
  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    const reply = (
      status: number,
      data: unknown,
      type = "application/json",
    ) => {
      res.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      });
      res.end(type === "application/json" ? JSON.stringify(data) : data);
    };
    try {
      const now = clock();
      const match = req.url
        ?.split("?")[0]
        .match(/^\/r\/([a-f0-9]{32})(\.png)?$/);
      if (match && (req.method === "GET" || req.method === "HEAD")) {
        const row = db
          .prepare(
            "SELECT summary FROM public_reports WHERE id=? AND expires>?",
          )
          .get(match[1], now);
        if (!row) return reply(404, { error: "Expired or unknown report" });
        const summary = JSON.parse(String(row.summary));
        return match[2]
          ? reply(200, await card(summary), "image/png")
          : reply(
              200,
              page(summary, origin + "/r/" + match[1]),
              "text/html; charset=utf-8",
            );
      }
      if (req.url !== "/api/reports" && req.url !== "/api/reports/private")
        return reply(404, { error: "Missing report" });
      if (req.method !== "POST") return reply(405, { error: "POST required" });
      if (
        req.headers["content-type"]?.split(";")[0] !== "application/json" ||
        req.headers["sec-fetch-site"] === "cross-site"
      )
        return reply(403, { error: "Invalid request" });
      const minute = Math.floor(now / 60000);
      const ip = createHash("sha256")
        .update(req.socket.remoteAddress ?? "unknown")
        .digest("hex");
      db.prepare("DELETE FROM report_limits WHERE expires<=?").run(now);
      if (!reserve.get(ip + "-" + minute, (minute + 1) * 60000))
        return reply(429, { error: "Try again next minute." });
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32768) return reply(413, { error: "Report too large." });
        chunks.push(chunk);
      }
      if (req.url === "/api/reports/private") {
        const token = Buffer.concat(chunks).toString();
        const snapshot = store.read(token.replace(/^"([a-f0-9]{64})"$/, "$1"));
        return snapshot
          ? reply(200, snapshot)
          : reply(404, { error: "Invalid or expired key." });
      }
      let data;
      try {
        data = form.parse(JSON.parse(Buffer.concat(chunks).toString()));
      } catch {
        return reply(400, { error: "Check email and report fields." });
      }
      const { lines, currency, ...contact } = data;
      let saved;
      try {
        saved = store.save(lines, currency);
      } catch (e) {
        if (
          e instanceof Error &&
          (e.name === "ZodError" ||
            [
              "Invalid workload",
              "Unknown model",
              "Invalid easy share",
            ].includes(e.message))
        )
          return reply(400, { error: "Check workload values." });
        throw e;
      }
      const snapshot = store.read(saved.token);
      const summary = project(snapshot.lines, snapshot.result, currency);
      const id = randomBytes(16).toString("hex");
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("DELETE FROM public_reports WHERE expires<=?").run(now);
        db.prepare("DELETE FROM leads WHERE expires<=?").run(now);
        db.prepare("INSERT INTO public_reports VALUES(?,?,?)").run(
          id,
          saved.expires,
          JSON.stringify(summary),
        );
        db.prepare("INSERT INTO leads VALUES(?,?,?)").run(
          id,
          saved.expires,
          JSON.stringify(contact),
        );
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
      const url = origin + "/r/" + id;
      let delivery = "disabled";
      const brevo = !!config.brevoKey;
      const key = brevo ? config.brevoKey : config.key;
      const from = brevo ? config.brevoFrom : config.from;
      if (key && from && origin.startsWith("https://")) {
        delivery = "failed";
        try {
          const subject = "Your Tokenfold report";
          const text =
            "Your public estimate is available for 30 days. Anyone with this link can view models, volumes and savings.\n" +
            url;
          const response = await send(
            brevo
              ? "https://api.brevo.com/v3/smtp/email"
              : "https://api.resend.com/emails",
            {
              method: "POST",
              headers: {
                [brevo ? "api-key" : "Authorization"]: brevo
                  ? key
                  : "Bearer " + key,
                "Content-Type": "application/json",
              },
              signal: AbortSignal.timeout(8000),
              redirect: "error",
              body: JSON.stringify(
                brevo
                  ? {
                      sender: { name: "Tokenfold", email: from },
                      to: [{ email: contact.email }],
                      subject,
                      textContent: text,
                    }
                  : { from, to: [contact.email], subject, text },
              ),
            },
          );
          if (response.ok) delivery = "accepted";
        } catch {}
      }
      return reply(201, {
        url,
        delivery,
        expires: saved.expires,
        token: saved.token,
      });
    } catch {
      return reply(500, { error: "Unable to save report." });
    }
  };
  return Object.assign(handler, {
    close() {
      db.close();
      store.close();
    },
  });
}
