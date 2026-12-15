import { test } from "node:test";
import assert from "node:assert/strict";
import { estimate, example } from "./src/engine.ts";
const run = (changes) => estimate({ ...example, ...changes });
test("standard text rates", () => assert.equal(run({}).current, 640));
test("empty traffic", () => assert.equal(run({ requests: 0 }).annual, 0));
test("no batching", () => assert.equal(run({ batch: 0 }).saved, 0));
test("full batch", () => assert.equal(run({ batch: 100 }).monthly, 320));
test("commitment excludes savings already claimed", () =>
  assert.equal(run({ batch: 100, committed: true }).monthly, 256));
test("annual savings", () => assert.equal(run({}).annual, 1536));
test("invalid share", () => assert.throws(() => run({ batch: 101 })));
test("invalid volume", () => assert.throws(() => run({ requests: -1 })));
import { total } from "./src/engine.ts";
import { catalog } from "./src/catalog.ts";
test("mixed bills add independently", () =>
  assert.equal(
    total([example, { ...example, model: "GPT-6 Luna" }]).current,
    1350,
  ));
test("deferred traffic earns no extra cache credit", () =>
  assert.equal(
    run({ model: "GPT-6 Luna", prefix: 100, batch: 100 }).caching,
    0,
  ));
test("one cache write and nine hits", () =>
  assert.ok(
    Math.abs(
      run({
        model: "GPT-6 Luna",
        prefix: 100,
        input: 10000,
        batch: 0,
        requests: 10,
      }).caching - 0.00785,
    ) < 1e-10,
  ));
test("one cold request gets no cache benefit", () =>
  assert.equal(
    run({ model: "GPT-6 Luna", prefix: 100, requests: 1, batch: 0 }).caching,
    0,
  ));
test("unknown model rejected", () =>
  assert.throws(() => run({ model: "unknown" })));
test("unsupported batch omitted", () =>
  assert.equal(run({ model: "V4 Pro · peak", batch: 100 }).batching, 0));
test("all estimates reconcile", () => {
  for (const { name } of catalog) {
    const r = run({ model: name, committed: true, prefix: 80 });
    assert.ok(
      r.monthly >= 0 &&
        Math.abs(
          r.current - r.batching - r.caching - r.commitment - r.monthly,
        ) < 1e-8,
    );
  }
});
