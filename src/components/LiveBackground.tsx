import { useEffect, useRef } from 'react';
import type { BackgroundDensity, BackgroundMotionSpeed, BackgroundStyle } from '../types/portfolio';
import { hexToRgba, normalizeBackgroundStyle } from '../utils/theme';

interface LiveBackgroundProps {
  style: BackgroundStyle;
  isDark: boolean;
  accentHex: string;
  motionSpeed?: BackgroundMotionSpeed;
  density?: BackgroundDensity;
  interactive?: boolean;
}

interface PrismEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  drx: number;
  dry: number;
  drz: number;
  kind: 'octa' | 'diamond' | 'cube';
}

interface MeshNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

interface RippleEntity {
  x: number;
  y: number;
  r: number;
  maxR: number;
  speed: number;
  alpha: number;
}

interface BokehEntity {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  layer: number;
}

const OCTA_VERTS: [number, number, number][] = [
  [0, 1.25, 0],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
  [0, 0, -1],
  [0, -1.25, 0],
];
const OCTA_FACES: [number, number, number][] = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 1],
  [5, 2, 1],
  [5, 3, 2],
  [5, 4, 3],
  [5, 1, 4],
];

const CUBE_VERTS: [number, number, number][] = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
const CUBE_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function rotatePoint(
  p: [number, number, number],
  rx: number,
  ry: number,
  rz: number
): [number, number, number] {
  const [x0, y0, z0] = p;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y1 = y0 * cx - z0 * sx;
  const z1 = y0 * sx + z0 * cx;

  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x2 = x0 * cy + z1 * sy;
  const z2 = -x0 * sy + z1 * cy;

  const cz = Math.cos(rz), sz = Math.sin(rz);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;

  return [x3, y3, z2];
}

