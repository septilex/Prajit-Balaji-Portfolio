/** Optional local Chrome regression suite. No browser dependency is added to the app.
 * Set PLAYWRIGHT_MODULE to an existing playwright/index.mjs, or install Playwright
 * in your test environment. Start the app, then run node --test this file.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { mkdir } from "node:fs/promises";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const baseURL = process.env.PORTFOLIO_TEST_URL || "http://localhost:3000";
const output = "scratch/mobile-qa";
let browser;
before(async () => { await mkdir(output, { recursive: true }); browser = await chromium.launch({ channel: "chrome", headless: true }); });
after(async () => { await browser?.close(); });

const sizes = [[360,800],[375,812],[390,844],[402,874],[440,956],[768,1024],[1024,1366],[1280,800],[1440,900],[1920,1080]];
for (const [width, height] of sizes) {
  test(`presentation, content and overflow at ${width} × ${height}`, async () => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 1200, reducedMotion: "reduce" });
    // Record every canvas context type requested, so WebGL use is detectable even
    // though production chunk file names are content hashes.
    await page.addInitScript(() => {
      window.__contexts = [];
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { window.__contexts.push(type); return getContext.call(this, type, ...rest); };
    });
    try {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(baseURL, { waitUntil: "domcontentloaded" });
      await page.locator("#hero").waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator("main").count(), 1);
      assert.equal(await page.locator('[data-experience="mobile"]').count(), width < 1200 ? 1 : 0);
      if (width < 1200) {
        // globals.css clips horizontal overflow on <body>, which would make the
        // scrollWidth check below always pass. Lift the clip so real overflow fails.
        await page.addStyleTag({ content: "html, body, main, [data-experience] { overflow-x: visible !important; }" });
        for (const id of ["hero","about","education","experience","stack","projects","github","credentials","journey","contact"]) {
          await page.locator(`#${id}`).evaluate(element => element.scrollIntoView({ behavior: "instant" }));
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${id} page overflow`);
          const clipped = await page.locator(`#${id} h1, #${id} h2, #${id} h3`).evaluateAll(elements => elements.filter(element => element.scrollWidth > element.clientWidth + 1).map(element => element.textContent));
          assert.deepEqual(clipped, [], `${id} clipped headings`);
        }
        assert.equal(await page.locator("#projects article").count(), 6);
        assert.equal(await page.locator("#credentials article").count(), 5);
        assert.equal(await page.locator("#journey li").count(), 4);
        assert.equal(await page.locator("canvas").count(), 1);
        const desktopRequests = await page.evaluate(() => performance.getEntriesByType("resource").map(entry => entry.name).filter(url => /DesktopPortfolio|GithubGraph3D|ProjectWheel3D|three_fiber|genie/.test(url)));
        assert.deepEqual(desktopRequests, []);
        assert.deepEqual(await page.evaluate(() => window.__contexts.filter(type => /webgl/i.test(type))), [], "no WebGL context on mobile");
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${output}/verified-${width}-hero.png` });
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  });
}

test("navigation, focus, project controls, expertise, certificates, contact and resizing", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await page.goto(baseURL);
    const menu = page.getByRole("button", { name: "Open navigation", exact: true });
    await menu.click();
    await page.locator("dialog:modal").waitFor();
    await page.keyboard.press("Shift+Tab");
    assert.ok(await page.evaluate(() => !!document.activeElement.closest("dialog")));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    assert.ok(await menu.evaluate(element => element === document.activeElement));
    await menu.click();
    await page.getByRole("link", { name: "Selected work", exact: true }).click();
    await page.waitForTimeout(1000);
    assert.equal(new URL(page.url()).hash, "#projects");
    assert.ok(await page.locator("#projects").evaluate(element => element.getBoundingClientRect().top >= 64));
    await page.getByRole("button", { name: "Next project", exact: true }).click();
    await page.waitForTimeout(700);
    assert.equal(await page.getByRole("button", { name: "Show CARDIOVANTA", exact: true }).getAttribute("aria-current"), "true");
    const track = page.getByLabel("Swipe or use left and right arrow keys to explore projects");
    await track.focus(); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(650);
    assert.equal(await page.getByRole("button", { name: "Show VELARI", exact: true }).getAttribute("aria-current"), "true");
    for (const label of ["AI & Intelligent Systems","Frontend Engineering","Backend & Infrastructure","UI/UX & Creative Engineering"]) {
      await page.getByRole("tab", { name: label, exact: true }).click();
      assert.equal(await page.locator('[role="tabpanel"] article').count(), 6);
      assert.ok(await page.locator('[role="tabpanel"] article svg, [role="tabpanel"] article img').count() >= 6);
    }
    const preview = page.getByRole("button", { name: "Enlarge Google AI Professional Certificate", exact: true });
    await preview.click(); await page.locator("dialog:modal").waitFor(); await page.waitForTimeout(300);
    await page.screenshot({ path: `${output}/verified-certificate-preview.png` });
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    assert.ok(await page.getByLabel("Enlarged certificate; scroll to explore").evaluate(element => element.scrollWidth > element.clientWidth));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    assert.ok(await preview.evaluate(element => element === document.activeElement));
    await page.getByRole("button", { name: "Send message", exact: true }).click();
    assert.equal(await page.locator('[aria-invalid="true"]').count(), 3);
    assert.ok(await page.locator("#mobile-name").evaluate(element => element === document.activeElement));
    // Real inquiries must never be delivered by this test.
    await page.route("https://api.web3forms.com/submit", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true }) }));
    await page.locator("#mobile-name").fill("Portfolio QA");
    await page.locator("#mobile-email").fill("qa@example.com");
    await page.locator("#mobile-message").fill("Intercepted automated validation; never deliver.");
    await page.getByRole("button", { name: "Send message", exact: true }).click();
    await page.waitForTimeout(500);
    assert.ok(await page.getByRole("alert").count() || await page.getByText("Message sent.", { exact: true }).count());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-experience="mobile"]').waitFor({ state: "detached" });
    await page.locator("#hero").waitFor();
    assert.equal(await page.locator("main").count(), 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-experience="mobile"]').waitFor();
    assert.equal(await page.locator("main").count(), 1);
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), "hidden");
  } finally { await page.close(); }
});
