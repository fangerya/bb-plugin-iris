// Records the sample videos the player components show in the gallery and on the website, frame by frame:
//   assets/samples/clips/onboarding.mp4            VideoPlayer, 2560 x 1440
//   assets/samples/clips/before.mp4, after.mp4     VideoCompare, 1920 x 1080
// Every frame is a lossless picture of scripts/sample-clips.html at an exact moment, so the videos are a
// true 60 fps whatever the machine is doing.
//
//   node scripts/record-samples.mjs [onboarding|before|after ...]
//   --at 2.5 --out <folder>   shoot single moments as PNG instead, to look at
// Needs playwright (PW=<path> when it isn't installed where node finds it) and ffmpeg.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 60;
const WORKERS = Number(process.env.WORKERS ?? 6);
const SCALE = { onboarding: 2, before: 1.5, after: 1.5 };
const { chromium } = createRequire(import.meta.url)(process.env.PW || "playwright");

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : null);
const at = flag("--at")?.split(",").map(Number);
const to = flag("--out") ?? tmpdir();
const names = args.length ? args : Object.keys(SCALE);

const fonts = join(ROOT, "site-dist", "fonts");
const font = readdirSync(fonts).find((f) => /^inter-latin-wght-normal.*\.woff2$/.test(f));
if (!font) throw new Error("no Inter font in site-dist/fonts; run node scripts/build-site.mjs first");

const browser = await chromium.launch();
async function open(name) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SCALE[name] });
  await page.route("http://clips.test/**", (r) => {
    const isFont = r.request().url().endsWith(".woff2");
    return r.fulfill({ contentType: isFont ? "font/woff2" : "text/html", body: readFileSync(isFont ? join(fonts, font) : join(ROOT, "scripts/sample-clips.html")) });
  });
  await page.goto("http://clips.test/");
  await page.evaluate(() => document.fonts.load("600 20px Inter"));
  return page;
}

for (const name of names) {
  if (at) {
    const page = await open(name);
    mkdirSync(to, { recursive: true });
    for (const t of at) {
      await page.evaluate(([n, s]) => window.draw(n, s), [name, t]);
      await page.screenshot({ path: join(to, `${name}-${t}.png`) });
    }
    continue;
  }
  const work = mkdtempSync(join(tmpdir(), "iris-clip-"));
  let count = 0;
  let next = 0;
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      const page = await open(name);
      count = (await page.evaluate((n) => window.SCENES[n], name)) * FPS;
      while (next < count) {
        const k = next++;
        await page.evaluate(([n, t]) => window.draw(n, t), [name, k / FPS]);
        await page.screenshot({ path: join(work, `f${String(k).padStart(5, "0")}.png`) });
      }
      await page.close();
    }),
  );
  const dir = join(ROOT, "assets/samples/clips");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${name}.mp4`);
  // bt709 is written into the file, so players show the page's own colors. A keyframe every half second keeps
  // scrubbing quick, and four reference frames keep the level one that phones decode in hardware.
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(work, "f%05d.png"), "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", "14", "-tune", "animation", "-refs", "4", "-g", String(FPS / 2), "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", file], { stdio: "inherit" });
  rmSync(work, { recursive: true, force: true });
  console.log(`${name}: ${count} frames, ${(readFileSync(file).length / 1e6).toFixed(2)} MB`);
}
await browser.close();
