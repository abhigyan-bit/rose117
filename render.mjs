import { createServer } from "vite";
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";

const FPS = 30;
const SCALE = 1.5;
const args = process.argv.slice(2);
const stillsArg = args.includes("--stills") ? args[args.indexOf("--stills") + 1] : null;
const OUT = "out";
mkdirSync(OUT, { recursive: true });

// Set CHROME_PATH if Chrome is installed in a non-standard location.
const CHROME = process.env.CHROME_PATH || [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].find((p) => existsSync(p));

if (!CHROME || !existsSync(CHROME)) {
  throw new Error("Chrome/Chromium not found. Install Google Chrome or set CHROME_PATH to its executable.");
}

const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls.local[0] + "?render";

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--enable-webgl", "--ignore-gpu-blocklist", "--hide-scrollbars", "--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.on("console", (m) => { if (m.type() === "error") console.log("[page]", m.text()); });
  page.on("pageerror", (e) => console.log("[page error]", e.message));
  await page.setViewport({ width: 720, height: 1280, deviceScaleFactor: SCALE });
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__ready === true", { timeout: 120000 });
  if (args.includes("--nobloom")) await page.evaluate(() => { window.__noBloom = true; });
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "WebGL2 unavailable";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  console.log("GPU:", renderer);

  const shot = async (t, opts) => {
    await page.evaluate((time) => new Promise((res) => {
      window.renderAt(time);
      requestAnimationFrame(() => res());
    }), t);
    return page.screenshot(opts);
  };

  if (stillsArg) {
    for (const t of stillsArg.split(",").map(Number)) {
      await shot(t, { path: `${OUT}/still_${t}.png`, type: "png" });
      console.log("still", t);
    }
  } else {
    const duration = await page.evaluate(() => window.DURATION);
    const total = Math.round(duration * FPS);
    const outFile = `${OUT}/rose-117-languages.mp4`;
    const ff = spawn("ffmpeg", [
      "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
      "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-color_range", "tv",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "20M", "-bufsize", "40M",
      "-profile:v", "high", "-level", "4.2", "-movflags", "+faststart", "-r", String(FPS), outFile,
    ], { stdio: ["pipe", "ignore", "inherit"] });
    const t0 = Date.now();
    for (let f = 0; f < total; f++) {
      const buf = await shot(f / FPS, { type: "jpeg", quality: 96 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (f % 30 === 0) {
        const elapsed = (Date.now() - t0) / 1000;
        console.log(`frame ${f}/${total} ${elapsed.toFixed(0)}s elapsed`);
      }
    }
    ff.stdin.end();
    const code = await new Promise((resolve) => ff.on("close", resolve));
    if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`);
    console.log("wrote", outFile);
  }
} finally {
  await browser.close();
  await server.close();
}
