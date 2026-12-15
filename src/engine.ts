import { lookup, qualities, tasks } from "./catalog.ts";

export const example = {
  model: "Gemini 2.5 Flash-Lite",
  task: tasks[0],
  quality: qualities[1],
  requests: 2000000,
  input: 1800,
  output: 350,
  prefix: 0,
  batch: 40,
  committed: false,
};
export type Workload = typeof example;

export function estimate({
  model,
  task,
  quality,
  requests,
  input,
  output,
  prefix,
  batch,
  committed,
}: Workload) {
  const m = lookup(model);
  if (
    !tasks.includes(task) ||
    !qualities.includes(quality) ||
    ![input, output, requests, batch, prefix].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    input > 100000 ||
    output > 100000 ||
    requests > 1e12 ||
    batch > 100 ||
    prefix > 100 ||
    typeof committed !== "boolean"
  )
    throw Error("Invalid workload");
  const current = (requests * (input * m.input + output * m.output)) / 1e6;
  const deferred = m.batch ? batch / 100 : 0;
  const batching = current * deferred * 0.5;
  // One cold write and up to nine reads per group. Exclude all batch traffic.
  const live = Math.floor((requests * (100 - (m.batch ? batch : 0))) / 100);
  const writes = Math.ceil(live / 10);
  const reads = live - writes;
  const repeated = Math.floor((input * prefix) / 100);
  const caching =
    m.hit === null
      ? 0
      : Math.max(
          0,
          (repeated *
            (reads * (m.input - m.hit) - writes * (m.write - m.input))) /
            1e6,
        );
  const commitment = committed ? (current - batching - caching) * 0.2 : 0;
  const saved = batching + caching + commitment;
  return {
    current,
    batching,
    caching,
    commitment,
    saved,
    monthly: current - saved,
    annual: saved * 12,
  };
}
export function total(lines: Workload[]) {
  const sums = {
    current: 0,
    batching: 0,
    caching: 0,
    commitment: 0,
    saved: 0,
    monthly: 0,
    annual: 0,
  };
  for (const line of lines) {
    const result = estimate(line);
    for (const key of Object.keys(sums) as (keyof typeof sums)[])
      sums[key] += result[key];
  }
  return sums;
}
