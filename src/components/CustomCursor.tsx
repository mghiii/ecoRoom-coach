import { useEffect, useState } from 'react';

export function CustomCursor() {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [clicking, setClicking] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);

      // Détecter les éléments interactifs sous le curseur
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const isInteractive =
        el?.matches('a, button, [role="button"], input, textarea, select, label, [tabindex]') ||
        el?.closest('a, button, [role="button"]');
      setHovering(!!isInteractive);
    };
    const down = () => setClicking(true);
    const up = () => setClicking(false);
    const leave = () => setVisible(false);
    const enter = () => setVisible(true);

    window.addEventListener('mousemove', move);
    window.addEventListener('mousedown', down);
    window.addEventListener('mouseup', up);
    document.addEventListener('mouseleave', leave);
    document.addEventListener('mouseenter', enter);

    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mousedown', down);
      window.removeEventListener('mouseup', up);
      document.removeEventListener('mouseleave', leave);
      document.removeEventListener('mouseenter', enter);
    };
  }, []);

  if (!visible) return null;

  const size = clicking ? 5 : hovering ? 12 : 8;
  const ringSize = clicking ? 20 : hovering ? 32 : 26;

  return (
    <>
      {/* Outer ring - eco glow */}
      <div
        className="fixed left-0 top-0 pointer-events-none z-[9999] rounded-full border-2 will-change-transform"
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`,
          width: ringSize,
          height: ringSize,
          borderColor: 'hsl(var(--primary) / 0.5)',
          boxShadow: '0 0 20px hsl(var(--primary) / 0.2), 0 0 40px hsl(var(--primary) / 0.1)',
          transition: 'width 0.15s, height 0.15s',
        }}
      />
      {/* Inner dot */}
      <div
        className="fixed left-0 top-0 pointer-events-none z-[10000] rounded-full will-change-transform"
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%) scale(${clicking ? 0.6 : 1})`,
          width: size,
          height: size,
          background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))',
          boxShadow: '0 0 12px hsl(var(--primary) / 0.4), 0 0 24px hsl(var(--accent) / 0.2), inset 0 0 8px rgba(255,255,255,0.15)',
          transition: 'width 0.15s, height 0.15s',
        }}
      />
    </>
  );
}
