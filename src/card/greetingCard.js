import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Standalone 1200x800 PNG Personal Greeting Card Renderer
 * - Gives the personal New Year wish visual priority over game statistics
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

export async function renderGreetingCard({ name }) {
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
    loadImg(ASSET_MANIFEST.characters.pip.idle),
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
  grad.addColorStop(0.55, 'rgba(21, 42, 80, 0.45)');
  grad.addColorStop(1, 'rgba(16, 29, 56, 0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 800);

  // Outer golden border
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 22, 22, 1156, 756, 28);
  ctx.stroke();

  // Festive firework bursts & scattered confetti
  const colors = ['#FF75A9', '#FFD166', '#85D9A4', '#66C9ED', '#FFE7A3'];
  const bursts = [
    { x: 115, y: 110, r: 54 },
    { x: 1085, y: 110, r: 54 },
    { x: 96, y: 270, r: 32 },
    { x: 1104, y: 270, r: 32 },
  ];
  bursts.forEach((b, bi) => {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const dist = b.r * (0.45 + (i % 3) * 0.25);
      ctx.fillStyle = colors[(i + bi) % colors.length];
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * dist, b.y + Math.sin(a) * dist, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const confettiPieces = [
    [68, 410, 0.4], [128, 480, -0.5], [1072, 410, -0.4], [1128, 490, 0.6],
    [350, 680, 0.3], [460, 710, -0.4], [740, 710, 0.5], [855, 675, -0.3],
    [290, 72, 0.2], [910, 72, -0.2],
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
  ctx.font = '700 54px Fredoka, sans-serif';
  ctx.fillStyle = '#FFD166';
  ctx.shadowColor = 'rgba(16, 29, 56, 0.9)';
  ctx.shadowBlur = 16;
  ctx.fillText('HAPPY NEW YEAR 2027!', 600, 96);
  ctx.shadowBlur = 0;

  // 3. Central Personal Message Panel (visual priority)
  ctx.save();
  drawRoundedRect(ctx, 185, 128, 830, 482, 28);
  ctx.fillStyle = 'rgba(247, 251, 255, 0.95)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#66C9ED';
  ctx.stroke();
  ctx.restore();

  let y = 176;
  ctx.textAlign = 'center';

  // Dear [Name],
  ctx.font = '700 30px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText(`Dear ${name},`, 600, y);
  y += 40;

  // A little wish for you…
  ctx.font = '700 24px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('A little wish for you…', 600, y);
  y += 40;

  // Paragraph 1
  ctx.font = '600 21px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  y = drawWrappedCentered(
    ctx,
    'May you shine like the full moon, radiate happiness like the Sun, and sparkle like the stars.',
    600,
    y,
    740,
    30
  );
  y += 12;

  // Paragraph 2
  y = drawWrappedCentered(
    ctx,
    'May your days be filled with laughter, your dreams find their wings, and your year bring countless little reasons to smile.',
    600,
    y,
    740,
    30
  );
  y += 18;

  // Here's to a wonderful 2027!
  ctx.font = '700 24px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText("Here's to a wonderful 2027!", 600, y);
  y += 38;

  // Closing & Signature
  ctx.font = '600 19px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  ctx.fillText('With warm wishes and a little bit of magic,', 600, y);
  y += 36;

  ctx.font = '700 27px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('Your own Shagun ❤️', 600, y);
  y += 30;

  ctx.font = 'italic 600 17px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#52607A';
  ctx.fillText('Made with love, just for you.', 600, y);

  // 4. Supporting Characters framing the lower corners (never competing with the message)
  const drawChar = (img, cx, bottomY, targetH) => {
    if (!img) return;
    const w = (img.width / img.height) * targetH;
    ctx.save();
    ctx.shadowColor = 'rgba(16, 29, 56, 0.68)';
    ctx.shadowBlur = 16;
    ctx.drawImage(img, cx - w / 2, bottomY - targetH, w, targetH);
    ctx.restore();
  };

  drawChar(pip, 118, 766, 185);
  drawChar(twinkle, 250, 756, 140);
  drawChar(frosty, 1078, 770, 215);

  return canvas;
}
