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

test("three distinct options rank by net cost across all tasks and grades", () => {
  for (const task of tasks)
    for (const quality of qualities) {
      const { options } = recommend({
        ...premium,
        task,
        quality,
        prefix: 80,
        committed: true,
      });
      assert.equal(new Set(options.map((o) => o.model)).size, 3);
      const costs = options.map((o) => o.cost.monthly);
      assert.deepEqual(
        costs,
        [...costs].sort((a, b) => a - b),
      );
    }
});

test("batch excludes half the traffic before cache writes and commitment", () => {
  const bill = estimate({
    ...premium,
    input: 10000,
    output: 0,
    requests: 20,
    batch: 50,
    prefix: 100,
    committed: true,
  });
  // $1.60 list, $0.40 batch credit, nine hits at $0.076 saved less one $0.02 write premium.
  for (const [key, expected] of Object.entries({
    current: 1.6,
    batching: 0.4,
    caching: 0.664,
    commitment: 0.1072,
    monthly: 0.4288,
  }))
    assert.ok(Math.abs(bill[key] - expected) < 1e-10, key);
});

test("routing conserves odd request counts and recalculates each discount", () => {
  const line = {
    ...premium,
    requests: 101,
    prefix: 75,
    batch: 33,
    committed: true,
  };
  const { count, route } = recommend(line);
  assert.equal(count, 40);
  const retained = estimate({ ...line, requests: 61 });
  const moved = estimate({ ...line, requests: 40, model: route.model });
  for (const key of ["monthly", "caching", "batching", "commitment"])
    assert.ok(Math.abs(route[key] - retained[key] - moved[key]) < 1e-10, key);
});

test("replacement uses destination batch rules and resets the baseline", () => {
  const line = {
    ...premium,
    model: "V4 Pro · peak",
    easy: 0,
    batch: 100,
    prefix: 100,
  };
  const { best, base } = recommend(line);
  assert.equal(best.kind, "switch");
  assert.equal(base.batching, 0);
  assert.ok(base.caching > 0);
  assert.equal(best.caching, 0);
  assert.ok(best.batching > 0);
  assert.equal(best.saved, base.current - best.monthly);
});
