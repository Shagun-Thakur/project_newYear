import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Standalone 1200x800 PNG Greeting Card Renderer (Asset Bible Section 10)
 * - Independent from the animated game scene
 * - Uses local images and locally hosted Fredoka / Nunito Sans fonts
 */

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}

export async function renderGreetingCard({ name, awardTitle, wish, score }) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');

  const [bg, frosty, pip, twinkle, star] = await Promise.all([
    loadImg(ASSET_MANIFEST.environments['ENV-OPN-01']),
    loadImg(ASSET_MANIFEST.characters.frosty.idle),
    loadImg(ASSET_MANIFEST.characters.pip.idle),
    loadImg(ASSET_MANIFEST.characters.twinkle.celebrating),
    loadImg(ASSET_MANIFEST.props['PRP-STR-01']),
  ]);

  // 1. Winter celebration background (cover 1200x800)
  ctx.fillStyle = '#101D38';
  ctx.fillRect(0, 0, 1200, 800);
  if (bg) {
    const scale = Math.max(1200 / bg.width, 800 / bg.height);
    const dw = bg.width * scale;
    const dh = bg.height * scale;
    ctx.drawImage(bg, (1200 - dw) / 2, (800 - dh) / 2, dw, dh);
  }

  // Soft night-sky gradient overlay for crisp text readability
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, 'rgba(16, 29, 56, 0.72)');
  grad.addColorStop(0.55, 'rgba(21, 42, 80, 0.45)');
  grad.addColorStop(1, 'rgba(16, 29, 56, 0.75)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 800);

  // Decorative outer festive frame
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 24, 24, 1152, 752, 28);
  ctx.stroke();

  // Decorative fireworks & confetti dots
  const colors = ['#FF75A9', '#FFD166', '#85D9A4', '#66C9ED', '#FFE7A3'];
  const bursts = [
    { x: 145, y: 145, r: 58 },
    { x: 1055, y: 150, r: 62 },
    { x: 220, y: 290, r: 34 },
    { x: 985, y: 280, r: 36 },
  ];
  bursts.forEach((b, bi) => {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const dist = b.r * (0.45 + (i % 3) * 0.25);
      ctx.fillStyle = colors[(i + bi) % colors.length];
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * dist, b.y + Math.sin(a) * dist, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 2. Main Greeting Header
  ctx.textAlign = 'center';
  ctx.font = '700 58px Fredoka, sans-serif';
  ctx.fillStyle = '#FFD166';
  ctx.shadowColor = 'rgba(16, 29, 56, 0.85)';
  ctx.shadowBlur = 14;
  ctx.fillText('Happy New Year 2027!', 600, 112);
  ctx.shadowBlur = 0;

  // Visitor's first name
  ctx.font = '700 42px Fredoka, sans-serif';
  ctx.fillStyle = '#F7FBFF';
  ctx.fillText(`For ${name}`, 600, 174);

  // Award Badge Pill
  ctx.save();
  drawRoundedRect(ctx, 360, 204, 480, 54, 27);
  ctx.fillStyle = 'rgba(21, 42, 80, 0.88)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#FF75A9';
  ctx.stroke();
  if (star) {
    ctx.drawImage(star, 380, 213, 36, 36);
  }
  ctx.font = '700 24px Fredoka, sans-serif';
  ctx.fillStyle = '#FFD166';
  ctx.fillText(`${awardTitle} · ${score} pts`, 610, 239);
  ctx.restore();

  // Warm Personalized Wish Panel
  ctx.save();
  drawRoundedRect(ctx, 210, 282, 780, 134, 24);
  ctx.fillStyle = 'rgba(247, 251, 255, 0.94)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#66C9ED';
  ctx.stroke();
  ctx.fillStyle = '#293449';
  ctx.font = '600 25px "Nunito Sans", sans-serif';
  wrapText(ctx, wish, 600, 332, 700, 36);
  ctx.restore();

  // 3. Characters grouped in lower foreground
  const drawChar = (img, cx, bottomY, targetH) => {
    if (!img) return;
    const w = (img.width / img.height) * targetH;
    ctx.save();
    ctx.shadowColor = 'rgba(16, 29, 56, 0.65)';
    ctx.shadowBlur = 18;
    ctx.drawImage(img, cx - w / 2, bottomY - targetH, w, targetH);
    ctx.restore();
  };

  drawChar(pip, 355, 725, 235);
  drawChar(frosty, 600, 735, 290);
  drawChar(twinkle, 845, 695, 210);

  // 4. Creator signature
  ctx.textAlign = 'center';
  ctx.font = '600 20px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#FFE7A3';
  ctx.fillText('A little celebration, made with love.', 600, 760);

  return canvas;
}
