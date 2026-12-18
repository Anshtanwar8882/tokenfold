import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drafts, sample } from "./src/intake.ts";
import { api, ledger } from "./server/api.ts";
const one = sample.lines[0];
test("missing fields marked, stated numbers retained", () => {
  const [a, b] = drafts(sample);
  assert.equal(a.values.requests, 40000);
  assert.ok(a.inferred.includes("input"));
  assert.ok(!b.inferred.includes("batch"));
});
for (const patch of [
  { model: "fake" },
  { requests: -1 },
  { prefix: 101 },
  { committed: true },
  { task: "invalid" },
  { input: "200" },
]) {
  test("reject " + JSON.stringify(patch), () =>
    assert.throws(() => drafts({ lines: [{ ...one, ...patch }] })),
  );
}
test("reject too many lines", () =>
  assert.throws(() => drafts({ lines: Array(6).fill(one) })));
test("per IP resets next minute", () => {
  const take = ledger(":memory:");
  for (let i = 0; i < 5; i++) assert.equal(take("a", 0), "ok");
  assert.equal(take("a", 1), "rate");
  assert.equal(take("b", 1), "ok");
  assert.equal(take("a", 60000), "ok");
});
test("shared daily cap across connections and next UTC day", () => {
  const path = join(mkdtempSync(join(tmpdir(), "tokenfold-")), "test.sqlite");
  const take = ledger(path);
  for (let i = 0; i < 100; i++) assert.equal(take(String(i), 0), "ok");
  take.close();
  const other = ledger(path);
  assert.equal(other("new", 0), "budget");
  assert.equal(other("new", 86400000), "ok");
  other.close();
  rmSync(path);
});
async function request(t, key, send, text = "40000 chats per month") {
  const server = createServer(api(ledger(":memory:"), key, send));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return fetch("http://127.0.0.1:" + server.address().port, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
}
function mock(raw) {
  return async () =>
    Response.json({
      candidates: [
        {
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify(raw) }] },
        },
      ],
    });
}
test("HTTP valid output", async (t) =>
  assert.deepEqual(
    await (await request(t, "test", mock(sample))).json(),
    sample,
  ));
test("disabled returns 503", async (t) =>
  assert.equal((await request(t, "", mock(sample))).status, 503));
test("invalid output returns 502", async (t) =>
  assert.equal((await request(t, "test", mock({ lines: [] }))).status, 502));
test("timeout returns 502", async (t) =>
  assert.equal(
    (
      await request(t, "test", async () => {
        throw new DOMException("timeout", "TimeoutError");
      })
    ).status,
    502,
  ));
test("oversized description rejected", async (t) =>
  assert.equal(
    (await request(t, "test", mock(sample), "a".repeat(1601))).status,
    400,
  ));

test("truncated provider output fails even with valid JSON", async (t) => {
  const send = async () =>
    Response.json({
      candidates: [
        {
          finishReason: "MAX_TOKENS",
          content: { parts: [{ text: JSON.stringify(sample) }] },
        },
      ],
    });
  assert.equal((await request(t, "test", send)).status, 502);
});

test("failed dispatch consumes the last reservation and blocks another call", async (t) => {
  const take = ledger(":memory:");
  t.after(() => take.close());
  for (let i = 0; i < 99; i++) assert.equal(take(String(i), 0), "ok");
  let calls = 0;
  const fixed = (ip) => take(ip, 0);
  const server = createServer(
    api(fixed, "test", async () => {
      calls++;
      return new Response(null, { status: 503 });
    }),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const post = () =>
    fetch("http://127.0.0.1:" + server.address().port, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "40000 chats per month" }),
    });
  assert.equal((await post()).status, 502);
  const denied = await post();
  assert.equal(denied.status, 429);
  assert.deepEqual(await denied.json(), { error: "budget" });
  assert.equal(calls, 1);
});

import { privateReports } from "./server/reports.ts";
import { example } from "./src/engine.ts";
import { readFileSync, rmdirSync } from "node:fs";

test("private snapshots survive reopening without plaintext keys or models", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "tokenfold-reports-"));

  const path = join(dir, "reports.sqlite");
  const store = privateReports(path);
  const { token } = store.save([example]);
  store.close();
  const bytes = readFileSync(path);
  assert.equal(bytes.includes(token), false);
  assert.equal(bytes.includes(example.model), false);
  const reopened = privateReports(path);
  t.after(() => {
    reopened.close();
    rmSync(path);
    rmdirSync(dir);
  });
  const saved = reopened.read(token);
  assert.deepEqual(saved.lines, [example]);
  assert.equal(saved.result.current, 640);
  assert.equal(reopened.read("0".repeat(64)), null);
  assert.equal(reopened.read("bad"), null);
});

test("private access expires after 30 days", (t) => {
  let now = 0;
  const store = privateReports(":memory:", () => now);
  t.after(() => store.close());
  const { token } = store.save([example]);
  now = 30 * 86400000 - 1;
  assert.ok(store.read(token));
  now++;
  assert.equal(store.read(token), null);
});

test("reject extra fields, forged totals and invalid workloads before saving", (t) => {
  const store = privateReports(":memory:");
  t.after(() => store.close());
  for (const bad of [
    [],
    Array(51).fill(example),
    [{ ...example, text: "discard" }],
    [{ ...example, saved: 10 }],
    [{ ...example, easy: 110 }],
    [{ ...example, model: "unknown" }],
  ])
    assert.throws(() => store.save(bad));
});
