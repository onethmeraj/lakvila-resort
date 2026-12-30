/**
 * Uses the running site the way a visitor would and reports what did not work.
 *   node scripts/interactions.mjs [screenshot-folder]
 */
import { chromium } from "playwright-core";
const base = process.env.BASE ?? "http://localhost:3210";
const out = process.argv[2];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
let failed = 0;
const check = (name, ok, note = "") => {
  if (!ok) failed++;
  console.log(ok ? "pass" : "FAIL", name, note);
};
const open = async (options) => {
  const context = await browser.newContext(options);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (m) => m.type() === "error" && page.errors.push(m.text().slice(0, 200)));
  page.on("pageerror", (e) => page.errors.push(String(e).slice(0, 200)));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stage-canvas.is-ready", { timeout: 40000 });
  await page.waitForTimeout(2800);
  return page;
};

const laptop = async () => {
  const page = await open({ viewport: { width: 1440, height: 900 } });
  check("the welcome tells the time at the house", /It is \d+\.\d\d (am|pm) here/.test(await page.textContent(".hello-time")));
  // Tap along the lawn until the bird answers.
  for (let x = 1320; x <= 1430 && !(await page.locator(".stage[data-bird]").count()); x += 20) {
    await page.mouse.click(x, 605);
    await page.waitForTimeout(80);
  }
  check("peacock answers a tap", (await page.locator(".stage[data-bird]").count()) === 1);
  await page.waitForTimeout(1500);
  if (out) await page.screenshot({ path: `${out}/peacock.png` });
  const before = await page.locator(".stage-canvas").screenshot();
  await page.mouse.move(800, 600);
  await page.mouse.down();
  await page.mouse.move(560, 610, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(1000);
  if (out) await page.screenshot({ path: `${out}/orbit.png` });
  check("dragging turns the house", Buffer.compare(before, await page.locator(".stage-canvas").screenshot()) !== 0);
  for (const [n, words] of [[1, "come up"], [2, "take any"], [3, "stay up"]]) {
    await page.evaluate((y) => scrollTo({ top: y * innerHeight, behavior: "instant" }), n);
    await page.waitForTimeout(700);
    const shown = await page.locator('.stage [data-on="true"]').allTextContents();
    check(`stop ${n} says one thing`, shown.length === 1 && shown[0].includes(words), shown.join(" | "));
  }

  await page.locator("#rooms").scrollIntoViewIfNeeded();
  const photo = () => page.textContent('.reel li[data-active="true"] h3');
  const first = await photo();
  await page.click('button[aria-label="Next photo"]');
  await page.waitForTimeout(1000);
  const second = await photo();
  check("next photo", second !== first, `${first} > ${second}`);
  await page.locator(".reel").scrollIntoViewIfNeeded();
  const reel = await page.locator(".reel").boundingBox();
  await page.mouse.move(1000, reel.y + 200);
  await page.mouse.down();
  await page.mouse.move(420, reel.y + 200, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
  check("dragging moves the photos", (await photo()) !== second, await photo());

  await page.evaluate(() => document.querySelector(".visit-map").scrollIntoView({ block: "start", behavior: "instant" }));
  await page.locator(".visit-near button", { hasText: "Sithulpavva" }).click();
  await page.waitForTimeout(2200);
  check("choosing a place draws the road", (await page.locator(".map-route").count()) === 1);
  if (out) await page.screenshot({ path: `${out}/route.png` });
  const seen = await page.evaluate(() => {
    const m = document.querySelector(".map").getBoundingClientRect();
    return [".pin-home", '.pin[aria-pressed="true"]'].every((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.left > m.left + 380 && r.left < m.right && r.top > m.top && r.top < m.bottom; });
  });
  check("house and place are both in view", seen);
  await page.click(".visit-reset");
  await page.waitForTimeout(1300);
  await page.locator('.pin[aria-label^="Sella"] .pin-mark').click();
  await page.waitForTimeout(1300);
  check("a pin opens its place in the list", /Sella/.test(await page.textContent('.visit-near li[data-active="true"]')));
  await page.click(".visit-reset");
  check("back to the whole map", (await page.locator(".map-route").count()) === 0);

  await page.locator(".door-groups button", { hasText: "temple group" }).click();
  await page.click('button[aria-label="One more person"]');
  check("one pair of slippers for each person", (await page.locator(".pair").count()) === 13);
  await page.waitForTimeout(900);
  if (out) await page.screenshot({ path: `${out}/slippers.png` });
  await page.fill('input[type="date"]', "2027-01-15");
  await page.getByRole("button", { name: "That day" }).click();
  await page.getByRole("button", { name: "3 nights" }).first().click();
  await page.getByRole("button", { name: "a quiet break" }).click();
  await page.fill('.talk input[type="text"]', "Nimal");
  await page.getByRole("button", { name: "That is me" }).click();
  await page.waitForTimeout(700);
  if (out) await page.locator(".talk").screenshot({ path: `${out}/done.png` });
  await page.locator(".talk-said button", { hasText: "3 nights" }).click();
  await page.getByRole("button", { name: "4 nights" }).first().click();
  check("changing one answer returns to the message", (await page.locator(".letter").count()) === 1);
  await page.getByRole("button", { name: "Copy the message" }).click();
  await page.waitForTimeout(200);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  check("copied message is complete", /pilgrims of 13/.test(copied) && /15 January 2027/.test(copied) && /4 nights/.test(copied) && /Nimal/.test(copied));
  const mail = await page.locator(".letter-send a").first().getAttribute("href");
  check("email link", mail.startsWith("mailto:lakvilaresort@gmail.com?subject=") && mail.includes("Nimal"));
  const dead = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.querySelector(a.getAttribute("href"))).map((a) => a.textContent));
  check("no dead links", dead.length === 0, dead.join());
  check("one main heading", (await page.locator("h1").count()) === 1);
  check("no browser errors", page.errors.length === 0, page.errors.join(" | "));
};

