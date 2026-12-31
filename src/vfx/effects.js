/**
 * Reusable Canvas Celebration & Impact VFX (Asset Bible Section 8.2 & 8.3)
 * Provides confetti bursts, golden sparkles, and multi-burst fireworks.
 */

const PALETTE = ['#FF75A9', '#FFD166', '#85D9A4', '#66C9ED', '#F7FBFF'];

export class ParticleFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rafId = null;
    this.lastTime = 0;
  }

  spawnSparkles(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 50 + Math.random() * 110;
      this.particles.push({
        type: 'sparkle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 3 + Math.random() * 4,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        color: i % 2 === 0 ? '#FFD166' : '#FFE7A3',
      });
    }
    this._ensureRunning();
  }

  spawnConfetti(x, y, count = 32) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 150 + Math.random() * 240;
      this.particles.push({
        type: 'confetti',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.8,
        color: PALETTE[i % PALETTE.length],
      });
    }
    this._ensureRunning();
  }

  spawnFirework(x, y, count = 38) {
    const baseColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
      const speed = 90 + Math.random() * 170;
      this.particles.push({
        type: 'firework',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.6 + Math.random() * 2.6,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45,
        color: i % 3 === 0 ? '#FFE7A3' : baseColor,
      });
    }
    this._ensureRunning();
  }

  _ensureRunning() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.clearRect(0, 0, w, h);

      this.particles = this.particles.filter((p) => {
        p.life += dt;
        if (p.life >= p.maxLife) return false;

        if (p.type === 'firework') {
          p.vx *= 0.97;
          p.vy = p.vy * 0.97 + 120 * dt;
        } else {
          p.vy += 240 * dt;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const alpha = 1 - p.life / p.maxLife;
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = p.color;
        if (p.type === 'confetti') {
          p.rot += p.vRot * dt;
          this.ctx.translate(p.x, p.y);
          this.ctx.rotate(p.rot);
          this.ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        } else if (p.type === 'firework') {
          this.ctx.shadowColor = p.color;
          this.ctx.shadowBlur = 8;
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          this.ctx.fill();
        } else {
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.size * (1 - p.life / (p.maxLife * 1.4)), 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.restore();
        return true;
      });

      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
