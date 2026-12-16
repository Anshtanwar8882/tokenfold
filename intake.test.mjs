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