const phone = async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.click(".menu-button");
  await page.waitForTimeout(300);
  if (out) await page.screenshot({ path: `${out}/menu.png` });
  await page.locator(".mobile-nav a", { hasText: "Rooms" }).click();
  await page.waitForTimeout(1500);
  check("phone menu closes and goes to the rooms", (await page.locator(".mobile-nav").count()) === 0 && Math.abs(await page.evaluate(() => document.querySelector("#rooms").getBoundingClientRect().top)) < 120);
  await page.locator(".visit-near ul").scrollIntoViewIfNeeded();
  await page.evaluate(() => { const u = document.querySelector(".visit-near ul"); u.scrollTo({ left: u.children[3].offsetLeft - 40, behavior: "smooth" }); });
  await page.waitForTimeout(2200);
  check("phone: swiping the cards moves the map", (await page.locator(".pin[aria-pressed='true']").getAttribute("aria-label").catch(() => "")).startsWith("Sella"));
  if (out) await page.screenshot({ path: `${out}/phonemap.png` });
  const small = await page.evaluate(() => [...document.querySelectorAll("button, a.btn, select, input")].map((e) => [e.getAttribute("aria-label") || e.textContent.trim(), Math.round((e.classList.contains("pin") ? e.querySelector(".pin-mark") : e).getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 40).map(String));
  check("tap targets are large enough", small.length === 0, small.join(" | "));
  check("phone: no browser errors", page.errors.length === 0, page.errors.join(" | "));
};

const calm = async () => {
  const page = await open({ viewport: { width: 1024, height: 768 }, reducedMotion: "reduce" });
  check("works with reduced motion", (await page.locator(".stage-canvas.is-ready").count()) === 1 && page.errors.length === 0, page.errors.join(" | "));
};

await Promise.all([laptop, phone, calm].map((t) => t().catch((e) => check(t.name, false, String(e).slice(0, 300)))));
await browser.close();
process.exit(failed ? 1 : 0);
