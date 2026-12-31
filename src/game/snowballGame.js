import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Standalone Snowball Arena Game (Step 3)
 * - 40-second timer
 * - Mouse & touch input (pointerdown)
 * - Visible snowball projectile with arc & motion trail
 * - Target spawning (existing character/prop sprites + temporary Canvas-drawn secondary targets)
 * - Collision detection, score updates, hit/miss feedback, and reliable score handoff
 */

const GAME_DURATION = 25; // seconds

const TARGET_TYPES = [
  { id: 'pip', label: 'Pip!', points: 25, radius: 44, ttl: 2.3, kind: 'sprite', key: 'pip', bonus: false, hitLines: ['+25', 'MY GOOD SIDE!', 'I DEMAND A REMATCH!', 'OW! RUDE!'] },
  { id: 'frosty', label: 'Frosty!', points: 20, radius: 48, ttl: 2.5, kind: 'sprite', key: 'frosty', bonus: false, hitLines: ['+20', 'NOT THE CARROT!', 'MY BUDGET!', 'I MEANT TO DO THAT!'] },
  { id: 'gift', label: 'Golden Gift!', points: 35, radius: 38, ttl: 2.1, kind: 'sprite', key: 'gift', bonus: true, hitLines: ['+35', 'FREE SNACKS!', '2027 LOOT!'] },
  { id: 'star', label: 'Golden Star!', points: 50, radius: 36, ttl: 1.8, kind: 'sprite', key: 'star', bonus: true, hitLines: ['+50', '2027 ENERGY!', 'PURE MAGIC!'] },
  { id: 'dancing_penguin', label: 'Dancing Penguin', points: 15, radius: 36, ttl: 2.6, kind: 'canvas_penguin', bonus: false, hitLines: ['+15', 'MY MOVES!', 'CHA-CHA!'] },
  { id: 'friendly_snowman', label: 'Friendly Snowman', points: 10, radius: 38, ttl: 2.8, kind: 'canvas_snowman', bonus: false, hitLines: ['+10', 'SO COLD!', 'EARMUFF HIT!'] },
  { id: 'clock_2026', label: '2026 Alarm Clock', points: 40, radius: 36, ttl: 2.0, kind: 'canvas_clock', bonus: true, hitLines: ['+40 BYE 2026!', 'SMASH 2026!', 'NO MORE 2026!'] },
];

const MISS_LINES = ['MISS!', 'BLAME 2026!', 'GRAVITY?!', 'WHOOPS!', 'NICE TRY!'];

export class SnowballGame {
  constructor(canvas, { onHudUpdate, onComplete, onPanicMode, sound } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onHudUpdate = onHudUpdate || (() => {});
    this.onComplete = onComplete || (() => {});
    this.onPanicMode = onPanicMode || (() => {});
    this.sound = sound || null;

    this.width = 0;
    this.height = 0;
    this.running = false;
    this.finished = false;
    this.panicTriggered = false;
    this.timeLeft = GAME_DURATION;
    this.score = 0;
    this.hits = 0;
    this.misses = 0;
    this.shots = 0;

    this.targets = [];
    this.snowballs = [];
    this.impacts = [];
    this.popups = [];

    this._spawnTimer = 0;
    this._lastTime = 0;
    this._rafId = null;
    this._sprites = {};

    this._handleResize = this._resize.bind(this);
    this._handlePointer = this._onPointerDown.bind(this);
  }

