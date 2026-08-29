import React, { useEffect, useRef } from 'react';
import { MatrixAlertMode } from '../game/BinaryMatrixTexture';

interface BinaryMatrixHUDOverlayProps {
  alertMode: MatrixAlertMode;
}

export const BinaryMatrixHUDOverlay: React.FC<BinaryMatrixHUDOverlayProps> = ({ alertMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const cols = 20;
    const drops = new Array(cols).fill(0).map(() => Math.random() * -100);
    const speeds = new Array(cols).fill(0).map(() => 3 + Math.random() * 6);

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(0, 0, w, h);

      ctx.font = 'bold 13px monospace';

      for (let i = 0; i < cols; i++) {
        // Place half columns on left margin (0 - 180px) and half on right margin (w - 180px - w)
        const isLeft = i < cols / 2;
        const x = isLeft ? i * 18 : w - 180 + (i - cols / 2) * 18;
        const y = drops[i];

        const char = Math.random() < 0.5 ? '0' : '1';

        if (alertMode === 'green') {
          const isHead = Math.random() < 0.1;
          ctx.fillStyle = isHead ? '#a7f3d0' : '#22c55e';
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = isHead ? 6 : 0;
        } else if (alertMode === 'yellow') {
          const isHead = Math.random() < 0.12;
          ctx.fillStyle = isHead ? '#fef08a' : '#eab308';
          ctx.shadowColor = '#eab308';
          ctx.shadowBlur = isHead ? 8 : 0;
        } else {
          // RED ALARM
          const isHead = Math.random() < 0.2;
          ctx.fillStyle = isHead ? '#fecdd3' : '#ef4444';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = isHead ? 10 : 2;
        }

        ctx.fillText(char, x, y);

        const speedMult = alertMode === 'red' ? 2.2 : alertMode === 'yellow' ? 1.4 : 1.0;
        drops[i] += speeds[i] * speedMult;

        if (drops[i] > h) {
          drops[i] = -20;
          speeds[i] = 3 + Math.random() * 6;
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [alertMode]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-20 opacity-40 mix-blend-screen"
    />
  );
};
