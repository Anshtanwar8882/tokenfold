import { z } from "zod";
import { catalog, qualities, tasks } from "./catalog.ts";
const positive = z.int().min(1).max(100000);
const percent = z.int().min(0).max(100);
export const lineSchema = z.strictObject({
  model: z.enum(catalog.map((m) => m.name)),
  task: z.enum(tasks),
  quality: z.enum(qualities),
  requests: z.int().min(1).max(1e12),
  input: positive,
  output: positive,
  batch: percent,
  prefix: percent,
});
export type Line = z.infer<typeof lineSchema>;
export const fields = Object.keys(lineSchema.shape) as (keyof Line)[];
export const limit = 1600;
export const description = z.strictObject({
  text: z.string().trim().min(5).max(limit),
});
const extracted = lineSchema.extend({
  model: lineSchema.shape.model.nullable(),
  task: lineSchema.shape.task.nullable(),
  quality: lineSchema.shape.quality.nullable(),
  requests: lineSchema.shape.requests.nullable(),
  input: positive.nullable(),
  output: positive.nullable(),
  batch: percent.nullable(),
  prefix: percent.nullable(),
});
export const output = z.strictObject({
  lines: z.array(extracted).min(1).max(5),
});
export function drafts(raw: unknown) {
  return output.parse(raw).lines.map((row) => {
    if (fields.every((k) => row[k] === null)) throw Error("Empty workload");
    const inferred = fields.filter((k) => row[k] === null);
    const values: Line = {
      model: row.model ?? "Gemini 2.5 Flash-Lite",
      task: row.task ?? tasks[0],
      quality: row.quality ?? qualities[1],
      requests: row.requests ?? 10000,
      input: row.input ?? 1000,
      output: row.output ?? 250,
      batch: row.batch ?? 0,
      prefix: row.prefix ?? 0,
    };
    return { values, inferred };
  });
}
export const sample = {
  lines: [
    {
      model: "Mistral Small 4",
      task: tasks[0],
      quality: null,
      requests: 40000,
      input: null,
      output: null,
      batch: null,
      prefix: null,
    },
    {
      model: null,
      task: tasks[1],
      quality: null,
      requests: 200000,
      input: 350,
      output: 20,
      batch: 100,
      prefix: null,
    },
  ],
};
