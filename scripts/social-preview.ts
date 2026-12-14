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
      <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#4f46e5"/><rect x="5.2" y="5.2" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="11.4" y="5.2" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="17.6" y="5.2" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="23.8" y="5.2" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="5.2" y="11.4" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="11.4" y="11.4" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="17.6" y="11.4" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="23.8" y="11.4" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="5.2" y="17.6" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="11.4" y="17.6" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="17.6" y="17.6" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="23.8" y="17.6" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="5.2" y="23.8" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="11.4" y="23.8" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="17.6" y="23.8" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><rect x="23.8" y="23.8" width="5" height="5" rx="1.3" fill="#fff" fill-opacity=".2"/><path d="M8.5 17l5.2 5.2L23.6 10" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="9.6" r="2.7" fill="#fbbf24" stroke="#4f46e5" stroke-width="1.2"/></svg>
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
