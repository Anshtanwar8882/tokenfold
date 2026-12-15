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

import { recommend, report } from "./src/recommend.ts";
import { tasks, qualities } from "./src/catalog.ts";
import { profile } from "./src/tiers.ts";
const premium = { ...example, model: "GPT-6.3 Astra", easy: 40 };
test("all model and task pairs have evidence", () => {
  for (const m of catalog)
    for (const t of tasks)
      assert.ok(profile(m.name, t).url.startsWith("https://"));
});
test("task changes eligibility", () =>
  assert.ok(
    profile("GPT-6 Luna", tasks[1]).level >
      profile("GPT-6 Luna", tasks[3]).level,
  ));
test("frontier excludes cheap routes", () => {
  const r = recommend({ ...premium, quality: qualities[0] });
  assert.equal(r.route, undefined);
  assert.equal(r.options.length, 3);
  assert.ok(r.options.every((o) => o.level === 3));
});
test("explicit upgrade reports extra spend", () =>
  assert.ok(recommend({ ...example, quality: qualities[0] }).best.saved < 0));
test("split uses separate destination costs", () => {
  const r = recommend(premium);
  assert.equal(
    r.route.monthly,
    total([
      { ...premium, requests: 1200000 },
      { ...premium, model: r.route.model, requests: 800000 },
    ]).monthly,
  );
});
test("zero easy disables routes", () =>
  assert.equal(recommend({ ...premium, easy: 0 }).route, undefined));
test("reject corrupt shares", () =>
  assert.throws(() => recommend({ ...premium, easy: 120 })));
test("routing can beat replacement", () =>
  assert.equal(
    recommend({ ...premium, model: "Mistral Small 4", easy: 40 }).best.kind,
    "route",
  ));
test("mixed totals reconcile across tasks and floors", () => {
  for (const task of tasks)
    for (const quality of qualities) {
      const r = report(
        catalog.map((m) => ({
          ...premium,
          model: m.name,
          task,
          quality,
          committed: true,
          prefix: 50,
        })),
      );
      assert.ok(
        Math.abs(
          r.current -
            r.monthly -
            r.switching -
            r.routing -
            r.caching -
            r.batching -
            r.commitment,
        ) < 1e-6,
      );
      for (const row of r.rows) {
        assert.equal(row.options.length, 3);
        assert.ok(row.options.every((x) => x.level >= row.floor));
      }
    }
});

test("expensive retained traffic favors a full switch", () =>
  assert.equal(recommend({ ...premium, easy: 95 }).best.kind, "switch"));
