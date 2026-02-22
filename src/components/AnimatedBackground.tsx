import { useEffect, useState } from "react";

export function AnimatedBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Base gradient animé */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-[hsl(var(--primary)/0.08)] dark:to-[hsl(var(--primary)/0.12)] animate-gradient-shift" />

      {/* Orbes animés - mouvement fluide */}
      <div
        className="absolute -left-32 top-0 w-[550px] h-[550px] rounded-full blur-3xl animate-float-drift opacity-70"
        style={{ backgroundColor: "hsl(var(--primary) / 0.18)" }}
      />
      <div
        className="absolute top-1/3 -right-24 w-[450px] h-[450px] rounded-full blur-3xl animate-float-slow opacity-60"
        style={{
          backgroundColor: "hsl(var(--accent) / 0.15)",
          animationDelay: "-3s",
        }}
      />
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-3xl animate-float-drift opacity-50"
        style={{
          backgroundColor: "hsl(var(--primary) / 0.15)",
          animationDelay: "-5s",
        }}
      />
      <div
        className="absolute top-2/3 left-20 w-[300px] h-[300px] rounded-full blur-3xl animate-pulse-glow opacity-50"
        style={{ backgroundColor: "hsl(var(--accent) / 0.12)" }}
      />

      {/* Motif de points pulsant */}
      <div
        className="absolute inset-0 animate-dots-pulse"
        style={{
          backgroundImage:
            "radial-gradient(hsl(var(--primary) / 0.2) 1.5px, transparent 1.5px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Particules flottantes */}
      <div className="absolute inset-0">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full animate-particle-float"
            style={{
              left: `${(i * 5) % 100}%`,
              top: `${5 + (i % 7) * 14}%`,
              width: i % 2 === 0 ? 5 : 3,
              height: i % 2 === 0 ? 5 : 3,
              animationDelay: `${i * 0.35}s`,
              animationDuration: `${6 + (i % 5)}s`,
              backgroundColor:
                i % 3 === 0
                  ? "hsl(var(--accent) / 0.25)"
                  : "hsl(var(--primary) / 0.3)",
            }}
          />
        ))}
      </div>

      {/* Bulles qui montent */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <div
            key={`rise-${i}`}
            className="absolute w-3 h-3 rounded-full animate-particle-rise"
            style={{
              left: `${12 + i * 15}%`,
              animationDelay: `${i * 2}s`,
              animationDuration: `${14 + i}s`,
              backgroundColor: "hsl(var(--primary) / 0.35)",
            }}
          />
        ))}
      </div>

      {/* Shimmer - flux lumineux */}
      <div
        className="absolute inset-0 opacity-[0.05] animate-shimmer bg-[length:200%_100%]"
        style={{
          backgroundImage: `linear-gradient(90deg, transparent, hsl(var(--primary) / 0.5), transparent, hsl(var(--accent) / 0.5), transparent)`,
        }}
      />

      {/* Overlays dégradés - couleurs douces sans vagues */}
      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-[hsl(var(--primary)/0.06)] to-transparent" />
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-[hsl(var(--accent)/0.04)] to-transparent" />
    </div>
  );
}
