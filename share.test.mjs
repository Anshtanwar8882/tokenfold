import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import sharp from "sharp";
import { sharing } from "./server/share.ts";
import { example } from "./src/engine.ts";

const lead = {
  lines: [example],
  email: "test@example.org",
  company: "PrivateCompany",
  role: "PrivateRole",
  band: "Under $500",
  alerts: true,
};
async function setup(t, send, configured = true, options = {}) {
  let now = 0;
  const handler = sharing(
    ":memory:",
    {
      origin: "https://example.org",
      key: configured ? "test" : "",
      from: "test@example.org",
      ...options,
    },
    send,
    () => now,
  );
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    handler.close();
  });
  const root = "http://127.0.0.1:" + server.address().port;
  return {
    get: (path) => fetch(root + path),
    advance: (ms) => (now += ms),
    post: (value, path = "", headers = {}) =>
      fetch(root + "/api/reports" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(value),
      }),
  };
}
test("public page, email and PNG exclude private fields and expire", async (t) => {
  let mail;
  const { get, post, advance } = await setup(t, async (_, request) => {
    mail = JSON.parse(request.body);
    return Response.json({ id: "example" });
  });
  const result = await (await post(lead)).json();
  assert.equal(result.delivery, "accepted");
  assert.deepEqual(mail.to, [lead.email]);
  assert.ok(mail.text.includes(result.url));
  const path = new URL(result.url).pathname;
  const html = await (await get(path)).text();
  for (const value of [
    lead.company,
    lead.role,
    lead.band,
    result.token,
    lead.email,
  ])
    assert.ok(!html.includes(value) && !mail.text.includes(value));
  for (const value of [
    example.model,
    "2,000,000",
    "og:image",
    "twitter:card",
    result.url + ".png",
  ])
    assert.ok(html.includes(value));
  const image = Buffer.from(await (await get(path + ".png")).arrayBuffer());
  const meta = await sharp(image).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ["png", 1200, 630]);
  assert.equal((await post(path, "/private")).status, 404);
  assert.deepEqual(
    (await (await post(result.token, "/private")).json()).lines,
    lead.lines,
  );
  advance(30 * 86400000);
  for (const route of [path, path + ".png"])
    assert.equal((await get(route)).status, 404);
  assert.equal((await post(result.token, "/private")).status, 404);
});
test("disabled email never dispatches and identical inputs get unique URLs", async (t) => {
  let calls = 0;
  const { post } = await setup(
    t,
    async () => {
      calls++;
    },
    false,
  );
  const a = await (await post(lead)).json(),
    b = await (await post(lead)).json();
  assert.equal(a.delivery, "disabled");
  assert.notEqual(a.url, b.url);
  assert.equal(calls, 0);
});
test("email failure retains public link and negative savings show added cost", async (t) => {
  const { post, get } = await setup(
    t,
    async () => new Response(null, { status: 503 }),
  );
  const result = await (
    await post({
      ...lead,
      lines: [{ ...example, quality: "Must stay frontier" }],
    })
  ).json();
  assert.equal(result.delivery, "failed");
  assert.match(
    await (await get(new URL(result.url).pathname)).text(),
    /more per month/,
  );
});
test("report limits reject cross-site, oversized, forged and excessive submissions", async (t) => {
  const { post, advance } = await setup(t, undefined, false);
  assert.equal(
    (await post(lead, "", { "sec-fetch-site": "cross-site" })).status,
    403,
  );
  for (const patch of [
    { email: "bad" },
    { company: "x".repeat(101) },
    { saved: 123 },
    { lines: [{ ...example, model: "<script>" }] },
  ])
    assert.equal((await post({ ...lead, ...patch })).status, 400);
  assert.equal((await post("x".repeat(33000))).status, 413);
  assert.equal((await post(lead)).status, 429);
  advance(60000);
  assert.equal((await post(lead)).status, 201);
});

import { currencies, display, quote } from "./src/currency.ts";
test("display quotes preserve the USD baseline and account for local precision", () => {
  assert.equal(display().money(7.34), "$7.34");
  assert.equal(display(quote("INR")).money(10704), "₹9,88,130.00");
  assert.equal(display(quote("JPY")).money(1.0704), "¥173");
  assert.equal(display(quote("EUR")).money(1.0704), "€1.00");
  for (const code of currencies)
    assert.ok(quote(code).rate > 0 && Number.isFinite(quote(code).rate));
});
test("reports reject custom rates and preserve the selected currency", async (t) => {
  const { post, get } = await setup(t, undefined, false);
  for (const patch of [{ currency: "XYZ" }, { currency: "INR", rate: 1000 }]) {
    assert.equal((await post({ ...lead, ...patch })).status, 400);
  }
  const saved = await (await post({ ...lead, currency: "INR" })).json();
  const path = new URL(saved.url).pathname;
  const html = await (await get(path)).text();
  assert.ok(html.includes(display(quote("INR")).money(640)));
  assert.ok(html.includes(quote("INR").date));
  assert.equal((await get(path + ".png")).status, 200);
  const snapshot = await (await post(saved.token, "/private")).json();
  assert.equal(snapshot.currency, "INR");
  assert.equal(snapshot.result.current, 640);
});

test("Brevo uses its own credentials and sends only the public report", async (t) => {
  let sent;
  const { post } = await setup(
    t,
    async (url, request) => {
      sent = { url, ...request };
      return Response.json({ messageId: "ok" }, { status: 201 });
    },
    true,
    { brevoKey: "fake", brevoFrom: "sender@example.org" },
  );
  const result = await (await post(lead)).json();
  assert.equal(result.delivery, "accepted");
  assert.equal(sent.url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(sent.headers["api-key"], "fake");
  assert.ok(!sent.headers.Authorization);
  const mail = JSON.parse(sent.body);
  assert.deepEqual(mail.sender, {
    name: "Tokenfold",
    email: "sender@example.org",
  });
  assert.deepEqual(mail.to, [{ email: lead.email }]);
  assert.ok(mail.textContent.includes(result.url));
  for (const v of [result.token, lead.company, lead.role, lead.email])
    assert.ok(!mail.textContent.includes(v));
});
test("Brevo rejection never triggers duplicate delivery through Resend", async (t) => {
  let calls = 0;
  const { post } = await setup(
    t,
    async () => {
      calls++;
      return new Response(null, { status: 403 });
    },
    true,
    { brevoKey: "fake", brevoFrom: "sender@example.org" },
  );
  assert.equal((await (await post(lead)).json()).delivery, "failed");
  assert.equal(calls, 1);
});
