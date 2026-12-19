import {
  currencies,
  display,
  isCurrency,
  quote,
  type Currency,
} from "./currency";
import { SharePanel } from "./SharePanel";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  Plus,
  Trash2,
  RotateCcw,
  Moon,
  Sun,
  ChartNoAxesCombined,
  SlidersHorizontal,
  Copy,
  Check,
} from "lucide-react";
import {
  catalog,
  providers,
  lookup,
  qualities,
  tasks,
  sources,
} from "./catalog";
import { example, estimate } from "./engine";
import { report, type Scenario as Workload } from "./recommend";
import { labels } from "./tiers";
import "./style.css";
import { IntakePanel } from "./IntakePanel";

const preference = "tokenfold:currency";
const names = new Intl.DisplayNames(["en"], { type: "currency" });
function initialCurrency(): Currency {
  try {
    const value = localStorage.getItem(preference);
    if (isCurrency(value)) return value;
  } catch {}
  return "USD";
}
const demo = {
  ...example,
  model: "Claude Sonnet 5.5",
  requests: 120000,
  input: 8000,
  output: 600,
  prefix: 60,
  batch: 30,
};
const preview = import.meta.env.MODE === "preview";
const key = preview ? "tokenfold:preview:v2" : "tokenfold:v2";
function restore(): Workload[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(data) && data.length) {
      report(data);
      return data;
    }
    if (preview) return [demo];
    const old = JSON.parse(localStorage.getItem("tokenfold:v1") || "null");
    if (old) {
      const migrated = { ...example, ...old };
      estimate(migrated);
      return [migrated];
    }
  } catch {}
  return [demo];
}
function App() {
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const { money, price, difference, note } = display(quote(currency));
  useEffect(() => {
    try {
      localStorage.setItem(preference, currency);
    } catch {}
  }, [currency]);
  const [lines, setLines] = useState(restore);
  const [index, select] = useState(0);
  const [dark, toggle] = useState(false);
  const [persist, setPersist] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(lines));
    } catch {
      setPersist(false);
    }
  }, [lines]);
  const w = lines[index],
    m = lookup(w.model),
    s = report(lines),
    active = s.rows[index];
  const pct = (amount: number) => (s.current ? (amount / s.current) * 100 : 0);
  const update = (patch: Partial<Workload>) =>
    setLines(lines.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  function add(line: Workload) {
    setLines([...lines, line]);
    select(lines.length);
  }
  function remove() {
    setLines(lines.filter((_, i) => i !== index));
    select(Math.max(index - 1, 0));
  }
  function field(name: "input" | "output" | "requests", title: string) {
    const max = name === "requests" ? 1e12 : 100000;
    return (
      <label>
        {title}
        <input
          type="number"
          min="0"
          max={max}
          value={w[name] || ""}
          placeholder="0"
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isSafeInteger(n) && n >= 0 && n <= max)
              update({ [name]: n });
          }}
        />
      </label>
    );
  }
  function menu(
    title: string,
    value: string,
    choices: string[],
    change: (str: string) => void,
  ) {
    return (
      <label>
        {title}
        <select value={value} onChange={(e) => change(e.target.value)}>
          {choices.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    );
  }
  function slider(name: "batch" | "prefix", title: string) {
    return (
      <label className="slider">
        <span className="row">
          {title}
          <b>{w[name]}%</b>
        </span>
        <input
          type="range"
          value={w[name]}
          onChange={(e) => update({ [name]: +e.target.value })}
        />
      </label>
    );
  }
  const bars: [string, number, string][] = [
    ["Model change", s.switching, "#f5b37d"],
    ["Routing", s.routing, "#88bfff"],
    ["Batch processing", s.batching, "#bdf779"],
    ["Prompt caching", s.caching, "#69dacc"],
    ["Commitment", s.commitment, "#c2b2ff"],
  ];
  return (
    <div className={dark ? "site night" : "site"}>
      <main>
        <header>
          <strong className="brand">
            <svg viewBox="0 0 40 40" width="38" aria-hidden="true">
              <path fill="currentColor" d="M1 4h38l-7 10H20L8 32V14H1z" />
              <path fill="#27b68a" d="M12 36l13-19h12L24 36z" />
            </svg>
            Tokenfold
          </strong>
          <nav>
            <a href="#method">How it works</a>
            <a href="#rates">Pricing sources</a>
            <select
              className="currency"
              aria-label="Display currency"
              title={"Display currency · " + names.of(currency)}
              value={currency}
              onChange={(e) => {
                if (isCurrency(e.target.value)) setCurrency(e.target.value);
              }}
            >
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c === currency ? c : c + " · " + names.of(c)}
                </option>
              ))}
            </select>
            <button
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={() => toggle(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </nav>
        </header>
        <section>
          <small>
            <i /> LLM COST OPTIMIZER
          </small>
          <h1>
            Spend less on <span>every token.</span>
          </h1>
          <p>
            Compare models for your task and see when splitting traffic pays
            off.
          </p>
        </section>
        <IntakePanel
          apply={(values, append) => {
            const next = values.map((v) => ({ ...v, committed: false }));
            setLines(append ? [...lines, ...next] : next);
            select(append ? lines.length : 0);
          }}
        />
        <article id="manual">
          <div className="editor panel">
            <div className="row">
              <h2>
                <SlidersHorizontal /> Workloads
              </h2>
              <button
                className="add"
                onClick={() =>
                  add({ ...demo, requests: 0, prefix: 0, batch: 0 })
                }
              >
                <Plus /> Add workload
              </button>
            </div>
            <div className="tabs">
              {lines.map((l, i) => (
                <button
                  key={i}
                  aria-pressed={i === index}
                  onClick={() => select(i)}
                >
                  {i + 1} · {l.task}
                </button>
              ))}
            </div>
            <div className="pair">
              {menu("Provider", m.provider, providers, (p) =>
                update({ model: catalog.find((r) => r.provider === p)!.name }),
              )}
              {menu(
                "Model",
                w.model,
                catalog
                  .filter((r) => r.provider === m.provider)
                  .map((r) => r.name),
                (model) => update({ model }),
              )}
              {menu("Task type", w.task, tasks, (task) =>
                update({ task, easy: undefined }),
              )}
              {menu("Quality requirement", w.quality, qualities, (quality) =>
                update({ quality }),
              )}
            </div>
            <div className="trio">
              {field("requests", "Requests / mo")}
              {field("input", "Input tokens")}
              {field("output", "Output tokens")}
            </div>
            <p>Average tokens per request, up to 100k each.</p>
            {slider("prefix", "Repeated input prefix")}
            {slider("batch", "Requests that can wait 24 hours")}
            {active.floor !== 3 && (
              <label className="slider">
                <span className="row">
                  Easy requests for routing <b>{active.easy}%</b>
                </span>
                <input
                  type="range"
                  max="99"
                  value={active.easy}
                  onChange={(e) => update({ easy: +e.target.value })}
                />
                <p>
                  {w.easy === undefined ? "Task estimate. " : ""}Only include
                  requests you can identify before dispatch. Set to zero to
                  disable.
                </p>
              </label>
            )}
            {!m.batch && (
              <p>No verified batch discount for the current model.</p>
            )}
            {m.hit === null && <p>Cache credit excluded for this model.</p>}
            {m.provider === "DeepSeek" && (
              <p>
                Peak hours are 01:00–04:00 and 06:00–10:00 UTC on weekdays
                excluding Chinese holidays. Split mixed traffic into two
                workloads.
              </p>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={w.committed}
                onChange={(e) => update({ committed: e.target.checked })}
              />
              Apply Meterline’s hypothetical 20% discount
            </label>
            <div className="row actions">
              <button onClick={() => add({ ...w })}>
                <Copy /> Duplicate
              </button>
              {lines.length > 1 && (
                <button onClick={remove}>
                  <Trash2 /> Remove
                </button>
              )}
              <button onClick={() => update(demo)}>
                <RotateCcw /> Load example
              </button>
            </div>
            {!persist && (
              <p>Browser storage unavailable. Changes last until reload.</p>
            )}
          </div>
          <div className="summary">
            <div className="panel dark" aria-live="polite">
              <div className="row">
                <small>
                  {s.saved < 0 ? "EXTRA ANNUAL COST" : "ANNUAL SAVINGS"}
                </small>
                <ChartNoAxesCombined />
              </div>
              <div className="fx-note">{note}</div>
              <div className="total">{money(Math.abs(s.annual))}</div>
              <em>
                {s.saved < 0 ? "↑" : "↓"} {Math.abs(pct(s.saved)).toFixed(1)}%{" "}
                {s.saved < 0 ? "higher" : "lower"} spend
              </em>
              <div className="compare">
                <div>
                  Current / mo<strong>{money(s.current)}</strong>
                </div>
                <div>
                  Optimized / mo<strong>{money(s.monthly)}</strong>
                </div>
              </div>
              <div className="bar">
                {bars.map(([label, v, color]) => (
                  <div
                    key={label}
                    style={{
                      width:
                        (Math.max(0, v) /
                          Math.max(
                            1,
                            bars.reduce(
                              (n, [, val]) => n + Math.max(0, val),
                              0,
                            ),
                            s.current,
                          )) *
                          100 +
                        "%",
                      background: color,
                    }}
                  />
                ))}
              </div>
              {bars.map(([label, v, color]) => (
                <div className="row item" key={label}>
                  <span>
                    <i style={{ background: color }} />
                    {label}
                  </span>
                  {money(v)}
                </div>
              ))}
              <div className="row final">
                {s.saved < 0 ? "Extra monthly cost" : "Monthly savings"}
                <strong>{money(Math.abs(s.saved))}</strong>
              </div>
            </div>
            <div className="panel list">
              <h2>Monthly breakdown</h2>
              {lines.map((l, i) => (
                <button key={i} className="row" onClick={() => select(i)}>
                  <span>
                    {i + 1} · {l.model}
                  </span>
                  {money(s.rows[i].best.monthly)}
                </button>
              ))}
              <p>
                {s.saved < 0
                  ? "The selected quality floor requires a more expensive setup."
                  : s.saved < 50
                    ? "Little room to save here. Check the effort before changing your setup."
                    : "Validate quality and cache hits on a sample before migrating."}
              </p>
              <a className="report-jump" href="#reports">
                {preview
                  ? "Save this estimate"
                  : s.saved > 1000
                    ? "Explore Meterline’s 20% commitment"
                    : s.saved < 50
                      ? "Join the price-drop waitlist"
                      : "Share your estimate"}{" "}
                →
              </a>
            </div>
          </div>
        </article>
        <div className="plans">
          <h2>Recommendations by workload</h2>
          <p>
            Estimated monthly costs after discounts. Grades reflect provider
            documentation and judgment. Test on your own examples.
          </p>
          {s.rows.map(
            ({ best, route, options, count, current, floor, base }, i) => {
              const line = lines[i];
              const reason =
                current.level < floor
                  ? "Your current model falls below the requested grade."
                  : best.kind === "route"
                    ? "The split costs less than any qualifying full switch."
                    : best.kind === "keep"
                      ? "No qualifying alternative costs less after discounts."
                      : "This model meets your grade at the lowest estimated cost.";
              return (
                <div key={i} className="panel plan">
                  <small>
                    {i + 1} / {line.task.toUpperCase()} · {labels[floor]} OR
                    BETTER
                  </small>
                  <div className="row">
                    <h2>
                      {best.kind === "route"
                        ? "Route easy requests to "
                        : best.kind === "keep"
                          ? "Keep "
                          : "Switch to "}
                      {best.model}
                    </h2>
                    <b>
                      {best.saved < 0 ? "Extra cost " : "Save "}
                      {money(Math.abs(best.saved))} / mo
                    </b>
                  </div>
                  <p>
                    {line.model} ({current.label}) · {money(best.current)} →{" "}
                    {money(best.monthly)}. {reason}
                  </p>
                  <div className="options">
                    {options.map((o) => (
                      <div key={o.model}>
                        <small>
                          {o.label} · {o.provider}
                        </small>
                        <h3>{o.model}</h3>
                        <strong>{money(o.cost.monthly)} / mo</strong>
                        <small>
                          {money(o.cost.monthly) === money(base.current)
                            ? "Same as current bill"
                            : difference(base.current, o.cost.monthly) +
                              (o.cost.monthly < base.current
                                ? " less"
                                : " more") +
                              " per month vs. current bill"}
                        </small>
                        <details>
                          <summary>Monthly calculation</summary>
                          <dl>
                            <dt>Model list cost</dt>
                            <dd>{money(o.cost.current)}</dd>
                            <dt>Batch savings</dt>
                            <dd>{money(o.cost.batching)}</dd>
                            <dt>Cache savings</dt>
                            <dd>{money(o.cost.caching)}</dd>
                            <dt>Commitment savings</dt>
                            <dd>{money(o.cost.commitment)}</dd>
                          </dl>
                        </details>
                        <p>{o.note}</p>
                        <a href={o.url} target="_blank" rel="noreferrer">
                          Evidence <ArrowUpRight />
                        </a>
                      </div>
                    ))}
                  </div>
                  <p>
                    Keeping {line.model} with discounts costs{" "}
                    {money(base.monthly)}.{" "}
                    {route ? (
                      <>
                        {count.toLocaleString("en-US")} easy requests on{" "}
                        {route.model} and{" "}
                        {(line.requests - count).toLocaleString("en-US")} on{" "}
                        {line.model} would cost {money(route.monthly)}.
                      </>
                    ) : floor === 3 ? (
                      "Frontier quality rules out basic routes."
                    ) : current.level < floor ? (
                      "Routing would retain a model below your grade."
                    ) : (
                      "No cheaper basic route for this split."
                    )}
                  </p>
                </div>
              );
            },
          )}
        </div>
        {preview ? (
          <section id="reports" className="share">
            <small>CALCULATOR PREVIEW</small>
            <h2>
              {s.saved > 1000
                ? "Review your Meterline commitment"
                : s.saved < 50
                  ? "Check migration costs before switching"
                  : "Compare your results with your team"}
            </h2>
            <p>
              Save a local PDF of this estimate. Review the workload details
              before sharing. Hosted reports, email and AI extraction require
              the server edition.
            </p>
            <button className="publish" onClick={() => window.print()}>
              Print or save PDF
            </button>
            <a href="https://github.com/Anshtanwar8882/tokenfold">
              Open the full project on GitHub →
            </a>
          </section>
        ) : (
          <SharePanel
            lines={lines}
            currency={currency}
            saved={s.saved}
            restore={(values, code) => {
              setCurrency(code);
              setLines(values);
              select(0);
            }}
          />
        )}
        <footer>
          <div id="method">
            <h2>How it works</h2>
            <p>
              Start with uncached paid text tokens. Eligible deferred requests
              cost half price. For the rest, assume one cache write per ten
              requests and hits on the remaining repeated tokens. Only enable
              the prefix for eligible prompts reused within the cache window.
              The optional discount applies last.
            </p>
            <p>
              Rank three full-workload options by net cost. For easy requests
              only, compare a basic model with the rest on the original model.
              Defaults assume tagging is easier to separate than multi-step
              work. A negative model change means added cost. Excludes router
              fees, retries, tools, storage and taxes.
            </p>
          </div>
          <div id="rates">
            <h2>Pricing sources</h2>
            <p>{currency} per million text tokens · 15 Dec 2026</p>
            <p>
              {m.name} · {price(m.input)} in / {price(m.output)} out
            </p>
            {currency !== "USD" && (
              <a
                href="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"
                target="_blank"
                rel="noreferrer"
              >
                {note} · Reference rate <ArrowUpRight />
              </a>
            )}
            {providers.map((p) => (
              <a key={p} href={sources[p]} target="_blank" rel="noreferrer">
                {p}
                <ArrowUpRight />
              </a>
            ))}
            <p>
              <Check /> No account required. Manual inputs stay local until you
              create a report.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
