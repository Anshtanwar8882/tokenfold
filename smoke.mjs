import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:4293";
const server = spawn(process.execPath, ["server/start.ts"], {
  env: {
    ...process.env,
    PORT: "4293",
    HOST: "127.0.0.1",
    PUBLIC_ORIGIN: origin,
    REPORT_PATH: ":memory:",
    LEDGER_PATH: ":memory:",
    GEMINI_API_KEY: "",
    RESEND_API_KEY: "",
    BREVO_API_KEY: "",
    TOKENFOLD_DATA_DIR: "nonexistent-smoke-data-directory",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data", { signal: AbortSignal.timeout(12000) });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const viewport = { width: 375, height: 812 };
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  const home = await page.goto(origin);
  assert.equal(home.headers()["cache-control"], "no-cache");
  const script = await page
    .locator('script[type="module"][src]')
    .first()
    .getAttribute("src");
  const asset = new URL(script, origin);
  const compressed = await fetch(asset, {
    headers: { "Accept-Encoding": "gzip" },
  });
  const plain = await fetch(asset, {
    headers: { "Accept-Encoding": "gzip;q=0, identity" },
  });
  assert.equal(compressed.headers.get("content-encoding"), "gzip");
  assert.match(compressed.headers.get("cache-control"), /immutable/);
  assert.equal(plain.headers.get("content-encoding"), null);
  assert.equal(await compressed.text(), await plain.text());
  await page.getByText("Try a sample review").click();
  await page.getByText("Replace all & calculate").click();
  const requests = page.locator(".trio input").first();
  await requests.fill("80000");
  assert.match(await page.locator(".final").innerText(), /\$7\.34/);
  const picker = page.getByRole("combobox", { name: "Display currency" });
  await picker.selectOption("INR");
  const localTotal = await page.locator(".final strong").innerText();
  assert.match(localTotal, /₹/);
  await page.reload();
  assert.equal(await picker.inputValue(), "INR");
  assert.equal(await requests.inputValue(), "80000");
  await page.fill("input[name=email]", "smoke@example.org");
  await page.click(".publish");
  const publicUrl = await page.locator(".receipt a").getAttribute("href");
  assert.equal(new URL(publicUrl).origin, origin);
  const key = await page.locator(".receipt code").textContent();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    viewport.width,
  );
  await picker.selectOption("JPY");
  await requests.fill("90000");
  await page.getByText("Restore a private report").click();
  await page.fill("input[name=key]", key);
  await page.getByText("Check key").click();
  await page.getByText(/Replace current inputs/).click();
  assert.equal(await requests.inputValue(), "80000");
  assert.equal(await picker.inputValue(), "INR");
  const guest = await browser.newPage({ viewport });
  const response = await guest.goto(publicUrl);
  assert.equal(response.status(), 200);
  const html = await guest.content();
  assert.ok(!html.includes(key) && !html.includes("smoke@example.org"));
  assert.ok((await guest.title()).includes(localTotal));
  assert.equal(
    await guest.evaluate(() => document.documentElement.scrollWidth),
    viewport.width,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Mobile estimate, persistence, private recovery and independent public view passed.",
  );
} finally {
  server.kill();
  await browser?.close();
}
