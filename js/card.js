// Draws a shareable score card (1200x627, LinkedIn's link-image size) on a canvas.
// Only the score, counts and job title appear on it; no resume text.
export function drawScoreCard(canvas, { score, jobTitle, matched, missing, site }) {
  const W = 1200, H = 627;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const font = (w, s) => `${w} ${s}px Inter, "Segoe UI", system-ui, sans-serif`;

  // background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#1e1b4b");
  bg.addColorStop(0.6, "#4f46e5");
  bg.addColorStop(1, "#7c3aed");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.beginPath(); ctx.arc(W - 90, 80, 260, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(120, H + 40, 220, 0, Math.PI * 2); ctx.fill();

  // brand
  ctx.fillStyle = "#fff";
  ctx.font = font(700, 30);
  ctx.fillText("🎯 ResumeMatch AI", 70, 90);

  // score ring
  const cx = 290, cy = 340, r = 150;
  const color = score >= 75 ? "#4ade80" : score >= 55 ? "#fbbf24" : "#f87171";
  ctx.lineWidth = 26;
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * score) / 100); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = font(800, 110);
  ctx.fillText(String(score), cx, cy + 30);
  ctx.font = font(500, 28);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText("out of 100", cx, cy + 75);

  // text block
  ctx.textAlign = "left";
  const x = 520;
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = font(500, 32);
  ctx.fillText("My resume match for", x, 230);
  ctx.fillStyle = "#fff";
  ctx.font = font(800, 50);
  wrap(ctx, jobTitle || "this job", x, 295, 620, 58, 2);

  ctx.font = font(600, 30);
  ctx.fillStyle = "#bbf7d0";
  ctx.fillText(`✔ ${matched} skill${matched === 1 ? "" : "s"} matched`, x, 440);
  ctx.fillStyle = "#fecaca";
  ctx.fillText(`✖ ${missing} gap${missing === 1 ? "" : "s"} to close`, x, 485);

  // footer
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = font(500, 26);
  ctx.fillText(`Check yours free → ${site}`, 70, H - 45);
}

function wrap(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(/\s+/);
  let line = "", lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (++lines === maxLines) { ctx.fillText(line.replace(/\s*\S*$/, "") + "…", x, y); return; }
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = words[i];
    } else line = test;
  }
  ctx.fillText(line, x, y);
}
