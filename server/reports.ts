import type { Currency } from "../src/currency.ts";
import { DatabaseSync } from "node:sqlite";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { z } from "zod";
import { report } from "../src/recommend.ts";

const line = z.strictObject({
  model: z.string(),
  task: z.string(),
  quality: z.string(),
  requests: z.number(),
  input: z.number(),
  output: z.number(),
  prefix: z.number(),
  batch: z.number(),
  committed: z.boolean(),
  easy: z.number().optional(),
});
const input = z.array(line).min(1).max(50);
const digest = (key: Buffer) => createHash("sha256").update(key).digest("hex");

// A private token is the decryption key. Never put it in a request URL or a public projection.
export function privateReports(path: string, clock = Date.now) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS private_reports (
      id TEXT PRIMARY KEY, expires INTEGER NOT NULL, payload BLOB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS report_expiry ON private_reports(expires)`);
  const purge = db.prepare("DELETE FROM private_reports WHERE expires <= ?");
  const insert = db.prepare("INSERT INTO private_reports VALUES (?,?,?)");
  const find = db.prepare(
    "SELECT payload FROM private_reports WHERE id=? AND expires>?",
  );
  return {
    save(raw: unknown, currency: Currency = "USD") {
      const lines = input.parse(raw);
      const result = report(lines);
      const created = clock();
      const expires = created + 30 * 86400000;
      const key = randomBytes(32);
      const nonce = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, nonce);
      const snapshot = JSON.stringify({
        created,
        expires,
        lines,
        result,
        currency,
      });
      const payload = Buffer.concat([
        nonce,
        cipher.update(snapshot),
        cipher.final(),
        cipher.getAuthTag(),
      ]);
      purge.run(created);
      insert.run(digest(key), expires, payload);
      return { token: key.toString("hex"), expires };
    },
    read(token: string) {
      if (!/^[a-f0-9]{64}$/.test(token)) return null;
      const key = Buffer.from(token, "hex");
      const now = clock();
      purge.run(now);
      const row = find.get(digest(key), now);
      if (!row) return null;
      const data = Buffer.from(row.payload as Uint8Array);
      const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
      cipher.setAuthTag(data.subarray(-16));
      const bytes = Buffer.concat([
        cipher.update(data.subarray(12, -16)),
        cipher.final(),
      ]);
      return JSON.parse(bytes.toString());
    },
    close: () => db.close(),
  };
}
