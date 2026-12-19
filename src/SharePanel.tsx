import { quote, display, isCurrency, type Currency } from "./currency";
import { useState } from "react";
import type { Scenario } from "./recommend";

async function post(path: string, data: unknown) {
  const response = await fetch("/api/reports" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await response.json();
  if (!response.ok) throw Error(body.error);
  return body;
}
export function SharePanel({
  lines,
  currency,
  saved,
  restore,
}: {
  currency: Currency;
  lines: Scenario[];
  saved: number;
  restore: (lines: Scenario[], code: Currency) => void;
}) {
  const { money } = display(quote(currency));
  const [draftCurrency, setDraftCurrency] = useState<Currency>("USD");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<{
    url: string;
    token: string;
    delivery: string;
  } | null>(null);
  const [draft, setDraft] = useState<Scenario[] | null>(null);
  const low = saved < 50,
    high = saved > 1000;
  return (
    <section className="share" id="reports">
      <small>REPORTS · 30 DAYS</small>
      <h2>
        {high
          ? "Review a Meterline commitment"
          : low
            ? saved <= 0
              ? "No savings at this quality level"
              : "Less than " + money(50) + " in monthly savings"
            : "Test the changes with your team"}
      </h2>
      <p>
        {high
          ? "Meterline’s modeled 20% commitment applies after other savings. Check your workload settings before committing to volume."
          : low
            ? "A migration may cost more than it saves. Keep your current setup under review."
            : "Use a representative workload to check quality before moving traffic."}
      </p>
      {high && <a href="#manual">Review commitment settings →</a>}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          setBusy(true);
          setNotice("");
          setResult(null);
          try {
            setResult(
              await post("", {
                lines,
                currency,
                ...Object.fromEntries(fields),
                alerts: fields.has("alerts"),
              }),
            );
          } catch (err) {
            setNotice((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="fields">
          <label>
            Email
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <label>
            Company (optional)
            <input name="company" maxLength={100} />
          </label>
          <label>
            Role (optional)
            <input name="role" maxLength={80} />
          </label>
          <label>
            Monthly spend (optional)
            <select name="band">
              <option value="">Choose a range</option>
              <option value="Under $500">Under {money(500)}</option>
              <option value="$500–$5,000">
                {money(500)}–{money(5000)}
              </option>
              <option value="Over $5,000">Over {money(5000)}</option>
            </select>
          </label>
        </div>
        {low && (
          <label className="check">
            <input name="alerts" type="checkbox" />
            Join the waitlist for price-drop alerts for this stack
          </label>
        )}
        <p>
          Creating a report saves your contact details privately and makes
          models, request volumes and savings visible to anyone with the link
          for 30 days. We’ll email the link if delivery is configured.
        </p>
        <button className="publish" disabled={busy}>
          {busy ? "Working…" : "Create shareable report"}
        </button>
      </form>
      {result && (
        <div role="status" className="receipt">
          <strong>
            {result.delivery === "accepted"
              ? "Email accepted for delivery."
              : result.delivery === "failed"
                ? "Email failed. Copy your link below."
                : "Email is off. Copy your link below."}
          </strong>
          <a href={result.url} target="_blank" rel="noreferrer">
            {result.url}
          </a>
          <button
            onClick={() =>
              navigator.clipboard.writeText(result.url).then(
                () => setNotice("Public link copied."),
                () => setNotice("Select the public URL and copy it manually."),
              )
            }
          >
            Copy public link
          </button>
          {/^http:\/\/(localhost|127\.0\.0\.1)/.test(result.url) && (
            <p>This preview link only works on this computer.</p>
          )}
          <details>
            <summary>Private recovery key</summary>
            <p>
              Save this key separately. Anyone with it can restore the original
              workloads.
            </p>
            <code>{result.token}</code>
          </details>
        </div>
      )}
      <details>
        <summary>Restore a private report</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const key = new FormData(e.currentTarget).get("key");
            setBusy(true);
            setNotice("");
            setDraft(null);
            try {
              const snapshot = await post("/private", key);
              setDraftCurrency(
                isCurrency(snapshot.currency) ? snapshot.currency : "USD",
              );
              setDraft(snapshot.lines);
            } catch (err) {
              setNotice((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Private recovery key
            <input
              type="password"
              autoComplete="off"
              name="key"
              required
              pattern="[a-f0-9]{64}"
              onChange={() => setDraft(null)}
            />
          </label>
          <button disabled={busy}>Check key</button>
        </form>
        {draft && (
          <button
            onClick={() => {
              restore(draft, draftCurrency);
              setDraft(null);
              setNotice("Workloads restored using current rates.");
              location.hash = "manual";
            }}
          >
            Replace current inputs with {draft.length} saved workloads
          </button>
        )}
      </details>
      <p role="status">{notice}</p>
    </section>
  );
}
