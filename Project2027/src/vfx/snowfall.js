/**
 * Multi-depth Canvas Snowfall System (Asset Bible Section 8.1)
 * - Small soft snow particles across 3 depth layers
 * - Gentle movement, controlled density so text and targets remain readable
 */

export function createSnowfall(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let flakes = [];
  let rafId = null;
  let lastTime = 0;

  const LAYERS = [
    { count: 32, rMin: 1.2, rMax: 2.2, speedY: 22, speedX: 8, alpha: 0.45 },
    { count: 24, rMin: 2.2, rMax: 3.4, speedY: 36, speedX: 14, alpha: 0.65 },
    { count: 14, rMin: 3.4, rMax: 4.8, speedY: 52, speedX: 20, alpha: 0.85 },
  ];

  function initFlakes() {
    flakes = [];
    const scale = width < 640 ? 0.65 : 1;
    for (const layer of LAYERS) {
      const count = Math.round(layer.count * scale);
      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: layer.rMin + Math.random() * (layer.rMax - layer.rMin),
          vy: layer.speedY * (0.85 + Math.random() * 0.3),
          vx: (Math.random() - 0.35) * layer.speedX,
          phase: Math.random() * Math.PI * 2,
          alpha: layer.alpha,
        });
      }
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initFlakes();
  }

  function frame(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    for (const f of flakes) {
      f.phase += dt * 1.4;
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(f.phase) * 10) * dt;

      if (f.y > height + 8) {
        f.y = -8;
        f.x = Math.random() * width;
      }
      if (f.x > width + 8) f.x = -8;
      if (f.x < -8) f.x = width + 8;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(247, 251, 255, ${f.alpha})`;
      ctx.fill();
    }

    rafId = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(frame);

  return {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    },
  };
}
