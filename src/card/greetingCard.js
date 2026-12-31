import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Standalone 1200x800 PNG Greeting Card Renderer
 * Option 2: Official 2027 Penguin Prescription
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

function drawWrappedCentered(ctx, text, x, startY, maxWidth, lineHeight) {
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

export async function renderGreetingCard({ name, hits = 0, misses = 0 }) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');

  const [bg, frosty, pip, twinkle] = await Promise.all([
    loadImg(ASSET_MANIFEST.environments['ENV-OPN-01']),
    loadImg(ASSET_MANIFEST.characters.frosty.idle),
    loadImg(ASSET_MANIFEST.characters.pip.taunting),
    loadImg(ASSET_MANIFEST.characters.twinkle.celebrating),
  ]);

  // 1. Frostville winter night background (cover 1200x800)
  ctx.fillStyle = '#101D38';
  ctx.fillRect(0, 0, 1200, 800);
  if (bg) {
    const scale = Math.max(1200 / bg.width, 800 / bg.height);
    const dw = bg.width * scale;
    const dh = bg.height * scale;
    ctx.drawImage(bg, (1200 - dw) / 2, (800 - dh) / 2, dw, dh);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, 'rgba(16, 29, 56, 0.72)');
  grad.addColorStop(0.55, 'rgba(21, 42, 80, 0.44)');
  grad.addColorStop(1, 'rgba(16, 29, 56, 0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 800);

  // Outer golden border
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 22, 22, 1156, 756, 28);
  ctx.stroke();

  // Fireworks & scattered confetti
  const colors = ['#FF75A9', '#FFD166', '#85D9A4', '#66C9ED', '#FFE7A3'];
  const bursts = [
    { x: 115, y: 110, r: 52 },
    { x: 1085, y: 110, r: 52 },
    { x: 96, y: 265, r: 30 },
    { x: 1104, y: 265, r: 30 },
  ];
  bursts.forEach((b, bi) => {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const dist = b.r * (0.45 + (i % 3) * 0.25);
      ctx.fillStyle = colors[(i + bi) % colors.length];
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * dist, b.y + Math.sin(a) * dist, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const confettiPieces = [
    [72, 360, 0.4], [140, 460, -0.5], [1065, 450, 0.5], [1125, 360, -0.4],
    [320, 675, 0.3], [880, 680, -0.4], [285, 68, 0.2], [915, 68, -0.2],
  ];
  confettiPieces.forEach(([cx, cy, rot], idx) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = colors[idx % colors.length];
    ctx.fillRect(-7, -4, 14, 8);
    ctx.restore();
  });

  // 2. Dramatic New Year Header
  ctx.textAlign = 'center';
  ctx.font = '700 52px Fredoka, sans-serif';
  ctx.fillStyle = '#FFD166';
  ctx.shadowColor = 'rgba(16, 29, 56, 0.9)';
  ctx.shadowBlur = 16;
  ctx.fillText('HAPPY NEW YEAR 2027!', 600, 88);
  ctx.shadowBlur = 0;

  // 3. Central Prescription Card Panel
  ctx.save();
  drawRoundedRect(ctx, 195, 114, 810, 468, 28);
  ctx.fillStyle = 'rgba(247, 251, 255, 0.96)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#66C9ED';
  ctx.stroke();
  ctx.restore();

  let y = 158;
  ctx.textAlign = 'center';

  // Rx Header
  ctx.font = '700 22px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('OFFICIAL 2027 HAPPINESS PRESCRIPTION', 600, y);
  y += 38;

  // Patient Name
  ctx.font = '700 30px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText(`Prescribed For: ${name}`, 600, y);
  y += 38;

  // Daily Dose
  ctx.font = '700 18px Fredoka, sans-serif';
  ctx.fillStyle = '#2B7A57';
  ctx.fillText('DAILY DOSE:', 600, y);
  y += 26;
  ctx.font = '600 19px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  y = drawWrappedCentered(
    ctx,
    '300mg of pure joy, 2 unprovoked giggles, 0 boring Mondays, and unlimited naps.',
    600,
    y,
    720,
    26
  );
  y += 12;

  // Side Effects
  ctx.font = '700 18px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText('SIDE EFFECTS MAY INCLUDE:', 600, y);
  y += 26;
  ctx.font = '600 19px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  y = drawWrappedCentered(
    ctx,
    'Sudden smiling, weird good luck, and spontaneous penguin dancing.',
    600,
    y,
    720,
    26
  );
  y += 12;

  // Pip's Warning
  ctx.font = '700 17px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText("PIP'S WARNING: Do NOT throw snowballs at the snowman. He cries.", 600, y);
  y += 38;

  // Diagnosis based on how they played (no numeric score!)
  let diagnosis = 'Diagnosis: Certified Frostville troublemaker.';
  if (hits >= 10 && hits > misses) {
    diagnosis = 'Diagnosis: Dangerously good snowball aim (Pip is terrified).';
  } else if (misses > hits) {
    diagnosis = 'Diagnosis: Enthusiastic chaos (aiming is optional in 2027).';
  }

  ctx.font = 'italic 700 16px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#2B7A57';
  ctx.fillText(diagnosis, 600, y);
  y += 28;

  // Signature
  ctx.font = '600 17px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#52607A';
  ctx.fillText('With warm wishes and a little bit of magic,', 600, y);
  y += 30;

  ctx.font = '700 25px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('From one and only Shagun Thakur 🤓😎', 600, y);
  y += 24;

  ctx.font = '600 13px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#52607A';
  ctx.fillText('Valid until Dec 31, 2027 · No refunds on snowballs.', 600, y);

  // Tilted "100% REFILLABLE" Stamp
  ctx.save();
  ctx.translate(888, 520);
  ctx.rotate(-0.16);
  drawRoundedRect(ctx, -84, -22, 168, 44, 10);
  ctx.strokeStyle = '#2B7A57';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = '700 16px Fredoka, sans-serif';
  ctx.fillStyle = '#2B7A57';
  ctx.fillText('100% REFILLABLE', 0, 6);
  ctx.restore();

  // 4. Supporting Characters along the bottom
  const drawChar = (img, cx, bottomY, targetH) => {
    if (!img) return;
    const w = (img.width / img.height) * targetH;
    ctx.save();
    ctx.shadowColor = 'rgba(16, 29, 56, 0.68)';
    ctx.shadowBlur = 16;
    ctx.drawImage(img, cx - w / 2, bottomY - targetH, w, targetH);
    ctx.restore();
  };

  drawChar(pip, 122, 768, 200);
  drawChar(twinkle, 255, 758, 145);
  drawChar(frosty, 1075, 770, 225);

  return canvas;
}
