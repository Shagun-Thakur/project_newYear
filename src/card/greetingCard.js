import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Standalone 1200x800 PNG Greeting Card Renderer
 * Option 3: The Photobombing Group Card (warm personal wish + comic speech bubbles)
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

function drawSpeechBubble(ctx, { cx, cy, w, h, tailX, tailY, borderColor, speakerColor, speaker, line, tilt = 0 }) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Tail
  ctx.fillStyle = '#F7FBFF';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, h * 0.35);
  ctx.lineTo(tailX - cx, tailY - cy);
  ctx.lineTo(14, h * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bubble body
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 18);
  ctx.fillStyle = '#F7FBFF';
  ctx.shadowColor = 'rgba(16, 29, 56, 0.45)';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Speaker & line
  ctx.textAlign = 'center';
  ctx.font = '700 13px Fredoka, sans-serif';
  ctx.fillStyle = speakerColor;
  ctx.fillText(speaker.toUpperCase(), 0, -h / 2 + 20);

  ctx.font = '700 15px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  drawWrappedCentered(ctx, line, 0, -h / 2 + 40, w - 22, 18);

  ctx.restore();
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
    loadImg(ASSET_MANIFEST.characters.frosty.talking),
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
  grad.addColorStop(0.55, 'rgba(21, 42, 80, 0.42)');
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
    { x: 96, y: 260, r: 30 },
    { x: 1104, y: 260, r: 30 },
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
    [68, 355, 0.4], [190, 310, -0.5], [1015, 315, 0.5], [1125, 350, -0.4],
    [310, 665, 0.3], [360, 725, -0.4], [895, 725, 0.4], [285, 68, 0.2], [915, 68, -0.2],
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

  // 3. Central Personal Message Panel
  ctx.save();
  drawRoundedRect(ctx, 250, 114, 700, 412, 26);
  ctx.fillStyle = 'rgba(247, 251, 255, 0.95)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#66C9ED';
  ctx.stroke();
  ctx.restore();

  let y = 160;
  ctx.textAlign = 'center';

  ctx.font = '700 29px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText(`Dear ${name},`, 600, y);
  y += 38;

  ctx.font = '700 22px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('A little wish for you…', 600, y);
  y += 38;

  ctx.font = '600 20px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  y = drawWrappedCentered(
    ctx,
    'May your 2027 shine like the full moon, stay delightfully weird, and bring you a million reasons to laugh out loud (even when things go hilariously sideways like Frostville!).',
    600,
    y,
    635,
    29
  );
  y += 14;

  ctx.font = '700 22px Fredoka, sans-serif';
  ctx.fillStyle = '#152A50';
  ctx.fillText("Here's to a wonderful, chaotic 2027!", 600, y);
  y += 36;

  ctx.font = '600 18px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#293449';
  ctx.fillText('With warm wishes and a little bit of magic,', 600, y);
  y += 34;

  ctx.font = '700 25px Fredoka, sans-serif';
  ctx.fillStyle = '#D94680';
  ctx.fillText('From one and only Shagun Thakur 🤓😎', 600, y);

  // 4. Photobombing Characters along the bottom
  const drawChar = (img, cx, bottomY, targetH) => {
    if (!img) return;
    const w = (img.width / img.height) * targetH;
    ctx.save();
    ctx.shadowColor = 'rgba(16, 29, 56, 0.68)';
    ctx.shadowBlur = 16;
    ctx.drawImage(img, cx - w / 2, bottomY - targetH, w, targetH);
    ctx.restore();
  };

  drawChar(pip, 130, 765, 210);
  drawChar(twinkle, 480, 770, 160);
  drawChar(frosty, 1065, 770, 240);

  // 5. Comic Photobomb Speech Bubbles
  drawSpeechBubble(ctx, {
    cx: 138,
    cy: 472,
    w: 205,
    h: 76,
    tailX: 135,
    tailY: 560,
    borderColor: '#66C9ED',
    speakerColor: '#152A50',
    speaker: 'Pip',
    line: `"I wasn't even trying, ${name}!!"`,
    tilt: -0.04,
  });

  drawSpeechBubble(ctx, {
    cx: 1055,
    cy: 452,
    w: 205,
    h: 74,
    tailX: 1060,
    tailY: 540,
    borderColor: '#FF75A9',
    speakerColor: '#D94680',
    speaker: 'Frosty',
    line: '"Wait—is the camera on?!"',
    tilt: 0.04,
  });

  drawSpeechBubble(ctx, {
    cx: 740,
    cy: 655,
    w: 270,
    h: 72,
    tailX: 560,
    tailY: 675,
    borderColor: '#FFD166',
    speakerColor: '#B87A00',
    speaker: 'Twinkle',
    line: '"MORE HAPPINESS! LESS BORING!"',
    tilt: -0.02,
  });

  return canvas;
}
