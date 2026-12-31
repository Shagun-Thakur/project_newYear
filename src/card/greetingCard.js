import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Standalone 1200x800 PNG Greeting Card Renderer
 * Option 4 (Chained Finale): 2027 Party Polaroid / Scrapbook Keepsake
 */

const FORTUNES = [
  '2027 PROPHECY: 100% chance of finding forgotten cash in winter jackets.',
  '2027 SUPERPOWER: Spontaneous penguin dancing whenever music plays.',
  '2027 FORTUNE: Unlimited snacks, zero boring Mondays, maximum chaos.',
  '2027 FORECAST: Mostly sunny with a 99% chance of giggles.',
];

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

function drawWrappedLeft(ctx, text, x, startY, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let y = startY;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function pickRandomFortune() {
  return FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
}

export async function renderGreetingCard({ name, hits = 0, misses = 0, fortune = null }) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');

  const [bg, frosty, pip, twinkle] = await Promise.all([
    loadImg(ASSET_MANIFEST.environments['ENV-OPN-01']),
    loadImg(ASSET_MANIFEST.characters.frosty.talking),
    loadImg(ASSET_MANIFEST.characters.pip.taunting),
    loadImg(ASSET_MANIFEST.characters.twinkle.celebrating),
  ]);

  // 1. Frostville midnight background
  ctx.fillStyle = '#101D38';
  ctx.fillRect(0, 0, 1200, 800);
  if (bg) {
    const scale = Math.max(1200 / bg.width, 800 / bg.height);
    const dw = bg.width * scale;
    const dh = bg.height * scale;
    ctx.drawImage(bg, (1200 - dw) / 2, (800 - dh) / 2, dw, dh);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, 'rgba(16, 29, 56, 0.78)');
  grad.addColorStop(1, 'rgba(16, 29, 56, 0.82)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 800);

  // Outer golden border
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 22, 22, 1156, 756, 28);
  ctx.stroke();

  // Confetti & fireworks
  const colors = ['#FF75A9', '#FFD166', '#85D9A4', '#66C9ED', '#FFE7A3'];
  const bursts = [
    { x: 95, y: 95, r: 44 },
    { x: 1105, y: 95, r: 44 },
  ];
  bursts.forEach((b, bi) => {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const dist = b.r * (0.5 + (i % 3) * 0.22);
      ctx.fillStyle = colors[(i + bi) % colors.length];
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * dist, b.y + Math.sin(a) * dist, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 2. Top Header
  ctx.textAlign = 'center';
  ctx.font = '700 50px Fredoka, sans-serif';
  ctx.fillStyle = '#FFD166';
  ctx.shadowColor = 'rgba(16, 29, 56, 0.9)';
  ctx.shadowBlur = 14;
  ctx.fillText('HAPPY NEW YEAR 2027!', 600, 86);
  ctx.shadowBlur = 0;

  // 3. LEFT: Tilted Party Polaroid Snapshot
  ctx.save();
  ctx.translate(310, 445);
  ctx.rotate(-0.06);

  // Polaroid card shadow & frame
  ctx.shadowColor = 'rgba(16, 29, 56, 0.72)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#F7FBFF';
  drawRoundedRect(ctx, -225, -280, 450, 540, 12);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Photo window inside Polaroid
  ctx.save();
  drawRoundedRect(ctx, -198, -252, 396, 400, 6);
  ctx.clip();

  if (bg) {
    ctx.drawImage(bg, -280, -260, 580, 420);
  }
  ctx.fillStyle = 'rgba(21, 42, 80, 0.35)';
  ctx.fillRect(-198, -252, 396, 400);

  // Disco spotlight cones inside Polaroid
  ctx.fillStyle = 'rgba(255, 117, 169, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, -252);
  ctx.lineTo(-190, 148);
  ctx.lineTo(-30, 148);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(102, 201, 237, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, -252);
  ctx.lineTo(30, 148);
  ctx.lineTo(190, 148);
  ctx.closePath();
  ctx.fill();

  const drawPolaroidChar = (img, cx, bottomY, h) => {
    if (!img) return;
    const w = (img.width / img.height) * h;
    ctx.drawImage(img, cx - w / 2, bottomY - h, w, h);
  };
  drawPolaroidChar(pip, -110, 142, 185);
  drawPolaroidChar(frosty, 10, 146, 235);
  drawPolaroidChar(twinkle, 125, 115, 145);
  ctx.restore();

  // Polaroid handwritten caption
  ctx.textAlign = 'center';
  ctx.font = '700 24px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText('FROSTVILLE DISCO RAVE · 2027', 0, 202);
  ctx.font = '600 15px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('No snowmen were melted in this photo.', 0, 232);

  // Neon washi tape on Polaroid corners
  ctx.fillStyle = 'rgba(255, 117, 169, 0.82)';
  ctx.fillRect(-235, -290, 72, 24);
  ctx.fillStyle = 'rgba(133, 217, 164, 0.85)';
  ctx.fillRect(160, -290, 72, 24);
  ctx.restore();

  // 4. RIGHT: Yellow Sticky Note from Shagun
  ctx.save();
  ctx.translate(855, 365);
  ctx.rotate(0.035);

  ctx.shadowColor = 'rgba(16, 29, 56, 0.65)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#FFE7A3';
  drawRoundedRect(ctx, -265, -215, 530, 415, 16);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Red pushpin
  ctx.fillStyle = '#FF75A9';
  ctx.beginPath();
  ctx.arc(0, -195, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#152A50';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  let ny = -148;
  ctx.font = '700 30px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText(`Dear ${name},`, -225, ny);
  ny += 42;

  ctx.font = '600 20px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  ny = drawWrappedLeft(
    ctx,
    'Survive 2027 with maximum snacks, zero boring Mondays, and ridiculous amounts of good luck!',
    -225,
    ny,
    450,
    29
  );
  ny += 14;

  ny = drawWrappedLeft(
    ctx,
    'May your days be full of weird laughs and reasons to celebrate.',
    -225,
    ny,
    450,
    29
  );
  ny += 22;

  ctx.font = '700 24px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('From one and only Shagun Thakur 🤓😎', -225, ny);
  ctx.restore();

  // 5. Bottom-Right: Fortune + Diagnosis Stamp
  const selectedFortune = fortune || pickRandomFortune();
  let diagnosis = 'Certified Frostville Troublemaker';
  if (hits >= 10 && hits > misses) diagnosis = 'Dangerously Good Aim (Pip is scared)';
  else if (misses > hits) diagnosis = 'Enthusiastic Chaos Mode';

  ctx.save();
  ctx.translate(855, 665);
  ctx.rotate(-0.025);
  ctx.fillStyle = 'rgba(21, 42, 80, 0.92)';
  drawRoundedRect(ctx, -265, -58, 530, 116, 18);
  ctx.fill();
  ctx.strokeStyle = '#66C9ED';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 16px Fredoka, sans-serif';
  ctx.fillStyle = '#85D9A4';
  ctx.fillText(`2027 DIAGNOSIS: ${diagnosis.toUpperCase()}`, 0, -24);

  ctx.font = '600 15px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#F7FBFF';
  ctx.fillText(selectedFortune, 0, 8);

  ctx.font = '600 13px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#FFD166';
  ctx.fillText('Valid until Dec 31, 2027 · No refunds on snowballs.', 0, 36);
  ctx.restore();

  return canvas;
}
