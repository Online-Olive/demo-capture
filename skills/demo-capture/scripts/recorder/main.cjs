/**
 * Headless window recorder.
 *
 * Captures one named window to a .webm using Electron's desktopCapturer. This
 * exists because the two obvious alternatives cannot do the job:
 *
 *   - `screencapture -v -R` records a screen RECTANGLE, so the window must not
 *     move and nothing may overlap it, and it drops to a few frames per second
 *     on mostly-static content.
 *   - Playwright's `recordVideo` only works for a browser context it launched
 *     itself, so it cannot record a browser you attached to for its logins, and
 *     it cannot record a native app at all.
 *
 * desktopCapturer follows the window by id: position, overlap and which monitor
 * it sits on are all irrelevant. A mandatory frame-rate floor keeps typing
 * smooth instead of stuttering.
 *
 * Records for a fixed duration and exits. Nothing to stop, so there is no
 * half-written final cluster to trim off afterwards.
 */
const { app, BrowserWindow, desktopCapturer, ipcMain, screen } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

function parseArgs(argv) {
  const out = { fps: 30, maxFps: 60, seconds: 20, scale: 1 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--window" || a === "-w") out.window = next();
    else if (a === "--screen") out.screenIndex = Number(next());
    else if (a === "--seconds" || a === "-s") out.seconds = Number(next());
    else if (a === "--out" || a === "-o") out.out = next();
    else if (a === "--fps") out.fps = Number(next());
    else if (a === "--max-fps") out.maxFps = Number(next());
    else if (a === "--list") out.list = true;
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const displays = screen.getAllDisplays();
  const maxDim = displays.reduce(
    (m, d) => ({
      w: Math.max(m.w, Math.ceil(d.size.width * d.scaleFactor)),
      h: Math.max(m.h, Math.ceil(d.size.height * d.scaleFactor)),
    }),
    { w: 1920, h: 1080 },
  );

  const sources = await desktopCapturer.getSources({
    types: ["window", "screen"],
    thumbnailSize: { width: 0, height: 0 },
  });

  if (args.list) {
    for (const s of sources) console.log(`${s.id}\t${s.name}`);
    app.exit(0);
    return;
  }

  let source;
  if (args.screenIndex !== undefined) {
    source = sources.filter((s) => s.id.startsWith("screen:"))[args.screenIndex];
  } else if (args.window) {
    const needle = args.window.toLowerCase();
    // Exact match first so a short title cannot be shadowed by a longer one
    // that happens to contain it.
    source =
      sources.find((s) => s.name.toLowerCase() === needle) ||
      sources.find((s) => s.name.toLowerCase().includes(needle));
  }

  if (!source) {
    console.error(
      `no source matching ${JSON.stringify(args.window ?? args.screenIndex)}.\n` +
        `run with --list to see what is open.`,
    );
    app.exit(2);
    return;
  }
  if (!args.out) {
    console.error("--out is required");
    app.exit(2);
    return;
  }

  const win = new BrowserWindow({
    show: false,
    width: 400,
    height: 300,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, "preload.cjs") },
  });

  ipcMain.handle("recorder:config", () => ({
    sourceId: source.id,
    seconds: args.seconds,
    minFrameRate: args.fps,
    maxFrameRate: args.maxFps,
    maxWidth: maxDim.w,
    maxHeight: maxDim.h,
  }));

  ipcMain.handle("recorder:done", async (_e, buf) => {
    fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    fs.writeFileSync(path.resolve(args.out), Buffer.from(buf));
    const bytes = fs.statSync(path.resolve(args.out)).size;
    console.log(JSON.stringify({ ok: true, out: path.resolve(args.out), bytes, source: source.name }));
    app.exit(0);
  });

  ipcMain.handle("recorder:fail", (_e, msg) => {
    console.error(`capture failed: ${msg}`);
    app.exit(1);
  });

  await win.loadFile(path.join(__dirname, "recorder.html"));
});

app.on("window-all-closed", () => app.exit(0));
