interface SocialPreviewAssets {
  /** The dashboard screenshot, as base64 PNG. */
  screenshot: string;
  /** Inter Variable, as base64 WOFF2, so the image never depends on the network. */
  font: string;
}

/** The 1280 x 640 image GitHub shows when the repository is shared, and the README banner. */
export function socialPreviewHtml({ screenshot, font }: SocialPreviewAssets): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Inter Variable';
    font-weight: 100 900;
    src: url(data:font/woff2;base64,${font}) format('woff2-variations');
  }
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1280px; height: 640px; overflow: hidden; }
  body {
    position: relative;
    background: #f8fafc;
    color: #0f172a;
    font-family: 'Inter Variable', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .copy { position: absolute; left: 80px; top: 76px; width: 520px; }
  .brand { display: flex; align-items: center; gap: 14px; font-size: 26px; font-weight: 600; letter-spacing: -0.02em; }
  .brand svg { width: 48px; height: 48px; }
  h1 { margin-top: 64px; font-size: 68px; line-height: 1.04; font-weight: 650; letter-spacing: -0.035em; text-wrap: balance; }
  p { margin-top: 26px; font-size: 24px; line-height: 1.45; color: #475569; text-wrap: balance; }
  .stack { position: absolute; left: 80px; bottom: 64px; font-size: 18px; font-weight: 500; color: #64748b; }
  .shot {
    position: absolute; left: 640px; top: 96px; width: 760px;
    border-radius: 18px; border: 1px solid rgba(148, 163, 184, 0.45); background: #fff;
    box-shadow: 0 30px 60px -20px rgba(15, 23, 42, 0.28), 0 8px 18px -8px rgba(15, 23, 42, 0.12);
    overflow: hidden;
  }
  .shot img { display: block; width: 100%; }
</style>
</head>
<body>
  <div class="copy">
    <div class="brand">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#4f46e5" />
        <path d="M9.5 16.5l4.5 4.5 8.5-9.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      Habit Tracker
    </div>
    <h1>Build habits that stick.</h1>
    <p>Daily check-ins, streaks, a calendar and insights for every goal.</p>
  </div>
  <div class="stack">React · TypeScript strict · TanStack Query · Recharts</div>
  <div class="shot"><img alt="" src="data:image/png;base64,${screenshot}" /></div>
</body>
</html>`;
}
