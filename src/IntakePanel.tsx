import { useState } from "react";
import { Sparkles } from "lucide-react";
import { drafts, fields, limit, lineSchema, sample, type Line } from "./intake";
import { catalog, qualities, tasks } from "./catalog";

const names: Record<keyof Line, string> = {
  model: "Provider / model",
  task: "Task",
  quality: "Quality",
  requests: "Monthly requests",
  input: "Input tokens",
  output: "Output tokens",
  batch: "Can wait 24h (%)",
  prefix: "Repeated input (%)",
};
const options = {
  model: catalog.map((m) => m.name),
  task: tasks,
  quality: qualities,
};
const messages: Record<string, string> = {
  disabled: "AI is off on this server.",
  budget: "Today’s AI allowance is used up.",
  rate: "Too many requests. Try again next minute.",
  invalid: "Check your description length.",
};
const exampleText =
  "We have 40,000 monthly chats on Mistral Small 4 and tag 200,000 tickets monthly overnight, 350 input and 20 output tokens per ticket.";
export function IntakePanel({
  apply,
}: {
  apply: (lines: Line[], append: boolean) => void;
}) {
  const preview = import.meta.env.MODE === "preview";
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [rows, setRows] = useState<ReturnType<typeof drafts>>([]);
  const [demo, setDemo] = useState(false);
  async function extract() {
    setMessage("");
    setBusy(true);
    setDemo(false);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(15000),
      });
      const raw = await response.json();
      if (!response.ok) {
        setMessage(messages[raw.error] || "AI could not read this workload.");
        return;
      }
      setRows(drafts(raw));
    } catch {
      setMessage("AI is unavailable or returned invalid data.");
    } finally {
      setBusy(false);
    }
  }
  function edit(i: number, k: keyof Line, value: string | number) {
    setRows(
      rows.map((row, j) =>
        i === j
          ? {
              values: { ...row.values, [k]: value },
              inferred: row.inferred.filter((key) => key !== k),
            }
          : row,
      ),
    );
  }
  function finish(append: boolean) {
    apply(
      rows.map((row) => lineSchema.parse(row.values)),
      append,
    );
    setRows([]);
    setText("");
    setMessage("");
  }
  const valid = rows.every((r) => lineSchema.safeParse(r.values).success);
  return (
    <div className="panel intake">
      <h2>
        <Sparkles />{" "}
        {preview ? "Try a two-workload example" : "Describe your workload"}
      </h2>
      <p>
        {preview
          ? "This preview runs in your browser. Review sample inputs or edit the calculator below. AI extraction and hosted reports are available in the server edition."
          : "Optional · Only the description goes to Google Gemini when you choose Extract. Leave out secrets and customer data."}
      </p>
      {!rows.length ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!preview) extract();
          }}
        >
          {!preview && (
            <textarea
              aria-label="Workload description"
              placeholder={exampleText}
              disabled={busy}
              value={text}
              maxLength={limit}
              onChange={(e) => setText(e.target.value)}
            />
          )}
          <div className="row">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setMessage("");
                setDemo(true);
                setRows(drafts(sample));
              }}
            >
              Try a sample review
            </button>
            {!preview && (
              <>
                <span>
                  {text.length} / {limit}
                </span>
                <button
                  className="primary"
                  disabled={busy || text.trim().length < 5}
                >
                  {busy ? "Extracting…" : "Extract with AI"}
                </button>
              </>
            )}
          </div>
          {message && (
            <p role="alert">
              {message} Your workloads are unchanged.{" "}
              <a href="#manual">Use the manual calculator ↓</a>
            </p>
          )}
        </form>
      ) : (
        <div>
          <h3>
            {demo ? "Sample review · no AI call" : "Review extracted workloads"}
          </h3>
          <p>{demo ? exampleText : text}</p>
          <p>
            Check every field. Inferred values are editable defaults. Your
            existing totals stay unchanged until you apply.
          </p>
          {rows.map(({ values, inferred }, i) => (
            <fieldset key={i}>
              <legend>Workload {i + 1}</legend>
              <div className="review">
                {fields.map((k) => (
                  <label key={k}>
                    {names[k]} {inferred.includes(k) && <b>Inferred</b>}
                    {k === "task" || k === "quality" || k === "model" ? (
                      <select
                        value={values[k]}
                        onChange={(e) => edit(i, k, e.target.value)}
                      >
                        {options[k].map((v) => (
                          <option key={v} value={v}>
                            {k === "model"
                              ? catalog.find((m) => m.name === v)?.provider +
                                " · " +
                                v
                              : v}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="number"
                        required
                        min={k === "batch" || k === "prefix" ? 0 : 1}
                        max={
                          k === "requests"
                            ? 1e12
                            : k === "batch" || k === "prefix"
                              ? 100
                              : 100000
                        }
                        value={Number.isNaN(values[k]) ? "" : values[k]}
                        onChange={(e) => edit(i, k, e.target.valueAsNumber)}
                      />
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {!valid && (
            <p role="alert">
              Enter whole numbers. Requests must be 1–1 trillion, tokens
              1–100,000 and percentages 0–100.
            </p>
          )}
          <div className="row">
            <button onClick={() => setRows([])}>Cancel</button>
            <button disabled={!valid} onClick={() => finish(true)}>
              Add to existing
            </button>
            <button
              className="primary"
              disabled={!valid}
              onClick={() => finish(false)}
            >
              Replace all & calculate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
