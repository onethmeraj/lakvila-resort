/**
 * Takes screenshots of the running site so the result can be looked at.
 *   node scripts/shots.mjs <out-folder> <name:width:height:scroll> ...
 * scroll is a number of screens (0, 1, 2.5) or a #section.
 * Uses the Chrome already on this computer. Reports browser errors and sideways scroll.
 */
import { chromium } from "playwright-core";
const [out, ...jobs] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3210";
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const run = async (job) => {
  const [name, w, h, scroll]  = job.split(":");
  const width = Number(w);
  const page = await browser.newPage({ viewport: { width, height: Number(h) }, hasTouch: width < 820, isMobile: width < 820 });
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => problems.push(String(e).slice(0, 300)));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stage-canvas.is-ready", { timeout: 40000 }).catch(() => problems.push("3D scene did not start"));
  await page.evaluate((s) => {
    const y = /^[#.]/.test(s) ? document.querySelector(s.split("+")[0]).getBoundingClientRect().top + scrollY + Number(s.split("+")[1] ?? 0) * innerHeight : Number(s) * innerHeight;
    scrollTo({ top: y, behavior: "instant" });
  }, scroll);
  await page.waitForTimeout(2600);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(name, wide > 1 ? `SIDEWAYS ${wide}px` : "ok", problems.length ? problems : "");
  await page.close();
};
// Two at a time: enough to be quick, few enough that the graphics card keeps up.
const queue = [...jobs];
await Promise.all([0, 1].map(async () => {
  while (queue.length) {
    const job = queue.shift();
    await run(job).catch((e) => console.log(job, "FAILED", String(e).slice(0, 200)));
  }
}));
await browser.close();