export function LiveBackground({
  style,
  isDark,
  accentHex,
  motionSpeed = 'balanced',
  density = 'medium',
  interactive = true,
}: LiveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeMode = normalizeBackgroundStyle(style);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const speedMult =
      prefersReduced || motionSpeed === 'still'
        ? 0
        : motionSpeed === 'calm'
          ? 0.45
          : motionSpeed === 'dynamic'
            ? 1.65
            : 1.0;

    const densityMult = density === 'low' ? 0.6 : density === 'high' ? 1.45 : 1.0;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: width * 0.5, y: height * 0.4, tx: width * 0.5, ty: height * 0.4, active: false };
    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.tx = width * 0.5;
      pointer.ty = height * 0.4;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    // Seed entities cleanly per mode
    const prismCount = Math.round(14 * densityMult);
    const prisms: PrismEntity[] = Array.from({ length: prismCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0.4 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 16,
      size: 24 + Math.random() * 44,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      drx: (Math.random() - 0.5) * 0.45,
      dry: (Math.random() - 0.5) * 0.55,
      drz: (Math.random() - 0.5) * 0.35,
      kind: i % 3 === 0 ? 'cube' : i % 2 === 0 ? 'octa' : 'diamond',
    }));

    const nodeCount = Math.round(52 * densityMult);
    const nodes: MeshNode[] = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 24,
      vy: (Math.random() - 0.5) * 24,
      r: 1.6 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
    }));

    const rippleCount = Math.round(9 * densityMult);
    const ripples: RippleEntity[] = Array.from({ length: rippleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: (i / rippleCount) * 260,
      maxR: 220 + Math.random() * 240,
      speed: 22 + Math.random() * 22,
      alpha: 0.25 + Math.random() * 0.25,
    }));

    const bokehCount = Math.round(28 * densityMult);
    const bokehs: BokehEntity[] = Array.from({ length: bokehCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 22 + Math.random() * 72,
      vy: -(10 + Math.random() * 18),
      vx: (Math.random() - 0.5) * 8,
      phase: Math.random() * Math.PI * 2,
      layer: 0.5 + Math.random() * 0.8,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt * speedMult;

      // Smooth pointer interpolation
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      const pxNorm = (pointer.x / Math.max(width, 1) - 0.5) * (interactive ? 1 : 0);
      const pyNorm = (pointer.y / Math.max(height, 1) - 0.5) * (interactive ? 1 : 0);

      ctx.clearRect(0, 0, width, height);

      // Base soft ambient gradient wash
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        bgGrad.addColorStop(0, '#040813');
        bgGrad.addColorStop(0.55, '#071022');
        bgGrad.addColorStop(1, '#08172b');
      } else {
        bgGrad.addColorStop(0, '#f7fbff');
        bgGrad.addColorStop(0.5, '#eef6fd');
        bgGrad.addColorStop(1, '#f8fafc');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric aura glow
      const glowX = width * (0.28 + pxNorm * 0.08);
      const glowY = height * (0.22 + pyNorm * 0.08);
      const aura = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, Math.max(width, height) * 0.65);
      aura.addColorStop(0, hexToRgba(accentHex, isDark ? 0.17 : 0.16));
      aura.addColorStop(0.55, hexToRgba(accentHex, isDark ? 0.06 : 0.05));
      aura.addColorStop(1, hexToRgba(accentHex, 0));
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      if (activeMode === 'crystal-prisms') {
        for (const p of prisms) {
          p.x += p.vx * dt * speedMult;
          p.y += p.vy * dt * speedMult;
          p.rx += p.drx * dt * speedMult;
          p.ry += p.dry * dt * speedMult;
          p.rz += p.drz * dt * speedMult;

          if (p.x < -100) p.x = width + 100;
          if (p.x > width + 100) p.x = -100;
          if (p.y < -100) p.y = height + 100;
          if (p.y > height + 100) p.y = -100;

          const cx = p.x + pxNorm * 55 * p.z;
          const cy = p.y + pyNorm * 45 * p.z;
          const scale = p.size * p.z;

          if (p.kind === 'cube') {
            const proj = CUBE_VERTS.map((v) => {
              const [rx, ry, rz] = rotatePoint(v, p.rx, p.ry, p.rz);
              const persp = 3.2 / (3.2 - rz * 0.65);
              return [cx + rx * scale * 0.65 * persp, cy + ry * scale * 0.65 * persp] as [number, number];
            });
            ctx.strokeStyle = hexToRgba(accentHex, isDark ? 0.28 : 0.24);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            for (const [a, b] of CUBE_EDGES) {
              ctx.moveTo(proj[a][0], proj[a][1]);
              ctx.lineTo(proj[b][0], proj[b][1]);
            }
            ctx.stroke();
          } else {
            const proj = OCTA_VERTS.map((v) => {
              const [rx, ry, rz] = rotatePoint(v, p.rx, p.ry, p.rz);
              const persp = 3.2 / (3.2 - rz * 0.65);
              return [cx + rx * scale * persp, cy + ry * scale * persp, rz] as [number, number, number];
            });
            for (let fi = 0; fi < OCTA_FACES.length; fi++) {
              const [a, b, c] = OCTA_FACES[fi];
              const avgZ = (proj[a][2] + proj[b][2] + proj[c][2]) / 3;
              if (avgZ < -0.35) continue;
              const shade = Math.max(0.03, Math.min(0.22, 0.1 + avgZ * 0.08));
              ctx.beginPath();
              ctx.moveTo(proj[a][0], proj[a][1]);
              ctx.lineTo(proj[b][0], proj[b][1]);
              ctx.lineTo(proj[c][0], proj[c][1]);
              ctx.closePath();
              ctx.fillStyle =
                fi % 2 === 0
                  ? hexToRgba(accentHex, isDark ? shade : shade * 0.85)
                  : isDark
                    ? `rgba(255,255,255,${shade * 0.35})`
                    : `rgba(255,255,255,${shade * 1.4})`;
              ctx.fill();
              ctx.strokeStyle = hexToRgba(accentHex, isDark ? 0.28 : 0.24);
              ctx.lineWidth = 0.85;
              ctx.stroke();
            }
          }
        }
      } else if (activeMode === 'aurora-silk') {
        const layers = Math.round(5 * densityMult);
        for (let l = 0; l < layers; l++) {
          const baseY = height * (0.22 + l * 0.16) + pyNorm * (24 + l * 10);
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width + 40; x += 36) {
            const wave =
              Math.sin(x * 0.0032 + elapsed * (0.5 + l * 0.12) + l * 1.3) * (42 + l * 8) +
              Math.cos(x * 0.0018 - elapsed * 0.35 + pxNorm * 2) * 28;
            ctx.lineTo(x, baseY + wave);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, baseY - 80, 0, height);
          grad.addColorStop(0, hexToRgba(accentHex, isDark ? 0.15 : 0.14));
          grad.addColorStop(0.55, hexToRgba(accentHex, isDark ? 0.04 : 0.04));
          grad.addColorStop(1, hexToRgba(accentHex, 0));
          ctx.fillStyle = grad;
          ctx.fill();

          // Luminous edge crest
          ctx.beginPath();
          for (let x = 0; x <= width + 40; x += 36) {
            const wave =
              Math.sin(x * 0.0032 + elapsed * (0.5 + l * 0.12) + l * 1.3) * (42 + l * 8) +
              Math.cos(x * 0.0018 - elapsed * 0.35 + pxNorm * 2) * 28;
            if (x === 0) ctx.moveTo(x, baseY + wave);
            else ctx.lineTo(x, baseY + wave);
          }
          ctx.strokeStyle = hexToRgba(accentHex, isDark ? 0.28 : 0.25);
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      } else if (activeMode === 'constellation-mesh') {
        const maxDist = 155;
        for (const n of nodes) {
          n.x += n.vx * dt * speedMult;
          n.y += n.vy * dt * speedMult;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist < maxDist) {
              const alpha = (1 - dist / maxDist) * (isDark ? 0.34 : 0.28);
              ctx.strokeStyle = hexToRgba(accentHex, alpha);
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
          if (interactive && pointer.active) {
            const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
            if (pd < 190) {
              ctx.strokeStyle = hexToRgba(accentHex, (1 - pd / 190) * 0.5);
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(accentHex, isDark ? 0.65 : 0.52);
          ctx.fill();
        }
      } else if (activeMode === 'kinetic-waves') {
        const cols = Math.round(30 * Math.sqrt(densityMult));
        const rows = Math.round(18 * Math.sqrt(densityMult));
        const fov = 420;
        const projected: { x: number; y: number; a: number }[][] = [];
        for (let r = 0; r < rows; r++) {
          const rowArr: { x: number; y: number; a: number }[] = [];
          const z = 140 + r * 36;
          for (let c = 0; c < cols; c++) {
            const x3d = (c - cols / 2) * 58 + pxNorm * 70;
            const waveY =
              Math.sin(c * 0.42 + elapsed * 1.35) * 22 +
              Math.cos(r * 0.48 - elapsed * 1.05) * 18;
            const y3d = 120 + waveY + pyNorm * 35;
            const scale = fov / (fov + z);
            rowArr.push({
              x: width * 0.5 + x3d * scale,
              y: height * 0.54 + y3d * scale,
              a: Math.max(0.08, 1 - r / rows) * (isDark ? 0.55 : 0.48),
            });
          }
          projected.push(rowArr);
        }
        ctx.lineWidth = 0.85;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const pt = projected[r][c];
            if (c < cols - 1) {
              const next = projected[r][c + 1];
              ctx.strokeStyle = hexToRgba(accentHex, pt.a * 0.65);
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y);
              ctx.lineTo(next.x, next.y);
              ctx.stroke();
            }
            if (r < rows - 1) {
              const down = projected[r + 1][c];
              ctx.strokeStyle = hexToRgba(accentHex, pt.a * 0.55);
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y);
              ctx.lineTo(down.x, down.y);
              ctx.stroke();
            }
            ctx.fillStyle = hexToRgba(accentHex, pt.a);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (activeMode === 'orbital-rings') {
        const cx = width * 0.5 + pxNorm * 36;
        const cy = height * 0.46 + pyNorm * 28;
        const rings = Math.round(6 * densityMult);
        for (let i = 0; i < rings; i++) {
          const rx = (150 + i * 78) * (width < 640 ? 0.65 : 1);
          const ry = rx * (0.36 + (i % 2) * 0.14);
          const tilt = (i % 2 === 0 ? 1 : -1) * (0.28 + i * 0.12) + Math.sin(elapsed * 0.25 + i) * 0.08;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(tilt);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = hexToRgba(accentHex, isDark ? 0.24 : 0.22);
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Orbiting glass node
          const angle = elapsed * (0.45 - i * 0.04) * (i % 2 === 0 ? 1 : -1) + i * 1.4;
          const nx = Math.cos(angle) * rx;
          const ny = Math.sin(angle) * ry;
          ctx.beginPath();
          ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(accentHex, isDark ? 0.85 : 0.72);
          ctx.fill();
          ctx.restore();
        }
      } else if (activeMode === 'caustic-ripples') {
        for (const rip of ripples) {
          rip.r += rip.speed * dt * speedMult;
          if (rip.r > rip.maxR) {
            rip.r = 8;
            rip.x = Math.random() * width;
            rip.y = Math.random() * height;
          }
          const progress = rip.r / rip.maxR;
          const alpha = (1 - progress) * rip.alpha * (isDark ? 0.85 : 0.75);
          ctx.beginPath();
          ctx.arc(rip.x + pxNorm * 25, rip.y + pyNorm * 25, rip.r, 0, Math.PI * 2);
          ctx.strokeStyle = hexToRgba(accentHex, alpha);
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(rip.x + pxNorm * 25, rip.y + pyNorm * 25, rip.r * 0.72, 0, Math.PI * 2);
          ctx.strokeStyle = hexToRgba(accentHex, alpha * 0.55);
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      } else if (activeMode === 'prism-bokeh') {
        for (const b of bokehs) {
          b.y += b.vy * dt * speedMult;
          b.x += (b.vx + Math.sin(elapsed * 0.6 + b.phase) * 8) * dt * speedMult;
          if (b.y < -b.r * 2) {
            b.y = height + b.r * 2;
            b.x = Math.random() * width;
          }
          if (b.x < -b.r * 2) b.x = width + b.r * 2;
          if (b.x > width + b.r * 2) b.x = -b.r * 2;

          const bx = b.x + pxNorm * 40 * b.layer;
          const by = b.y + pyNorm * 30 * b.layer;
          const g = ctx.createRadialGradient(bx - b.r * 0.25, by - b.r * 0.25, 2, bx, by, b.r);
          g.addColorStop(0, isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.65)');
          g.addColorStop(0.65, hexToRgba(accentHex, isDark ? 0.14 : 0.13));
          g.addColorStop(1, hexToRgba(accentHex, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = hexToRgba(accentHex, isDark ? 0.18 : 0.18);
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      } else if (activeMode === 'geometric-lattice') {
        const spacing = density === 'high' ? 95 : density === 'low' ? 150 : 120;
        const shiftX = ((elapsed * 16) % spacing) + pxNorm * 24;
        const shiftY = ((elapsed * 10) % spacing) + pyNorm * 20;
        ctx.strokeStyle = hexToRgba(accentHex, isDark ? 0.16 : 0.15);
        ctx.lineWidth = 1;
        for (let x = -spacing; x < width + spacing * 2; x += spacing) {
          for (let y = -spacing; y < height + spacing * 2; y += spacing) {
            const cx = x + shiftX;
            const cy = y + shiftY;
            const d = spacing * 0.28;
            ctx.beginPath();
            ctx.moveTo(cx, cy - d);
            ctx.lineTo(cx + d, cy);
            ctx.lineTo(cx, cy + d);
            ctx.lineTo(cx - d, cy);
            ctx.closePath();
            ctx.stroke();
          }
        }
      } else {
        // minimal-grid with smooth cursor spotlight
        const step = 32;
        for (let x = step / 2; x < width; x += step) {
          for (let y = step / 2; y < height; y += step) {
            const dist = interactive && pointer.active ? Math.hypot(x - pointer.x, y - pointer.y) : 999;
            const boost = Math.max(0, 1 - dist / 220);
            ctx.fillStyle = hexToRgba(accentHex, (isDark ? 0.18 : 0.16) + boost * 0.45);
            ctx.beginPath();
            ctx.arc(x, y, 1.1 + boost * 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [activeMode, isDark, accentHex, motionSpeed, density, interactive]);

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />
    </div>
  );
}
