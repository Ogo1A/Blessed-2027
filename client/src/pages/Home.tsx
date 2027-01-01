import { useEffect, useRef } from "react";
import { Sparkles, Shield, Cross } from "lucide-react";

/* ---------------------------------- types --------------------------------- */

type Particle = {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number;
  color: string; twinkle: boolean;
};

type Rocket = {
  x: number; y: number; targetY: number; vy: number;
  hue: number; trail: Particle[];
};

/* ------------------------------- fireworks -------------------------------- */

const GOLD_HUES = [42, 46, 50, 38]; // warm golds
const EXTRA_HUES = [265, 320, 200, 350, 150, 42];

function makeBurst(x: number, y: number, hue: number, count: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.2 + Math.random() * 4.6;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.6,
      life: 0,
      maxLife: 55 + Math.random() * 55,
      size: 1 + Math.random() * 2.2,
      color: `hsl(${hue + (Math.random() * 24 - 12)}, 95%, ${62 + Math.random() * 22}%)`,
      twinkle: Math.random() > 0.55,
    });
  }
  return particles;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const launchRef = useRef<(x?: number, y?: number, barrage?: boolean) => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // stars
    const stars = Array.from({ length: 130 }, () => ({
      x: Math.random(), y: Math.random() * 0.75,
      r: Math.random() * 1.3 + 0.3, p: Math.random() * Math.PI * 2,
    }));

    let rockets: Rocket[] = [];
    let particles: Particle[] = [];
    let raf = 0;
    let lastAuto = 0;

    const launch = (x?: number, y?: number, barrage = false) => {
      const count = barrage ? 7 : 1;
      for (let i = 0; i < count; i++) {
        const rx = x !== undefined ? Math.max(30, Math.min(w - 30, x + (Math.random() * 220 - 110))) : 60 + Math.random() * (w - 120);
        const ry = y !== undefined ? Math.max(60, Math.min(h * 0.55, y + (Math.random() * 120 - 60))) : 70 + Math.random() * h * 0.28;
        rockets.push({
          x: rx, y: h + 10, targetY: ry,
          vy: -(9.5 + Math.random() * 3.5),
          hue: Math.random() > 0.35
            ? GOLD_HUES[Math.floor(Math.random() * GOLD_HUES.length)]
            : EXTRA_HUES[Math.floor(Math.random() * EXTRA_HUES.length)],
          trail: [],
        });
      }
    };
    launchRef.current = launch;

    const onTap = (e: PointerEvent) => {
      // ignore taps on links/buttons (they handle themselves)
      const t = e.target as HTMLElement;
      if (t.closest("a, button")) return;
      launch(e.clientX, e.clientY);
    };
    window.addEventListener("pointerdown", onTap);

    const loop = (t: number) => {
      ctx.clearRect(0, 0, w, h);

      // stars
      for (const s of stars) {
        const a = reduced ? 0.55 : 0.35 + 0.35 * Math.abs(Math.sin(t / 1600 + s.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#dbe7ff";
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // auto-launch roughly every 1.6s (respecting reduced motion)
      if (!reduced && t - lastAuto > 1600 && rockets.length < 4) {
        lastAuto = t;
        launch();
      }

      // rockets
      rockets = rockets.filter((r) => {
        r.y += r.vy;
        r.trail.push({ x: r.x, y: r.y, vx: 0, vy: 0.4, life: 0, maxLife: 16, size: 1.6, color: `hsl(${r.hue},95%,75%)`, twinkle: false });
        if (r.trail.length > 14) r.trail.shift();
        for (const p of r.trail) {
          ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife) * 0.8;
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
          p.life++;
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = `hsl(${r.hue},100%,82%)`;
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2); ctx.fill();
        if (r.y <= r.targetY) {
          particles = particles.concat(makeBurst(r.x, r.y, r.hue, 70 + Math.floor(Math.random() * 40)));
          return false;
        }
        return true;
      });

      // particles
      particles = particles.filter((p) => {
        p.life++;
        if (p.life >= p.maxLife) return false;
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.035; p.vx *= 0.985; p.vy *= 0.99;
        const fade = 1 - p.life / p.maxLife;
        const tw = p.twinkle ? (0.55 + 0.45 * Math.abs(Math.sin(p.life * 0.35))) : 1;
        ctx.globalAlpha = Math.max(0, fade) * tw;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * fade + 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        return true;
      });
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // opening volley
    if (!reduced) {
      launch(w * 0.18, h * 0.22);
      setTimeout(() => launch(w * 0.82, h * 0.2), 350);
      setTimeout(() => launch(w * 0.5, h * 0.16), 700);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onTap);
    };
  }, []);

  const barrage = () => launchRef.current(undefined, undefined, true);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050b1f] text-white">
      {/* night-sky gradient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 55% at 50% 0%, #16294f 0%, #0a1730 45%, #050b1f 78%), linear-gradient(#050b1f,#050b1f)",
        }}
      />
      {/* fireworks + stars */}
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-[1]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* ------------------------------- top bar ------------------------------- */}
        <header className="border-b border-[#d4af37]/20 bg-[#04081a]/70 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <a href="#top" className="flex items-center gap-2 text-[#e8c96a]">
              <Cross className="h-5 w-5" strokeWidth={2.2} />
              <span className="font-display text-sm font-bold tracking-[0.18em] sm:text-base">
                DARREN&nbsp;OGOLA
              </span>
            </a>
            <nav className="flex items-center gap-2 sm:gap-6" aria-label="Page sections">
              <a href="#top" className="hidden text-sm text-amber-100/80 transition hover:text-[#e8c96a] sm:inline">
                Home
              </a>
              <a href="#prayer" className="hidden text-sm text-amber-100/80 transition hover:text-[#e8c96a] sm:inline">
                The Prayer
              </a>
              <a href="#wish" className="hidden text-sm text-amber-100/80 transition hover:text-[#e8c96a] md:inline">
                New Year Wish
              </a>
              <button
                type="button"
                onClick={barrage}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/50 bg-[#d4af37]/15 px-3 py-1.5 text-xs font-medium text-[#f3d98b] transition hover:bg-[#d4af37]/30 sm:text-sm"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Click anywhere for fireworks
              </button>
            </nav>
          </div>
        </header>

        {/* --------------------------------- hero -------------------------------- */}
        <main id="top" className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-4 pt-14 sm:pt-20">
          <p className="rise mb-4 flex items-center gap-2 text-[11px] font-semibold tracking-[0.35em] text-[#e8c96a]/90 uppercase" style={{ animationDelay: "0.05s" }}>
            <Sparkles className="h-3.5 w-3.5" /> Happy New Year <Sparkles className="h-3.5 w-3.5" />
          </p>

          <h1
            className="rise gold-text font-display text-center text-5xl leading-[1.05] font-bold sm:text-7xl"
            style={{ animationDelay: "0.15s" }}
          >
            A Blessed 2027
          </h1>

          <p
            className="rise font-serif-body mt-4 text-center text-xl text-amber-50/90 italic sm:text-2xl"
            style={{ animationDelay: "0.25s" }}
          >
            Wishing everyone peace, health and joy in the new year
          </p>

          {/* divider */}
          <div aria-hidden className="rise mt-6 flex items-center gap-3 text-[#d4af37]" style={{ animationDelay: "0.35s" }}>
            <span className="h-px w-24 bg-gradient-to-r from-transparent to-[#d4af37]/80 sm:w-40" />
            <Sparkles className="h-4 w-4" />
            <span className="h-px w-24 bg-gradient-to-l from-transparent to-[#d4af37]/80 sm:w-40" />
          </div>

          {/* ------------------------------ prayer card ------------------------------ */}
          <section
            id="prayer"
            aria-label="Prayer to Saint Michael the Archangel"
            className="rise relative mt-10 w-full max-w-2xl scroll-mt-24"
            style={{ animationDelay: "0.45s" }}
          >
            <div className="rounded-2xl border border-[#d4af37]/60 bg-[#081226]/85 p-[6px] shadow-[0_0_60px_rgba(212,175,55,0.18)] backdrop-blur-sm">
              <div className="relative rounded-xl border border-[#d4af37]/35 px-5 py-9 text-center sm:px-12 sm:py-11">
                {/* corner flourishes */}
                <Corner className="top-2 left-2" />
                <Corner className="top-2 right-2 -scale-x-100" />
                <Corner className="bottom-2 left-2 -scale-y-100" />
                <Corner className="right-2 bottom-2 -scale-x-100 -scale-y-100" />

                {/* emblem */}
                <div aria-hidden className="mb-5 flex flex-col items-center text-[#e8c96a]">
                  <Cross className="h-5 w-5" strokeWidth={2} />
                  <div className="mt-1 flex items-center gap-2">
                    <Wing />
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#d4af37]/50 bg-[#d4af37]/10">
                      <Shield className="h-6 w-6" strokeWidth={1.8} />
                    </span>
                    <Wing flip />
                  </div>
                </div>

                <h2 className="font-display text-lg font-bold tracking-[0.12em] text-[#f0d48a] uppercase sm:text-xl">
                  Prayer to Saint Michael the Archangel
                </h2>

                <blockquote className="font-serif-body mt-5 space-y-0 text-[1.05rem] leading-relaxed text-amber-50/95 sm:text-xl sm:leading-[1.75]">
                  <p>Saint Michael Archangel, defend us in battle,</p>
                  <p>be our protection against the wickedness and snares of the devil;</p>
                  <p>may God rebuke him, we humbly pray; and do thou,</p>
                  <p>O Prince of the heavenly host, by the power of God,</p>
                  <p>cast into hell Satan and all the evil spirits who prowl through the world</p>
                  <p>seeking the ruin of souls. Amen.</p>
                </blockquote>

                <p className="font-serif-body mt-6 text-base text-[#e8c96a]/90 italic sm:text-lg">
                  With faith and prayers for the year ahead — Darren Ogola
                </p>
              </div>
            </div>
          </section>

          {/* ------------------------------ new year wish ------------------------------ */}
          <section id="wish" className="rise mt-10 max-w-xl scroll-mt-24 text-center" style={{ animationDelay: "0.55s" }}>
            <p className="font-serif-body text-lg leading-relaxed text-amber-100/85 italic sm:text-xl">
              May 2027 bring you and your family good health, quiet peace, and every blessing —
              protected always by Saint Michael and guided by God.
            </p>
          </section>

          <button
            type="button"
            onClick={barrage}
            className="rise mt-8 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/60 bg-[#d4af37]/15 px-5 py-2.5 text-sm font-medium text-[#f3d98b] shadow-[0_0_24px_rgba(212,175,55,0.25)] transition hover:bg-[#d4af37]/30"
            style={{ animationDelay: "0.65s" }}
          >
            <Sparkles className="h-4 w-4" />
            Click anywhere on screen to launch extra fireworks
            <Sparkles className="h-4 w-4" />
          </button>

          <p className="mt-3 pb-10 text-xs text-amber-100/50">
            Tip: tap or click anywhere in the sky
          </p>
        </main>

        {/* -------------------------------- footer -------------------------------- */}
        <footer className="relative border-t border-[#d4af37]/15 bg-[#04081a]/70 py-5 backdrop-blur-sm">
          <p className="px-4 text-center text-xs text-amber-100/60 sm:text-sm">
            © 2027 Darren Ogola • A Blessed and Peaceful New Year • May God bless and protect you
          </p>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------- decorations ------------------------------ */

function Corner({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      className={`absolute h-10 w-10 text-[#d4af37]/70 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M4 44 V14 Q4 4 14 4 H44" />
      <path d="M10 44 V18 Q10 10 18 10 H44" opacity="0.55" />
      <circle cx="10" cy="10" r="2" fill="currentColor" stroke="none" />
      <path d="M16 22 l1.6 3.4 L21 27 l-3.4 1.6 L16 32 l-1.6-3.4 L11 27 l3.4-1.6 Z" fill="currentColor" stroke="none" opacity="0.8" />
    </svg>
  );
}

function Wing({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 20"
      className={`h-5 w-10 text-[#d4af37]/80 ${flip ? "-scale-x-100" : ""}`}
      fill="currentColor"
    >
      <path d="M38 18 C26 16 12 10 2 2 C10 12 20 17 34 19 Z" opacity="0.9" />
      <path d="M38 13 C28 11 18 7 10 2 C18 9 27 12 36 14 Z" opacity="0.55" />
    </svg>
  );
}
