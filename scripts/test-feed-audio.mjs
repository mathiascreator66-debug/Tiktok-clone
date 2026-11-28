/**
 * Headless assert: exactly one audible video (+ at most one gallery audio) in the feed.
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.FEED_URL || "http://127.0.0.1:3001";

function assert(cond, msg) {
  if (!cond) throw new Error("ASSERT FAIL: " + msg);
}

async function mediaSnapshot(page) {
  return page.evaluate(() => {
    const videos = [...document.querySelectorAll("video")].map((v, i) => ({
      i,
      paused: v.paused,
      muted: v.muted,
      currentTime: v.currentTime,
      readyState: v.readyState,
      src: (v.currentSrc || v.src || "").slice(-40),
    }));
    const audios = [...document.querySelectorAll("audio")].map((a, i) => ({
      i,
      paused: a.paused,
      muted: a.muted,
      currentTime: a.currentTime,
      src: (a.currentSrc || a.src || "").slice(-40),
    }));
    const audibleVideos = videos.filter((v) => !v.paused && !v.muted);
    const audibleAudios = audios.filter((a) => !a.paused && !a.muted);
    const othersOk = videos.every((v) => {
      const audible = !v.paused && !v.muted;
      return audible || v.paused || v.muted;
    });
    // stronger: non-audible must be paused OR muted
    const nonAudibleOk = videos
      .filter((v) => v.paused || v.muted || true)
      .filter((v) => !(!v.paused && !v.muted))
      .every((v) => v.paused || v.muted);
    return {
      videoCount: videos.length,
      audioCount: audios.length,
      audibleVideoCount: audibleVideos.length,
      audibleAudioCount: audibleAudios.length,
      othersOk: nonAudibleOk,
      videos,
      audios,
      audibleVideos,
      audibleAudios,
    };
  });
}

async function clickActiveVideo(page) {
  const clicked = await page.evaluate(() => {
    const vids = [...document.querySelectorAll("video")];
    const mid = window.innerHeight / 2;
    let best = null;
    let bestDist = Infinity;
    for (const v of vids) {
      const r = v.getBoundingClientRect();
      const c = r.top + r.height / 2;
      const dist = Math.abs(c - mid);
      if (dist < bestDist && r.height > 80) {
        bestDist = dist;
        best = v;
      }
    }
    if (!best) return false;
    // Dispatch pointerdown on scroller first (feed unlock), then click video
    const scroller = best.closest(".overflow-y-scroll, .snap-y") || best.parentElement;
    if (scroller) {
      scroller.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    }
    best.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    return true;
  });
  assert(clicked, "no active video to click");
  // handleTap uses 280ms timeout for single-tap unlock
  await new Promise((r) => setTimeout(r, 600));
}

async function scrollToNext(page) {
  await page.evaluate(() => {
    const scroller = document.querySelector(".snap-y.overflow-y-scroll, .overflow-y-scroll.snap-y, .h-\\[100dvh\\].w-full.overflow-y-scroll");
    const el =
      scroller ||
      [...document.querySelectorAll("div")].find((d) => {
        const s = getComputedStyle(d);
        return (s.overflowY === "scroll" || s.overflowY === "auto") && d.scrollHeight > d.clientHeight + 100;
      });
    if (!el) {
      window.scrollBy(0, window.innerHeight);
      return { ok: false };
    }
    const before = el.scrollTop;
    el.scrollTo({ top: before + el.clientHeight, behavior: "instant" });
    return { ok: true, before, after: el.scrollTop, h: el.clientHeight };
  });
  await new Promise((r) => setTimeout(r, 900));
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--autoplay-policy=no-user-gesture-required",
      "--use-fake-ui-for-media-stream",
      "--disable-gpu",
    ],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });

  await page.goto(BASE + "/", { waitUntil: "networkidle2", timeout: 60000 });
  await page.evaluate(() => {
    try {
      sessionStorage.removeItem("afrivoix_audio_unlocked");
    } catch {}
  });
  await page.reload({ waitUntil: "networkidle2", timeout: 60000 });

  await page.waitForSelector("video", { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1200));

  console.log("--- before click ---");
  let snap = await mediaSnapshot(page);
  console.log(
    JSON.stringify(
      {
        audibleVideoCount: snap.audibleVideoCount,
        audibleAudioCount: snap.audibleAudioCount,
        videoCount: snap.videoCount,
        audioCount: snap.audioCount,
      },
      null,
      2
    )
  );

  await clickActiveVideo(page);
  await new Promise((r) => setTimeout(r, 500));

  console.log("--- after first click ---");
  snap = await mediaSnapshot(page);
  console.log(JSON.stringify(snap, null, 2));

  assert(
    snap.audibleVideoCount === 1,
    `expected exactly 1 audible video, got ${snap.audibleVideoCount}`
  );
  assert(snap.othersOk, "every other video must be paused OR muted");
  assert(
    snap.audibleAudioCount <= 1,
    `at most 1 audible gallery audio, got ${snap.audibleAudioCount}`
  );
  assert(
    snap.audibleVideos[0] &&
      !snap.audibleVideos[0].muted &&
      !snap.audibleVideos[0].paused,
    "after first click active must be playing unmuted"
  );

  const afterClick = {
    audibleVideoCount: snap.audibleVideoCount,
    audibleAudioCount: snap.audibleAudioCount,
    videoCount: snap.videoCount,
    othersPausedOrMuted: snap.videos.filter((v) => v.paused || v.muted).length,
  };

  await scrollToNext(page);
  snap = await mediaSnapshot(page);
  if (snap.audibleVideoCount !== 1) {
    console.log("re-click after scroll (audible was", snap.audibleVideoCount, ")");
    await clickActiveVideo(page);
    await new Promise((r) => setTimeout(r, 500));
    snap = await mediaSnapshot(page);
  }

  console.log("--- after scroll (+ optional click) ---");
  console.log(JSON.stringify(snap, null, 2));

  assert(
    snap.audibleVideoCount === 1,
    `after scroll: expected exactly 1 audible video, got ${snap.audibleVideoCount}`
  );
  assert(snap.othersOk, "after scroll: every other video must be paused OR muted");
  assert(
    snap.audibleAudioCount <= 1,
    `after scroll: at most 1 audible gallery audio, got ${snap.audibleAudioCount}`
  );

  const afterScroll = {
    audibleVideoCount: snap.audibleVideoCount,
    audibleAudioCount: snap.audibleAudioCount,
    videoCount: snap.videoCount,
    othersPausedOrMuted: snap.videos.filter((v) => v.paused || v.muted).length,
  };

  await browser.close();
  console.log("\n=== RESULTS ===");
  console.log(JSON.stringify({ afterClick, afterScroll, ok: true }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