  async loadSprites() {
    const entries = {
      pip: ASSET_MANIFEST.characters.pip.idle,
      frosty: ASSET_MANIFEST.characters.frosty.idle,
      gift: ASSET_MANIFEST.props['PRP-GFT-01'],
      star: ASSET_MANIFEST.props['PRP-STR-01'],
    };
    await Promise.all(
      Object.entries(entries).map(
        ([k, src]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this._sprites[k] = img;
              resolve();
            };
            img.onerror = () => resolve();
            img.src = src;
          })
      )
    );
  }

  start() {
    this.stop();
    this.running = true;
    this.finished = false;
    this.panicTriggered = false;
    this.timeLeft = GAME_DURATION;
    this.score = 0;
    this.hits = 0;
    this.misses = 0;
    this.shots = 0;
    this.targets = [];
    this.snowballs = [];
    this.impacts = [];
    this.popups = [];
    this._spawnTimer = 0.25;

    this._resize();
    window.addEventListener('resize', this._handleResize);
    this.canvas.addEventListener('pointerdown', this._handlePointer);

    // Spawn 2 initial targets immediately so the arena feels alive
    this._spawnTarget();
    this._spawnTarget();
    this._emitHud();

    this._lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min((now - this._lastTime) / 1000, 0.05);
      this._lastTime = now;
      this._update(dt);
      this._render();
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('resize', this._handleResize);
    this.canvas.removeEventListener('pointerdown', this._handlePointer);
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth || window.innerWidth;
    this.height = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _onPointerDown(e) {
    if (!this.running || this.finished) return;
    const rect = this.canvas.getBoundingClientRect();
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;

    this.shots += 1;
    const startX = this.width * 0.5;
    const startY = this.height - 24;

    this.snowballs.push({
      startX,
      startY,
      targetX: tx,
      targetY: ty,
      x: startX,
      y: startY,
      t: 0,
      duration: 0.24,
      trail: [],
    });

    if (this.sound) this.sound.playThrow();
  }

  _spawnTarget() {
    if (this.targets.length >= 5) return;
    const def = TARGET_TYPES[Math.floor(Math.random() * TARGET_TYPES.length)];
    const marginX = Math.max(64, this.width * 0.12);
    const minY = Math.max(120, this.height * 0.28);
    const maxY = Math.max(minY + 60, this.height * 0.72);

    const scaleFactor = this.width < 600 ? 0.78 : 1;
    const r = def.radius * scaleFactor;

    let x = marginX + Math.random() * Math.max(40, this.width - marginX * 2);
    let y = minY + Math.random() * (maxY - minY);

    // Light separation from existing targets
    for (let attempt = 0; attempt < 5; attempt++) {
      const overlaps = this.targets.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + r + 18);
      if (!overlaps) break;
      x = marginX + Math.random() * Math.max(40, this.width - marginX * 2);
      y = minY + Math.random() * (maxY - minY);
    }

    this.targets.push({
      def,
      x,
      y,
      r,
      age: 0,
      ttl: def.ttl,
      hitTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  _update(dt) {
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0 && !this.finished) {
      this.finished = true;
      this.stop();
      this._emitHud();
      this.onComplete({
        score: this.score,
        hits: this.hits,
        misses: this.misses,
        shots: this.shots,
      });
      return;
    }

    this._spawnTimer -= dt;
    if (this.timeLeft <= 5 && !this.panicTriggered) {
      this.panicTriggered = true;
      this.onPanicMode();
    }
    if (this._spawnTimer <= 0) {
      this._spawnTarget();
      this._spawnTimer = this.timeLeft <= 5 ? 0.36 + Math.random() * 0.2 : 0.7 + Math.random() * 0.45;
    }

    // Update targets
    for (const t of this.targets) {
      t.age += dt;
      t.bobPhase += dt * 4;
      if (t.hitTimer > 0) t.hitTimer -= dt;
    }
    this.targets = this.targets.filter((t) => t.age < t.ttl && t.hitTimer >= 0);

    // Update snowballs
    for (const sb of this.snowballs) {
      sb.t += dt / sb.duration;
      const p = Math.min(1, sb.t);
      const arc = Math.sin(p * Math.PI) * 56;
      sb.x = sb.startX + (sb.targetX - sb.startX) * p;
      sb.y = sb.startY + (sb.targetY - sb.startY) * p - arc;
      sb.trail.push({ x: sb.x, y: sb.y, r: 16 * (1 - p * 0.55) });
      if (sb.trail.length > 8) sb.trail.shift();

      if (p >= 1) {
        this._resolveImpact(sb.targetX, sb.targetY);
      }
    }
    this.snowballs = this.snowballs.filter((sb) => sb.t < 1);

    // Update impact clouds
    for (const imp of this.impacts) {
      imp.age += dt;
    }
    this.impacts = this.impacts.filter((imp) => imp.age < 0.35);

    // Update floating score/miss popups
    for (const pop of this.popups) {
      pop.age += dt;
      pop.y -= 42 * dt;
    }
    this.popups = this.popups.filter((pop) => pop.age < 0.85);

    this._emitHud();
  }

  _resolveImpact(x, y) {
    // Check collision against active targets (top-most first)
    let hitTarget = null;
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      if (t.hitTimer > 0) continue;
      const dist = Math.hypot(x - t.x, y - t.y);
      if (dist <= t.r + 14) {
        hitTarget = t;
        this.targets.splice(i, 1);
        break;
      }
    }

    this.impacts.push({ x, y, age: 0, hit: Boolean(hitTarget) });

    if (hitTarget) {
      this.hits += 1;
      this.score += hitTarget.def.points;
      const lines = hitTarget.def.hitLines || [`+${hitTarget.def.points}`];
      const text = lines[Math.floor(Math.random() * lines.length)];
      this.popups.push({
        x,
        y: y - 18,
        text,
        color: hitTarget.def.bonus ? '#FFD166' : '#85D9A4',
        age: 0,
      });
      if (this.sound) this.sound.playHit(hitTarget.def.bonus);
    } else {
      this.misses += 1;
      const missText = MISS_LINES[Math.floor(Math.random() * MISS_LINES.length)];
      this.popups.push({
        x,
        y: y - 14,
        text: missText,
        color: '#FF75A9',
        age: 0,
      });
      if (this.sound) this.sound.playMiss();
    }
  }

  _emitHud() {
    this.onHudUpdate({
      score: this.score,
      timeLeft: Math.ceil(this.timeLeft),
      hits: this.hits,
      misses: this.misses,
    });
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw targets
    this.targets.forEach((t, idx) => {
      const popIn = Math.min(1, t.age / 0.18);
      const fadeOut = t.ttl - t.age < 0.2 ? Math.max(0, (t.ttl - t.age) / 0.2) : 1;
      const bobY = Math.sin(t.bobPhase) * 4;

      ctx.save();
      ctx.globalAlpha = popIn * fadeOut;
      ctx.translate(t.x, t.y + bobY);
      const s = 0.65 + 0.35 * popIn;
      ctx.scale(s, s);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(16, 29, 56, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, t.r * 0.92, t.r * 0.68, t.r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (t.def.kind === 'sprite' && this._sprites[t.def.key]) {
        const img = this._sprites[t.def.key];
        const aspect = img.width / img.height;
        const drawH = t.r * 2.15;
        const drawW = drawH * aspect;
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else if (t.def.kind === 'canvas_penguin') {
        this._drawCanvasPenguin(ctx, t.r);
      } else if (t.def.kind === 'canvas_clock') {
        this._drawCanvasClock(ctx, t.r, t.bobPhase);
      } else {
        this._drawCanvasSnowman(ctx, t.r);
      }

      // Visual tap-cue ring & hand on first target until player takes their first shot
      if (this.shots === 0 && idx === 0) {
        const pulse = 1 + Math.sin(t.bobPhase * 1.5) * 0.12;
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, t.r * 1.18 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👆', t.r * 0.45, t.r * 0.85 + Math.sin(t.bobPhase * 2) * 6);
      }

      ctx.restore();
    });

    // Midnight Panic banner in last 5 seconds
    if (this.timeLeft <= 5 && this.timeLeft > 0) {
      ctx.save();
      const panicSize = Math.min(26, Math.max(16, Math.floor(this.width * 0.052)));
      ctx.font = `700 ${panicSize}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FF75A9';
      ctx.strokeStyle = '#101D38';
      ctx.lineWidth = 4;
      const panicMsg = 'MIDNIGHT PANIC!! THROW FASTER!!';
      ctx.strokeText(panicMsg, this.width / 2, 92);
      ctx.fillText(panicMsg, this.width / 2, 92);
      ctx.restore();
    }

    // Draw snowballs & motion trails
    for (const sb of this.snowballs) {
      for (let i = 0; i < sb.trail.length; i++) {
        const tr = sb.trail[i];
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(102, 201, 237, ${(i + 1) / (sb.trail.length * 2.5)})`;
        ctx.fill();
      }
      const p = Math.min(1, sb.t);
      const radius = 18 * (1 - p * 0.45);
      const grad = ctx.createRadialGradient(sb.x - radius * 0.3, sb.y - radius * 0.3, 2, sb.x, sb.y, radius);
      grad.addColorStop(0, '#F7FBFF');
      grad.addColorStop(0.75, '#DFF3FC');
      grad.addColorStop(1, '#66C9ED');
      ctx.beginPath();
      ctx.arc(sb.x, sb.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Draw impact puffs
    for (const imp of this.impacts) {
      const k = imp.age / 0.35;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = imp.hit ? '#FFD166' : '#F7FBFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, 10 + k * 34, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const d = 8 + k * 28;
        ctx.fillStyle = imp.hit && i % 2 === 0 ? '#FFD166' : '#F7FBFF';
        ctx.beginPath();
        ctx.arc(imp.x + Math.cos(a) * d, imp.y + Math.sin(a) * d, 4 * (1 - k), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw floating score/miss popups
    for (const pop of this.popups) {
      const alpha = 1 - pop.age / 0.85;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 22px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#101D38';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  /** Temporary Canvas-drawn Dancing Penguin (smaller than Pip, golden bow tie) */
  _drawCanvasPenguin(ctx, r) {
    // Body
    ctx.fillStyle = '#293449';
    ctx.beginPath();
    ctx.ellipse(0, 4, r * 0.68, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    // White belly
    ctx.fillStyle = '#F7FBFF';
    ctx.beginPath();
    ctx.ellipse(0, 10, r * 0.44, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    // Flippers out (dancing pose)
    ctx.fillStyle = '#293449';
    ctx.beginPath();
    ctx.ellipse(-r * 0.68, -4, r * 0.24, r * 0.12, -0.5, 0, Math.PI * 2);
    ctx.ellipse(r * 0.68, -10, r * 0.24, r * 0.12, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Eyes & Beak
    ctx.fillStyle = '#101D38';
    ctx.beginPath();
    ctx.arc(-8, -16, 4, 0, Math.PI * 2);
    ctx.arc(8, -16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();
    // Golden party bow tie
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-11, -2);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.moveTo(0, 4);
    ctx.lineTo(11, -2);
    ctx.lineTo(11, 10);
    ctx.closePath();
    ctx.fill();
  }

  /** Temporary Canvas-drawn 2026 Alarm Clock target */
  _drawCanvasClock(ctx, r, phase) {
    const wiggle = Math.sin(phase * 3) * 0.14;
    ctx.rotate(wiggle);
    // Alarm bells
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(-r * 0.55, -r * 0.65, r * 0.24, 0, Math.PI * 2);
    ctx.arc(r * 0.55, -r * 0.65, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    // Clock body
    ctx.fillStyle = '#FF75A9';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7FBFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#152A50';
    ctx.font = '700 18px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2026', 0, 2);
  }

  /** Temporary Canvas-drawn Friendly Snowman (mint-green earmuffs, blue buttons, no hat/scarf) */
  _drawCanvasSnowman(ctx, r) {
    // Lower & upper snowball
    ctx.fillStyle = '#F7FBFF';
    ctx.beginPath();
    ctx.arc(0, r * 0.28, r * 0.58, 0, Math.PI * 2);
    ctx.arc(0, -r * 0.35, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    // Mint-green earmuffs
    ctx.strokeStyle = '#85D9A4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -r * 0.38, r * 0.45, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#85D9A4';
    ctx.beginPath();
    ctx.arc(-r * 0.44, -r * 0.35, 9, 0, Math.PI * 2);
    ctx.arc(r * 0.44, -r * 0.35, 9, 0, Math.PI * 2);
    ctx.fill();
    // Blue buttons
    ctx.fillStyle = '#66C9ED';
    ctx.beginPath();
    ctx.arc(0, r * 0.14, 4.5, 0, Math.PI * 2);
    ctx.arc(0, r * 0.34, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Eyes & tiny carrot nose
    ctx.fillStyle = '#293449';
    ctx.beginPath();
    ctx.arc(-7, -r * 0.42, 3.2, 0, Math.PI * 2);
    ctx.arc(7, -r * 0.42, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.34);
    ctx.lineTo(12, -r * 0.3);
    ctx.lineTo(0, -r * 0.26);
    ctx.closePath();
    ctx.fill();
  }
}
