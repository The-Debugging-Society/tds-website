/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";
import gsap from "gsap";

const POINTER_RADIUS = 135;
const FLAKES_MIN = 36;
const FLAKES_MAX = 78;

function drawCrystal(ctx, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i;
    const x = Math.cos(angle) * size;
    const y = Math.sin(angle) * size;
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    // Tiny side branches near the tip
    const bx = Math.cos(angle) * size * 0.62;
    const by = Math.sin(angle) * size * 0.62;
    const branchLen = size * 0.32;
    ctx.moveTo(bx, by);
    ctx.lineTo(
      bx + Math.cos(angle + 0.72) * branchLen,
      by + Math.sin(angle + 0.72) * branchLen
    );
    ctx.moveTo(bx, by);
    ctx.lineTo(
      bx + Math.cos(angle - 0.72) * branchLen,
      by + Math.sin(angle - 0.72) * branchLen
    );
  }
  ctx.stroke();
}

/**
 * Full-viewport interactive snowfall canvas: gentle drifting snow dots and
 * crystals that scatter in the pointer's wake and burst on click/tap.
 * Uses `pointer-events-none` so page controls and StringLine stay unobstructed.
 */
export function InteractiveSnowfall({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let flakes = [];
    let bursts = [];
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };

    const makeFlake = (randomY = true) => {
      const depth = 0.35 + Math.random() * 0.65;
      const isCrystal = Math.random() < 0.3;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20 - Math.random() * 40,
        vx: 0,
        vy: 0.45 + depth * 1.15,
        size: isCrystal ? 4.5 + depth * 5 : 1.1 + depth * 2.2,
        opacity: 0.18 + depth * 0.44,
        phase: Math.random() * Math.PI * 2,
        sway: 0.25 + depth * 0.55,
        spin: (Math.random() - 0.5) * 0.015,
        angle: Math.random() * Math.PI * 2,
        depth,
        isCrystal,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(
        FLAKES_MIN,
        Math.min(FLAKES_MAX, Math.round((width * height) / 18000))
      );
      flakes = Array.from({ length: targetCount }, () => makeFlake(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        const near = pointer.active ? Math.max(0, 1 - dist / POINTER_RADIUS) : 0;
        const alpha = Math.min(0.92, f.opacity + near * 0.35);

        ctx.save();
        ctx.translate(f.x, f.y);
        if (f.isCrystal) {
          ctx.rotate(f.angle);
          ctx.strokeStyle = near > 0.15
            ? `rgba(191, 219, 254, ${alpha})`
            : `rgba(226, 238, 255, ${alpha})`;
          ctx.lineWidth = Math.max(0.8, f.size * 0.12);
          ctx.lineCap = "round";
          drawCrystal(ctx, f.size);
        } else {
          ctx.fillStyle = near > 0.15
            ? `rgba(147, 197, 253, ${alpha})`
            : `rgba(239, 246, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(0, 0, f.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const p of bursts) {
        ctx.fillStyle = `rgba(219, 234, 254, ${p.life * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const step = () => {
      const t = performance.now() * 0.001;
      for (const f of flakes) {
        if (pointer.active) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < POINTER_RADIUS) {
            const force = (1 - dist / POINTER_RADIUS) ** 2;
            f.vx += (dx / dist) * force * 0.85 + pointer.vx * force * 0.16;
            f.vy += (dy / dist) * force * 0.55 + pointer.vy * force * 0.09;
            f.angle += force * 0.08 * Math.sign(pointer.vx || dx || 1);
          }
        }

        const drift = Math.sin(t * 0.9 + f.phase) * f.sway;
        f.vx *= 0.93;
        f.vy = f.vy * 0.96 + (0.45 + f.depth * 1.15) * 0.04;
        f.x += drift + f.vx;
        f.y += f.vy;
        f.angle += f.spin;

        if (f.y > height + 24) {
          Object.assign(f, makeFlake(false));
        } else if (f.x < -30) {
          f.x = width + 24;
        } else if (f.x > width + 30) {
          f.x = -24;
        }
      }

      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const p = bursts[i];
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.05;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.024;
        if (p.life <= 0) bursts.splice(i, 1);
      }

      pointer.vx *= 0.82;
      pointer.vy *= 0.82;
      draw();
    };

    const onMove = (e) => {
      if (pointer.active) {
        pointer.vx = Math.max(-28, Math.min(28, e.clientX - pointer.x));
        pointer.vy = Math.max(-28, Math.min(28, e.clientY - pointer.y));
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onLeave = () => {
      pointer.active = false;
    };

    const onDown = (e) => {
      const px = e.clientX;
      const py = e.clientY;
      for (const f of flakes) {
        const dx = f.x - px;
        const dy = f.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < POINTER_RADIUS * 1.45) {
          const force = (1 - dist / (POINTER_RADIUS * 1.45)) * 5.2;
          f.vx += (dx / dist) * force;
          f.vy += (dy / dist) * force - 0.8;
        }
      }
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const speed = 1.2 + Math.random() * 2.4;
        bursts.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 1.5 + Math.random() * 2.2,
          life: 1,
        });
      }
      if (bursts.length > 60) bursts.splice(0, bursts.length - 60);
    };

    resize();
    draw();
    if (reduce) {
      const onReduceResize = () => {
        resize();
        draw();
      };
      window.addEventListener("resize", onReduceResize);
      return () => window.removeEventListener("resize", onReduceResize);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });
    gsap.ticker.add(step);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      gsap.ticker.remove(step);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-10 h-full w-full ${className}`}
    />
  );
}

/**
 * Interactive piled snow cap resting across the top edge of a card.
 * Sweeping the pointer through the pile parts and scoops the snow, displacing
 * crests to the sides and kicking up sparkling powder puffs before gently
 * accumulating back to its natural drift shape.
 */
export function InteractiveSnowCap({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let cols = 0;
    let base = [];
    let current = [];
    let vel = [];
    let puffs = [];
    const baselineY = 34; // card top edge sits at y=34 inside the canvas
    const pointer = { x: -9999, y: -9999, px: -9999, py: -9999, inside: false };

    const computeBaseHeight = (t) => {
      // Smoothly taper snow thickness to 0 near the rounded card corners
      const edge = Math.min(1, t / 0.045, (1 - t) / 0.045);
      const envelope = edge * edge * (3 - 2 * edge);
      const mounds =
        11 +
        Math.sin(t * Math.PI * 3.1 + 0.4) * 4.5 +
        Math.sin(t * Math.PI * 7.4 - 0.8) * 2.8 +
        Math.sin(t * Math.PI * 13.7 + 1.2) * 1.4;
      return Math.max(0, mounds * envelope);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(48, Math.min(140, Math.round(width / 10)));
      base = new Float32Array(cols);
      current = new Float32Array(cols);
      vel = new Float32Array(cols);
      for (let i = 0; i < cols; i += 1) {
        const t = i / (cols - 1);
        const h = computeBaseHeight(t);
        base[i] = h;
        current[i] = h;
        vel[i] = 0;
      }
    };

    const spawnPuffs = (x, y, vx, count) => {
      for (let i = 0; i < count; i += 1) {
        puffs.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y - Math.random() * 4,
          vx: vx * 0.25 + (Math.random() - 0.5) * 2.4,
          vy: -1.1 - Math.random() * 2.4,
          size: 1.2 + Math.random() * 2.4,
          life: 1,
        });
      }
      if (puffs.length > 90) puffs.splice(0, puffs.length - 90);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const stepX = width / (cols - 1);

      // Soft icy glow right beneath the pile onto the card rim
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, baselineY + 3);
      for (let i = 0; i < cols; i += 1) {
        const x = i * stepX;
        const y = baselineY - current[i];
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * stepX;
          const prevY = baselineY - current[i - 1];
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      ctx.lineTo(width, baselineY + 3);
      // Slight soft scalloped bottom overhang hugging the card border
      for (let i = cols - 1; i >= 0; i -= 1) {
        const x = i * stepX;
        const sag = current[i] > 1.5 ? 2.5 + Math.sin(i * 0.65) * 1.4 : 0;
        ctx.lineTo(x, baselineY + sag);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baselineY - 22, 0, baselineY + 5);
      grad.addColorStop(0, "rgba(248, 252, 255, 0.96)");
      grad.addColorStop(0.55, "rgba(219, 234, 254, 0.9)");
      grad.addColorStop(0.88, "rgba(147, 197, 253, 0.62)");
      grad.addColorStop(1, "rgba(59, 130, 246, 0.14)");
      ctx.fillStyle = grad;
      ctx.fill();

      // Crisp frosty crest highlight along the top curve
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < cols; i += 1) {
        const x = i * stepX;
        const y = baselineY - current[i];
        if (i === 0) ctx.moveTo(x, y);
        else {
          const prevX = (i - 1) * stepX;
          const prevY = baselineY - current[i - 1];
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      ctx.stroke();
      ctx.restore();

      // Airborne snow puffs kicked off the pile
      for (const p of puffs) {
        ctx.fillStyle = `rgba(239, 246, 255, ${p.life * 0.9})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + p.life * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const disturbAt = (localX, localY, vx, strength, burstCount) => {
      const stepX = width / (cols - 1);
      const radiusCols = Math.max(4, Math.round(48 / stepX));
      const centerIdx = Math.round(localX / stepX);
      let kicked = false;
      for (let i = Math.max(1, centerIdx - radiusCols); i <= Math.min(cols - 2, centerIdx + radiusCols); i += 1) {
        const d = (i - centerIdx) / radiusCols;
        if (Math.abs(d) > 1) continue;
        // Depress center, push subtle crest outward on shoulders
        if (Math.abs(d) < 0.58) {
          const scoop = (1 - (d / 0.58) ** 2) * strength;
          current[i] = Math.max(0.4, current[i] - scoop);
          vel[i] -= scoop * 0.12;
          kicked = true;
        } else {
          const ridge = (1 - Math.abs(d)) * strength * 0.48;
          vel[i] += ridge * 0.28;
        }
      }
      if (kicked && burstCount > 0) {
        spawnPuffs(localX, Math.min(baselineY, Math.max(8, localY)), vx, burstCount);
      }
    };

    const step = () => {
      // Spring/neighbor smoothing so the pile behaves like soft powder and gently refills
      for (let i = 1; i < cols - 1; i += 1) {
        const restore = (base[i] - current[i]) * 0.008;
        const spread = ((current[i - 1] + current[i + 1]) * 0.5 - current[i]) * 0.08;
        vel[i] = (vel[i] + restore + spread) * 0.88;
      }
      for (let i = 1; i < cols - 1; i += 1) {
        current[i] = Math.max(0, Math.min(28, current[i] + vel[i]));
      }

      for (let i = puffs.length - 1; i >= 0; i -= 1) {
        const p = puffs[i];
        p.vy += 0.095;
        p.vx *= 0.96;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.025;
        if (p.life <= 0) puffs.splice(i, 1);
      }

      draw();
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const nearPile =
        lx >= -10 && lx <= rect.width + 10 && ly >= -18 && ly <= baselineY + 28;
      if (nearPile) {
        const vx = pointer.inside ? Math.max(-24, Math.min(24, lx - pointer.px)) : 0;
        const speed = Math.abs(vx);
        const strength = 1.6 + Math.min(4.2, speed * 0.28);
        const puffsCount = speed > 3 ? Math.min(5, Math.ceil(speed / 5)) : 1;
        disturbAt(lx, ly, vx, strength, puffsCount);
      }
      pointer.x = lx;
      pointer.y = ly;
      pointer.px = lx;
      pointer.py = ly;
      pointer.inside = nearPile;
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (lx >= -10 && lx <= rect.width + 10 && ly >= -24 && ly <= baselineY + 34) {
        disturbAt(lx, ly, (Math.random() - 0.5) * 6, 6.2, 12);
      }
    };

    resize();
    draw();
    if (reduce) {
      const onReduceResize = () => {
        resize();
        draw();
      };
      window.addEventListener("resize", onReduceResize);
      return () => window.removeEventListener("resize", onReduceResize);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    gsap.ticker.add(step);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      gsap.ticker.remove(step);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute -top-[34px] left-3 right-3 z-20 h-[56px] w-[calc(100%-1.5rem)] ${className}`}
    />
  );
}
