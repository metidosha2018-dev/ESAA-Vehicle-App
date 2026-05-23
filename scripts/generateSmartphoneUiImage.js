import fs from "fs";
import puppeteer from "puppeteer";

const phoneHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ESAA Vehicle App UI</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; min-height: 100vh; font-family: 'Inter', sans-serif; background: radial-gradient(circle at top, rgba(255,255,255,0.85), transparent 35%), linear-gradient(180deg, #eef2ff 0%, #f8fafc 35%, #dbeafe 100%); color: #111827; }
    body { display: flex; align-items: center; justify-content: center; padding: 40px; }
    .scene { position: relative; width: 1200px; height: 900px; display: flex; align-items: center; justify-content: center; }
    .scene::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 20% 20%, rgba(255,255,255,0.9), transparent 20%), radial-gradient(circle at 80% 10%, rgba(219,234,254,0.7), transparent 25%);
      pointer-events: none;
    }
    .table-surface {
      position: absolute;
      inset: 90px 80px 90px;
      border-radius: 40px;
      background: linear-gradient(180deg, rgba(255,255,255,0.15), rgba(203,213,225,0.15));
      filter: blur(10px);
    }
    .table-reflection {
      position: absolute;
      inset: 220px 120px 180px;
      background: rgba(255,255,255,0.05);
      border-radius: 40px;
      box-shadow: inset 0 0 120px rgba(255,255,255,0.35);
      filter: blur(6px);
    }
    .phone {
      position: relative;
      width: 420px;
      height: 900px;
      border-radius: 48px;
      background: linear-gradient(180deg, #1f2937 0%, #111827 100%);
      box-shadow: 0 40px 90px rgba(15, 23, 42, 0.25), 0 18px 30px rgba(15, 23, 42, 0.2);
      border: 1px solid rgba(255,255,255,0.08);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .phone::before {
      content: '';
      position: absolute;
      width: 84px;
      height: 6px;
      background: rgba(255,255,255,0.45);
      border-radius: 50px;
      top: 16px;
    }
    .screen {
      width: calc(100% - 32px);
      height: calc(100% - 52px);
      border-radius: 34px;
      background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
      padding: 20px;
      box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.05), inset 0 30px 80px rgba(15, 23, 42, 0.06);
      display: flex;
      flex-direction: column;
      gap: 28px;
    }
    .header {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      text-align: center;
      margin-top: 8px;
    }
    .logo {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .logo .blue { color: #1d4ed8; }
    .logo .orange { color: #f97316; }
    .app-title {
      font-size: 14px;
      letter-spacing: 0.18em;
      color: #475569;
      text-transform: uppercase;
    }
    .content {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .button-stack {
      width: 100%;
      max-width: 340px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .button {
      width: 100%;
      padding: 18px 16px;
      border-radius: 18px;
      border: none;
      font-size: 16px;
      font-weight: 700;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 14px 28px rgba(15, 23, 42, 0.12);
      transition: transform 160ms ease, box-shadow 160ms ease;
    }
    .button:hover {
      transform: translateY(-1px);
      box-shadow: 0 18px 36px rgba(15, 23, 42, 0.16);
    }
    .button.request { background: #1d4ed8; }
    .button.download { background: #00e676; color: #ffffff; }
    .footer-note {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 12px 16px;
      background: rgba(15, 23, 42, 0.04);
      border-radius: 16px;
      font-size: 11px;
      color: #475569;
      text-align: center;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="scene">
    <div class="table-surface"></div>
    <div class="table-reflection"></div>
    <div class="phone">
      <div class="screen">
        <div class="header">
          <div class="logo"><span class="blue">ESAA</span><span class="orange">.</span></div>
          <div class="app-title">ESAA VEHICLE APP</div>
        </div>
        <div class="content">
          <div class="button-stack">
            <button class="button request">Request Vehicle / Fuel</button>
            <button class="button download">Download 4-in-1 PDF Slip</button>
          </div>
        </div>
        <div class="footer-note">Modern interface designed for field operations and fleet approval workflows.</div>
      </div>
    </div>
  </div>
</body>
</html>`;

async function renderImage(outputPath) {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 960, deviceScaleFactor: 2 });
  await page.setContent(phoneHtml, { waitUntil: "networkidle0" });
  const clip = await page.$("body");
  await page.screenshot({ path: outputPath, type: "png", fullPage: true });
  await browser.close();
}

(async () => {
  const outputDir = new URL("../output", import.meta.url).pathname;
  const outputPath = new URL("../output/esaa-vms-phone-ui.png", import.meta.url)
    .pathname;
  fs.mkdirSync(outputDir, { recursive: true });
  console.log(`Rendering phone UI image to ${outputPath}`);
  await renderImage(outputPath);
  console.log("Rendered image successfully.");
})();
