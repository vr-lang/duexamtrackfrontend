import { useEffect, useRef } from 'react';

const CELL_SIZE = 28;
const FADE_DURATION_MS = 720;
const MAX_INTERPOLATION_STEPS = 28;
const NEO_PALETTE = [
  'rgba(255, 212, 38, 0.72)',  // neo-yellow
  'rgba(66, 185, 233, 0.68)',  // neo-blue
  'rgba(57, 213, 139, 0.68)',  // neo-green
  'rgba(184, 138, 245, 0.66)', // neo-purple
  'rgba(241, 122, 181, 0.66)'  // neo-pink
];

/**
 * Renders an interactive HTML5 canvas synced to the 28px Neo-Brutalist grid paper.
 * Moving a fine pointer colors traversed grid boxes with brand accents that fade out smoothly.
 */
export default function InteractiveGridBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const activeCells = new Map();
    let rafId = 0;
    let resizeRafId = 0;
    let colorCursor = 0;
    let lastCell = null;
    let lastStampTime = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      resizeRafId = 0;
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

    const handleResize = () => {
      if (!resizeRafId) {
        resizeRafId = window.requestAnimationFrame(resize);
      }
    };

    const stampCell = (col, row, now, paletteIdx) => {
      const key = `${col}:${row}`;
      const existing = activeCells.get(key);
      activeCells.set(key, {
        col,
        row,
        createdAt: now,
        colorIndex: existing ? existing.colorIndex : paletteIdx
      });
    };

    const drawFrame = (now) => {
      ctx.clearRect(0, 0, width, height);

      const scrollX = window.scrollX || 0;
      const scrollY = window.scrollY || 0;
      const duration = motionQuery.matches ? 260 : FADE_DURATION_MS;

      for (const [key, cell] of activeCells.entries()) {
        const age = now - cell.createdAt;
        if (age >= duration) {
          activeCells.delete(key);
          continue;
        }

        const progress = age / duration;
        // Ease-out curve for crisp Neo-Brutalist pop followed by smooth fade
        const alpha = Math.pow(1 - progress, 1.45);
        const x = cell.col * CELL_SIZE - scrollX;
        const y = cell.row * CELL_SIZE - scrollY;

        if (x + CELL_SIZE < 0 || y + CELL_SIZE < 0 || x > width || y > height) {
          continue;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = NEO_PALETTE[cell.colorIndex % NEO_PALETTE.length];
        ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.75, y + 0.75, CELL_SIZE - 1.5, CELL_SIZE - 1.5);
        ctx.restore();
      }

      if (activeCells.size > 0) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        rafId = 0;
      }
    };

    const ensureAnimating = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const docX = e.clientX + (window.scrollX || 0);
      const docY = e.clientY + (window.scrollY || 0);
      const col = Math.floor(docX / CELL_SIZE);
      const row = Math.floor(docY / CELL_SIZE);
      const now = performance.now();

      const sameCell = lastCell && lastCell.col === col && lastCell.row === row;
      if (sameCell && now - lastStampTime < 48) {
        return;
      }
      lastStampTime = now;

      if (!sameCell) {
        colorCursor = (colorCursor + 1) % NEO_PALETTE.length;
      }

      if (lastCell && !sameCell) {
        const dc = col - lastCell.col;
        const dr = row - lastCell.row;
        const steps = Math.min(Math.max(Math.abs(dc), Math.abs(dr)), MAX_INTERPOLATION_STEPS);

        if (steps > 1) {
          for (let i = 1; i <= steps; i += 1) {
            const interCol = Math.round(lastCell.col + (dc * i) / steps);
            const interRow = Math.round(lastCell.row + (dr * i) / steps);
            const stepColor = (colorCursor + i) % NEO_PALETTE.length;
            stampCell(interCol, interRow, now - (steps - i) * 14, stepColor);
          }
        } else {
          stampCell(col, row, now, colorCursor);
        }
      } else {
        stampCell(col, row, now, colorCursor);
      }

      lastCell = { col, row };
      ensureAnimating();
    };

    const handlePointerLeave = () => {
      lastCell = null;
    };

    const handleScroll = () => {
      if (activeCells.size > 0) {
        ensureAnimating();
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mouseleave', handlePointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0"
    />
  );
}
