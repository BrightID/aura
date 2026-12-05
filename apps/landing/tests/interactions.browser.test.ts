import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The landing page's interactions, driven in headless Chrome. They run only
// when LANDING_PREVIEW_URL names a served build of this app and Chrome is
// installed (CHROME_PATH, or google-chrome-stable on PATH):
//   bun run build && bunx vite preview --port 4173 &
//   LANDING_PREVIEW_URL=http://localhost:4173/ bun test tests/interactions.browser.test.ts
const url = process.env.LANDING_PREVIEW_URL;
const chromePath = process.env.CHROME_PATH ?? "google-chrome-stable";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.skipIf(!url)("landing interactions", () => {
  let chrome: ChildProcess;
  let ws: WebSocket;
  let id = 0;
  const pending = new Map<number, (result: any) => void>();
  const send = (method: string, params: object = {}) =>
    new Promise<any>((resolve) => {
      pending.set(++id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ev = async (expression: string) =>
    (
      await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      })
    ).result.value;
  const open = async (path: string, width: number, height: number) => {
    const mobile = width < 500;
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
    await send("Emulation.setTouchEmulationEnabled", {
      enabled: mobile,
      maxTouchPoints: mobile ? 5 : 0,
    });
    await send("Emulation.setEmulatedMedia", { features: [] });
    await send("Page.navigate", { url: new URL(path, url).href });
    await sleep(1500);
  };

  beforeAll(async () => {
    const profile = mkdtempSync(join(tmpdir(), "landing-chrome-"));
    chrome = spawn(
      chromePath,
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--remote-debugging-port=0",
        `--user-data-dir=${profile}`,
        "about:blank",
      ],
      { stdio: "ignore" },
    );
    const portFile = join(profile, "DevToolsActivePort");
    for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
    const port = readFileSync(portFile, "utf8").split("\n")[0];
    let target: { type: string; webSocketDebuggerUrl: string } | undefined;
    for (let i = 0; i < 50 && !target; i++) {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      target = list.find((t: { type: string }) => t.type === "page");
      if (!target) await sleep(100);
    }
    ws = new WebSocket(target!.webSocketDebuggerUrl);
    await new Promise((resolve) => (ws.onopen = resolve));
    ws.onmessage = (message) => {
      const data = JSON.parse(String(message.data));
      pending.get(data.id)?.(data.result);
      pending.delete(data.id);
    };
  });

  afterAll(() => {
    ws?.close();
    chrome?.kill();
  });

  test("printing the page shows content that never scrolled into view", async () => {
    await open("/", 1440, 900);
    await send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(300);
    const hidden = await ev(
      `[...document.querySelectorAll('[data-reveal]')].filter((e) => getComputedStyle(e).opacity === '0').length`,
    );
    expect(hidden).toBe(0);
  }, 20_000);

  test("a scroll that starts on a wallet does not light the wallets", async () => {
    await open("/", 390, 844);
    await ev(
      `document.querySelector('.vote-grid').scrollIntoView({ block: 'center' })`,
    );
    await sleep(800);
    const tile = await ev(
      `(() => { const r = document.querySelector('.vote-tile').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`,
    );
    const touch = (type: string, y = tile.y) =>
      send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: tile.x, y }],
      });
    await touch("touchStart");
    for (let i = 1; i <= 10; i++) {
      await touch("touchMove", tile.y - i * 25);
      await sleep(16);
    }
    await touch("touchEnd");
    await sleep(600);
    expect(
      await ev(`document.querySelectorAll('.vote-tile.is-same').length`),
    ).toBe(0);
  }, 20_000);

  test("a tap on a wallet lights all of that person’s wallets", async () => {
    await open("/", 390, 844);
    await ev(
      `document.querySelector('.vote-grid').scrollIntoView({ block: 'center' })`,
    );
    await sleep(800);
    const tile = await ev(
      `(() => { const r = document.querySelector('.vote-tile').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`,
    );
    await send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [tile],
    });
    await send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await sleep(600);
    expect(
      await ev(`document.querySelectorAll('.vote-tile.is-same').length`),
    ).toBe(7);
  }, 20_000);

  test("the 404 page highlights no section link after leaving the home page", async () => {
    await open("/nope", 1440, 900);
    await ev(`document.querySelector('.wordmark').click()`);
    await sleep(1000);
    await ev(`document.getElementById('faq').scrollIntoView()`);
    await sleep(800);
    await ev("history.back()");
    await sleep(800);
    expect(await ev("location.pathname")).toBe("/nope");
    expect(
      await ev(
        `document.querySelector('.desktop-nav [aria-current]')?.textContent ?? null`,
      ),
    ).toBeNull();
  }, 20_000);
  test("toggling the vote back mid-animation moves the wallets on from where they are", async () => {
    await open("/", 1440, 900);
    await ev(
      `document.querySelector('.vote-demo').scrollIntoView({ block: 'center' })`,
    );
    await sleep(800);
    const toggle = (n: number) =>
      `document.querySelectorAll('.toggle button')[${n}].click()`;
    await ev(toggle(1));
    await sleep(2000);
    await ev(toggle(0));
    await sleep(200);
    // The second click came mid-move. Click again and measure each wallet
    // just before and just after, in one script so no frame passes between
    // them: a wallet that moved more than 3px jumped instead of moving on.
    const jump = await ev(`(() => {
      const tiles = [...document.querySelectorAll('.vote-tile')];
      const at = () => tiles.map((t) => t.getBoundingClientRect());
      const before = at();
      ${toggle(1)};
      const after = at();
      return Math.max(...before.map((b, i) => Math.hypot(b.left - after[i].left, b.top - after[i].top)));
    })()`);
    expect(jump).toBeLessThan(3);
  }, 20_000);

  test("the hero stays paused while a step button has focus, even after the mouse passes over", async () => {
    await open("/", 1440, 900);
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await ev(`document.querySelector('.step-list button').focus()`);
    const svg = await ev(
      `(() => { const r = document.querySelector('.trust-figure svg').getBoundingClientRect(); return { x: r.x + 60, y: r.y + 60 }; })()`,
    );
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...svg });
    await sleep(200);
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 5,
      y: 500,
    });
    await sleep(5500);
    expect(
      await ev(
        `document.querySelector('.step-list [aria-current]').textContent.trim()`,
      ),
    ).toBe("01 CONNECT");
  }, 20_000);
});
