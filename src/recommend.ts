import { catalog, qualities, tasks } from "./catalog.ts";
import { estimate, total, type Workload } from "./engine.ts";
import { profile } from "./tiers.ts";

export type Scenario = Workload & { easy?: number };
export function defaultEasy(task: string) {
  return [20, 40, 25, 10, 15, 5][tasks.indexOf(task)];
}
export function recommend(w: Scenario) {
  const base = estimate(w);
  const floor = 3 - qualities.indexOf(w.quality);
  const easy = w.easy ?? defaultEasy(w.task);
  if (!Number.isInteger(easy) || easy < 0 || easy > 100)
    throw Error("Invalid easy share");
  const count = Math.floor((w.requests * easy) / 100);
  // Do not assume an off-peak window unless the user picked one.
  const off = w.model.endsWith("off-peak");
  const candidates = catalog
    .filter(
      (m) => m.provider !== "DeepSeek" || m.name.endsWith("off-peak") === off,
    )
    .map((m) => ({
      model: m.name,
      provider: m.provider,
      ...profile(m.name, w.task),
      cost: estimate({ ...w, model: m.name }),
    }));
  const options = candidates
    .filter((x) => x.level >= floor)
    .sort((a, b) => a.cost.monthly - b.cost.monthly);
  const current = profile(w.model, w.task);
  function plan(
    kind: "keep" | "switch" | "route",
    model: string,
    cost: typeof base,
  ) {
    const delta = base.current - cost.current;
    const saved = base.current - cost.monthly;
    return {
      kind,
      model,
      ...cost,
      current: base.current,
      saved,
      annual: saved * 12,
      switching: kind === "switch" ? delta : 0,
      routing: kind === "route" ? delta : 0,
    };
  }
  const keep = plan("keep", w.model, base);
  const full = options[0];
  const change = plan("switch", full.model, full.cost);
  // Price each destination separately so batch eligibility and cache misses follow the traffic.
  const routes =
    count > 0 && count < w.requests && current.level >= floor && floor < 3
      ? candidates
          .filter(
            (x) =>
              x.level === 1 &&
              x.model !== w.model &&
              x.cost.current < base.current,
          )
          .map((x) =>
            plan(
              "route",
              x.model,
              total([
                { ...w, requests: w.requests - count },
                { ...w, model: x.model, requests: count },
              ]),
            ),
          )
          .sort((a, b) => a.monthly - b.monthly)
      : [];
  const route = routes[0];
  let best = keep;
  if (current.level < floor || change.monthly < base.monthly) best = change;
  if (route && route.monthly < best.monthly) best = route;
  return {
    best,
    route,
    options: options.slice(0, 3),
    easy,
    count,
    current,
    floor,
    base,
  };
}
export function report(lines: Scenario[]) {
  const rows = lines.map(recommend);
  const sums = {
    current: 0,
    monthly: 0,
    annual: 0,
    saved: 0,
    routing: 0,
    switching: 0,
    batching: 0,
    caching: 0,
    commitment: 0,
  };
  for (const { best } of rows)
    for (const k of Object.keys(sums) as (keyof typeof sums)[])
      sums[k] += best[k];
  return { rows, ...sums };
}
