import { useState, useEffect, useRef, useCallback } from "react";

/* ─────────────────────────────────────────────
   TOKENS
───────────────────────────────────────────── */
const C = {
  bg: "#09090B", fg: "#FAFAFA", muted: "#27272A",
  mutedFg: "#A1A1AA", accent: "#DFE104", border: "#3F3F46",
};
const F = "'Space Grotesk', sans-serif";

/* ─────────────────────────────────────────────
   DATA
───────────────────────────────────────────── */
const LANGS = [
  { code: "en", label: "EN", name: "ENGLISH" },
  { code: "hi", label: "हि", name: "हिन्दी" },
  { code: "mr", label: "म",  name: "मराठी"  },
  { code: "gu", label: "ગ",  name: "ગુજરાતી"  },
];

const CAR_SERVICES = [
  { id: 1,  name: "OIL CHANGE",        price: 1200, duration: "1 HR",   code: "C01", popular: true  },
  { id: 2,  name: "BRAKE SERVICE",     price: 2500, duration: "2 HR",   code: "C02", popular: false },
  { id: 3,  name: "AC SERVICE",        price: 3500, duration: "3 HR",   code: "C03", popular: true  },
  { id: 4,  name: "WHEEL ALIGNMENT",   price: 1800, duration: "1 HR",   code: "C04", popular: false },
  { id: 5,  name: "TYRE ROTATION",     price:  800, duration: "45 MIN", code: "C05", popular: false },
  { id: 6,  name: "ENGINE CHECKUP",    price: 2000, duration: "2 HR",   code: "C06", popular: true  },
  { id: 7,  name: "SUSPENSION CHECK",  price: 1500, duration: "1 HR",   code: "C07", popular: false },
  { id: 8,  name: "BATTERY SERVICE",   price: 4500, duration: "1 HR",   code: "C08", popular: false },
  { id: 9,  name: "FULL CAR SERVICE",  price: 8500, duration: "6 HR",   code: "C09", popular: true  },
];

const BIKE_SERVICES = [
  { id: 1, name: "OIL CHANGE",       price:  400, duration: "30 MIN", code: "B01", popular: true  },
  { id: 2, name: "CHAIN LUBE",       price:  200, duration: "20 MIN", code: "B02", popular: false },
  { id: 3, name: "BRAKE SERVICE",    price:  800, duration: "1 HR",   code: "B03", popular: false },
  { id: 4, name: "TYRE CHANGE",      price: 1200, duration: "1 HR",   code: "B04", popular: false },
  { id: 5, name: "ENGINE TUNE",      price: 1500, duration: "2 HR",   code: "B05", popular: true  },
  { id: 6, name: "CARB CLEANING",    price:  600, duration: "1 HR",   code: "B06", popular: false },
  { id: 7, name: "BATTERY CHECK",    price:  300, duration: "30 MIN", code: "B07", popular: false },
  { id: 8, name: "FULL BIKE SERVICE",price: 2500, duration: "4 HR",   code: "B08", popular: true  },
];

const TIME_SLOTS = [
  { id: 1, time: "02:00 PM", day: "TODAY",    date: "MON 9 MAR",  available: true  },
  { id: 2, time: "04:30 PM", day: "TODAY",    date: "MON 9 MAR",  available: true  },
  { id: 3, time: "10:00 AM", day: "TOMORROW", date: "TUE 10 MAR", available: true  },
  { id: 4, time: "12:00 PM", day: "TOMORROW", date: "TUE 10 MAR", available: true  },
  { id: 5, time: "03:00 PM", day: "TOMORROW", date: "TUE 10 MAR", available: false },
  { id: 6, time: "11:00 AM", day: "WED",      date: "WED 11 MAR", available: true  },
];

const TRACKING_STAGES = [
  { id: 0, label: "VEHICLE RECEIVED",   time: "10:15 AM", done: true,  active: false },
  { id: 1, label: "DIAGNOSIS COMPLETE", time: "10:45 AM", done: true,  active: false },
  { id: 2, label: "REPAIR IN PROGRESS", time: "11:20 AM", done: false, active: true  },
  { id: 3, label: "QUALITY CHECK",      time: "—",        done: false, active: false },
  { id: 4, label: "READY FOR PICKUP",   time: "—",        done: false, active: false },
];

/* ─────────────────────────────────────────────
   SCREENS ORDER (for progress bar)
───────────────────────────────────────────── */
const FLOW_STEPS = [
  { id: "vehicle",  label: "VEHICLE"  },
  { id: "checkin",  label: "CHECK-IN" },
  { id: "services", label: "SERVICES" },
  { id: "booking",  label: "SLOT"     },
  { id: "confirm",  label: "CONFIRM"  },
];

/* ─────────────────────────────────────────────
   IDLE TIMEOUT (90s)
───────────────────────────────────────────── */
const IDLE_LIMIT    = 90;
const IDLE_WARN_AT  = 20;

function useIdleTimeout(screen, onReset) {
  const [remaining, setRemaining] = useState(null);
  const timerRef = useRef(null);
  const active = !["welcome", "confirm", "tracking", "billing"].includes(screen);

  const reset = useCallback(() => {
    if (!active) { setRemaining(null); return; }
    setRemaining(IDLE_LIMIT);
  }, [active]);

  useEffect(() => {
    if (!active) { setRemaining(null); clearInterval(timerRef.current); return; }
    setRemaining(IDLE_LIMIT);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setRemaining(prev => {
        if (prev === null) return null;
        if (prev <= 1) { clearInterval(timerRef.current); onReset(); return null; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [screen, active]);

  useEffect(() => {
    if (!active) return;
    const events = ["touchstart", "mousedown", "keydown", "mousemove"];
    const handler = () => reset();
    events.forEach(e => window.addEventListener(e, handler, { passive: true }));
    return () => events.forEach(e => window.removeEventListener(e, handler));
  }, [reset, active]);

  return remaining;
}

/* ─────────────────────────────────────────────
   RIPPLE HOOK
───────────────────────────────────────────── */
function useRipple() {
  const [ripples, setRipples] = useState([]);
  const addRipple = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.touches?.[0]?.clientX ?? e.clientX) - rect.left;
    const y = (e.touches?.[0]?.clientY ?? e.clientY) - rect.top;
    const id = Date.now();
    setRipples(r => [...r, { id, x, y }]);
    setTimeout(() => setRipples(r => r.filter(rip => rip.id !== id)), 600);
  };
  const RippleLayer = ({ dark }) => (
    <>
      {ripples.map(r => (
        <span key={r.id} style={{
          position: "absolute", left: r.x, top: r.y, width: 0, height: 0,
          borderRadius: "50%", background: dark ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.12)",
          transform: "translate(-50%,-50%)",
          animation: "ripple-out 0.6s ease-out forwards",
          pointerEvents: "none",
        }} />
      ))}
    </>
  );
  return { addRipple, RippleLayer };
}

/* ─────────────────────────────────────────────
   GLOBAL CSS
───────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { width: 100vw; height: 100vh; overflow: hidden; background: #09090B; }
  ::selection { background: #DFE104; color: #000; }

  @keyframes marquee-left {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }
  @keyframes fadeSlideIn {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes ripple-out {
    to { width: 400px; height: 400px; opacity: 0; }
  }
  @keyframes pulse-dot {
    0%,100% { opacity: 1; transform: scale(1); }
    50%      { opacity: 0.4; transform: scale(0.75); }
  }
  @keyframes countdown-shrink {
    from { width: 100%; }
    to   { width: 0%; }
  }
  @keyframes modal-in {
    from { opacity: 0; transform: scale(0.93) translateY(20px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
  }

  .screen-enter { animation: fadeSlideIn 0.3s ease-out both; }
  .marquee-outer { overflow: hidden; width: 100%; }
  .marquee-track {
    display: flex; width: max-content;
    animation: marquee-left 24s linear infinite;
  }

  .kiosk-btn {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700; text-transform: uppercase; letter-spacing: -0.01em;
    cursor: pointer; border: none; position: relative; overflow: hidden;
    display: inline-flex; align-items: center; justify-content: center;
    min-height: 64px; padding: 0 40px; font-size: 1rem;
    transition: transform 0.18s, opacity 0.18s;
    -webkit-tap-highlight-color: transparent;
  }
  .kiosk-btn:active { transform: scale(0.96) !important; }
  .kiosk-btn:disabled { opacity: 0.35; pointer-events: none; }

  .kiosk-btn-primary { background: #DFE104; color: #000; }
  .kiosk-btn-primary:hover { transform: scale(1.03); }

  .kiosk-btn-outline {
    background: transparent; color: #FAFAFA;
    border: 2px solid #3F3F46;
  }
  .kiosk-btn-outline:hover { background: #FAFAFA; color: #000; border-color: #FAFAFA; }

  .kiosk-btn-ghost {
    background: transparent; color: #A1A1AA;
    border: 2px solid transparent;
  }
  .kiosk-btn-ghost:hover { color: #FAFAFA; }

  .kiosk-input {
    background: transparent; border: none;
    border-bottom: 2px solid #3F3F46;
    color: #FAFAFA; font-family: 'Space Grotesk', sans-serif;
    font-size: 1.75rem; font-weight: 700; text-transform: uppercase;
    letter-spacing: -0.02em; padding: 12px 0; width: 100%; outline: none;
    transition: border-color 0.2s; caret-color: #DFE104;
  }
  .kiosk-input:focus { border-bottom-color: #DFE104; }
  .kiosk-input.error  { border-bottom-color: #EF4444; }
  .kiosk-input::placeholder { color: #27272A; }

  .svc-card {
    border: 2px solid #3F3F46; background: #09090B;
    padding: 18px 20px; cursor: pointer;
    display: flex; flex-direction: column; gap: 5px;
    text-align: left; font-family: 'Space Grotesk', sans-serif;
    transition: background 0.22s, border-color 0.22s;
    position: relative; overflow: hidden;
    -webkit-tap-highlight-color: transparent;
    min-height: 90px;
  }
  .svc-card:hover:not(.svc-sel) { background: rgba(223,225,4,0.07); border-color: rgba(223,225,4,0.35); }
  .svc-card.svc-sel { background: #DFE104; border-color: #DFE104; }
  .svc-card.svc-sel * { color: #000 !important; }

  .slot-btn {
    border: 2px solid #3F3F46; background: #09090B;
    padding: 18px 20px; cursor: pointer; text-align: left;
    font-family: 'Space Grotesk', sans-serif;
    transition: background 0.22s, border-color 0.22s;
    position: relative; overflow: hidden; min-height: 86px;
    -webkit-tap-highlight-color: transparent;
  }
  .slot-btn:hover:not(.slot-sel):not(.slot-dis) { background: rgba(223,225,4,0.08); border-color: rgba(223,225,4,0.4); }
  .slot-btn.slot-sel { background: #DFE104; border-color: #DFE104; }
  .slot-btn.slot-dis { opacity: 0.33; pointer-events: none; }

  .pay-card {
    border: 2px solid #3F3F46; background: #09090B;
    padding: 20px; cursor: pointer;
    font-family: 'Space Grotesk', sans-serif;
    transition: background 0.22s, border-color 0.22s;
    display: flex; flex-direction: column; gap: 5px;
    position: relative; overflow: hidden; min-height: 90px;
    -webkit-tap-highlight-color: transparent;
  }
  .pay-card:hover { background: #DFE104; border-color: #DFE104; }
  .pay-card:hover * { color: #000 !important; }

  .veh-card {
    border: 2px solid #3F3F46; background: #09090B; cursor: pointer;
    transition: background 0.28s, border-color 0.28s;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 40px 48px; position: relative; overflow: hidden;
    font-family: 'Space Grotesk', sans-serif;
    -webkit-tap-highlight-color: transparent;
  }
  .veh-card:hover { background: #DFE104; border-color: #DFE104; }
  .veh-card:hover .veh-label { color: #000; }
  .veh-card:hover .veh-sub   { color: rgba(0,0,0,0.5); }
  .veh-card:hover .veh-bg    { color: rgba(0,0,0,0.07); }

  .lang-btn {
    background: transparent; border: 2px solid #3F3F46; color: #A1A1AA;
    font-family: 'Space Grotesk', sans-serif; font-weight: 700;
    font-size: 0.8rem; letter-spacing: 0.08em; cursor: pointer;
    padding: 10px 18px; min-height: 44px; min-width: 64px;
    transition: all 0.2s; -webkit-tap-highlight-color: transparent;
  }
  .lang-btn:hover  { border-color: #DFE104; color: #DFE104; }
  .lang-btn.lang-active { background: #DFE104; border-color: #DFE104; color: #000; }

  .noise-layer {
    position: fixed; inset: 0; pointer-events: none; z-index: 9999;
    opacity: 0.03; mix-blend-mode: overlay;
  }

  @media (prefers-reduced-motion: reduce) {
    .marquee-track  { animation: none; }
    .screen-enter   { animation: none; }
    .kiosk-btn:hover { transform: none !important; }
  }
`;

/* ─────────────────────────────────────────────
   SHARED: RIPPLE BUTTON
───────────────────────────────────────────── */
function RippleBtn({ children, variant = "primary", onClick, disabled, style = {}, className = "" }) {
  const { addRipple, RippleLayer } = useRipple();
  const dark = variant === "primary";
  return (
    <button
      className={`kiosk-btn kiosk-btn-${variant} ${className}`}
      style={style}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={addRipple}
      onTouchStart={addRipple}
    >
      <RippleLayer dark={dark} />
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────
   SHARED: PROGRESS STEPPER
───────────────────────────────────────────── */
function ProgressStepper({ currentScreen }) {
  const idx = FLOW_STEPS.findIndex(s => s.id === currentScreen);
  if (idx < 0) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0", flexShrink: 0 }}>
      {FLOW_STEPS.map((step, i) => {
        const done    = i < idx;
        const active  = i === idx;
        const pending = i > idx;
        return (
          <div key={step.id} style={{ display: "flex", alignItems: "center" }}>
            {/* Step node */}
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: "4px",
              padding: "0 4px",
            }}>
              <div style={{
                width: "28px", height: "28px",
                background: done ? C.accent : active ? C.accent : C.muted,
                border: `2px solid ${done || active ? C.accent : C.border}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "0.65rem", fontWeight: 700,
                color: done || active ? "#000" : C.mutedFg,
                transition: "all 0.3s",
              }}>
                {done ? "✓" : String(i + 1)}
              </div>
              <div style={{
                fontSize: "0.55rem", fontWeight: 700, letterSpacing: "0.15em",
                color: active ? C.accent : done ? C.mutedFg : "#52525B",
                textTransform: "uppercase", whiteSpace: "nowrap",
              }}>
                {step.label}
              </div>
            </div>
            {/* Connector */}
            {i < FLOW_STEPS.length - 1 && (
              <div style={{ width: "32px", height: "2px", background: done ? C.accent : C.border, marginBottom: "18px", transition: "background 0.3s" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────
   SHARED: NAV BAR
───────────────────────────────────────────── */
function NavBar({ screen, onBack, right }) {
  return (
    <div style={{
      padding: "14px 40px", borderBottom: `1px solid ${C.border}`,
      display: "flex", justifyContent: "space-between", alignItems: "center",
      flexShrink: 0, minHeight: "70px",
    }}>
      {onBack ? (
        <RippleBtn variant="outline" onClick={onBack} style={{ minHeight: "48px", padding: "0 22px", fontSize: "0.8rem", letterSpacing: "0.1em" }}>
          ← BACK
        </RippleBtn>
      ) : (
        <div style={{ color: C.accent, fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.3em" }}>ANTARX</div>
      )}
      <ProgressStepper currentScreen={screen} />
      <div>{right || <div style={{ width: "90px" }} />}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SHARED: IDLE WARNING MODAL
───────────────────────────────────────────── */
function IdleWarning({ remaining, onContinue }) {
  if (remaining === null || remaining > IDLE_WARN_AT) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 10000,
      background: "rgba(0,0,0,0.82)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: C.bg, border: `2px solid ${C.accent}`, padding: "48px 56px",
        maxWidth: "480px", width: "90vw", textAlign: "center",
        animation: "modal-in 0.3s ease-out",
        fontFamily: F,
      }}>
        <div style={{ color: C.mutedFg, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.3em", marginBottom: "12px" }}>
          STILL THERE?
        </div>
        <div style={{ color: C.fg, fontSize: "3.5rem", fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 1, marginBottom: "8px" }}>
          {String(remaining).padStart(2, "0")}
        </div>
        <div style={{ color: C.mutedFg, fontSize: "0.875rem", lineHeight: 1.6, marginBottom: "28px" }}>
          Your session will reset due to inactivity. Touch anywhere to continue.
        </div>
        {/* Countdown bar */}
        <div style={{ height: "3px", background: C.muted, marginBottom: "24px" }}>
          <div style={{
            height: "100%", background: C.accent,
            width: `${(remaining / IDLE_WARN_AT) * 100}%`, transition: "width 1s linear",
          }} />
        </div>
        <RippleBtn variant="primary" onClick={onContinue} style={{ width: "100%", minHeight: "56px" }}>
          CONTINUE SESSION
        </RippleBtn>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SHARED: CLOCK + MARQUEE
───────────────────────────────────────────── */
function Clock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(id); }, []);
  return (
    <span style={{ color: C.mutedFg, fontSize: "0.75rem", letterSpacing: "0.1em", fontFamily: F }}>
      {time.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
      {" · "}
      {time.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }).toUpperCase()}
    </span>
  );
}

function Marquee({ items }) {
  const doubled = [...items, ...items];
  return (
    <div className="marquee-outer" style={{ background: C.accent, padding: "12px 0", flexShrink: 0 }} aria-hidden>
      <div className="marquee-track">
        {doubled.map((item, i) => (
          <span key={i} style={{ color: "#000", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", padding: "0 24px", whiteSpace: "nowrap" }}>
            {item} <span style={{ opacity: 0.3 }}>◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function SectionLabel({ children, accent }) {
  return (
    <div style={{ color: accent ? C.accent : C.mutedFg, fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.32em", textTransform: "uppercase", marginBottom: "8px", fontFamily: F }}>
      {children}
    </div>
  );
}

function BigHead({ children, style = {} }) {
  return (
    <h2 style={{
      fontSize: "clamp(1.75rem,3.5vw,3.25rem)", fontWeight: 700, color: C.fg,
      textTransform: "uppercase", letterSpacing: "-0.03em", lineHeight: 0.9,
      fontFamily: F, ...style,
    }}>{children}</h2>
  );
}

function GapGrid({ children, cols = 2, style = {} }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, gap: "2px", background: C.muted, ...style }}>
      {children}
    </div>
  );
}

function InfoCell({ label, value, accent }) {
  return (
    <div style={{ background: C.bg, padding: "12px 16px" }}>
      <div style={{ color: C.mutedFg, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: "3px", fontFamily: F }}>{label}</div>
      <div style={{ color: accent ? C.accent : C.fg, fontWeight: 700, fontSize: "0.875rem", textTransform: "uppercase", fontFamily: F }}>{value || "—"}</div>
    </div>
  );
}

function Noise() {
  return (
    <div className="noise-layer" aria-hidden>
      <svg width="100%" height="100%">
        <title>Texture overlay</title>
        <filter id="noise"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#noise)" />
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────────────
   S1: WELCOME
───────────────────────────────────────────── */
function WelcomeScreen({ onStart, lang, setLang }) {
  const marqueeItems = ["PREMIUM AUTO SERVICE","CARS & BIKES","INSTANT BOOKING","LIVE REPAIR TRACKING","AUTOMATED BILLING","ANTARX CERTIFIED","ZERO WAIT BOOKING"];
  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F, overflow: "hidden" }}>
      {/* Top bar */}
      <div style={{ padding: "16px 40px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <div style={{ color: C.accent, fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.32em" }}>ANTARX SERVICE CENTER</div>
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          {LANGS.map(l => (
            <button key={l.code} className={`lang-btn ${lang === l.code ? "lang-active" : ""}`} onClick={() => setLang(l.code)} aria-label={l.name}>
              {l.label}
            </button>
          ))}
        </div>
        <Clock />
      </div>

      {/* Hero */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 40px 0 56px", position: "relative", overflow: "hidden" }}>
        {/* BG text */}
        <div aria-hidden style={{ position: "absolute", right: "-32px", top: "50%", transform: "translateY(-50%)", fontSize: "clamp(7rem,20vw,24rem)", fontWeight: 700, color: C.muted, lineHeight: 1, letterSpacing: "-0.07em", userSelect: "none", pointerEvents: "none" }}>
          AX
        </div>

        <div style={{ position: "relative", zIndex: 1, maxWidth: "58%" }}>
          <div style={{ color: C.mutedFg, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.38em", textTransform: "uppercase", marginBottom: "14px" }}>WELCOME TO</div>
          <h1 style={{ fontSize: "clamp(4rem,12vw,13rem)", fontWeight: 700, color: C.fg, lineHeight: 0.82, letterSpacing: "-0.055em", textTransform: "uppercase", fontFamily: F, margin: "0 0 24px" }}>
            ANTAR<span style={{ color: C.accent }}>X</span>
          </h1>
          <p style={{ color: C.mutedFg, fontSize: "1rem", fontWeight: 400, maxWidth: "400px", lineHeight: 1.65, marginBottom: "40px" }}>
            Book, track and pay for your vehicle service — all from this kiosk. Fast, clear and fully self-service.
          </p>
          <RippleBtn variant="primary" onClick={onStart} style={{ minHeight: "72px", padding: "0 64px", fontSize: "1.1rem" }}>
            TOUCH TO BEGIN →
          </RippleBtn>
        </div>

        {/* Stat strip */}
        <div style={{ position: "absolute", right: "48px", bottom: "32px", zIndex: 1, background: C.muted, display: "flex", gap: "2px" }}>
          {[["500+","CUSTOMERS"],["98%","SATISFACTION"],["24H","SUPPORT"],["12+","SERVICES"]].map(([n,l]) => (
            <div key={l} style={{ background: C.bg, padding: "16px 20px", textAlign: "center" }}>
              <div style={{ color: C.accent, fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1 }}>{n}</div>
              <div style={{ color: C.mutedFg, fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.18em", marginTop: "4px" }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      <Marquee items={marqueeItems} />
    </div>
  );
}

/* ─────────────────────────────────────────────
   S2: VEHICLE SELECT
───────────────────────────────────────────── */
function VehicleScreen({ onSelect, onBack }) {
  const { addRipple, RippleLayer } = useRipple();
  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F }}>
      <NavBar screen="vehicle" onBack={onBack} />
      <div style={{ padding: "24px 40px 12px" }}>
        <SectionLabel accent>WHAT ARE WE SERVICING TODAY?</SectionLabel>
        <BigHead>CHOOSE YOUR<br />VEHICLE CLASS</BigHead>
      </div>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px", margin: "12px 40px 32px", background: C.muted, overflow: "hidden" }}>
        {[
          { type: "car",  label: "CAR",  sub: "SEDAN / SUV / HATCHBACK", num: "01" },
          { type: "bike", label: "BIKE", sub: "MOTORCYCLE / SCOOTER",    num: "02" },
        ].map(({ type, label, sub, num }) => (
          <button key={type} className="veh-card" onMouseDown={addRipple} onTouchStart={addRipple} onClick={() => onSelect(type)}>
            <RippleLayer dark={false} />
            <div aria-hidden className="veh-bg" style={{ position: "absolute", bottom: "-28px", right: "10px", fontSize: "clamp(5rem,13vw,14rem)", fontWeight: 700, lineHeight: 1, color: C.muted, letterSpacing: "-0.07em", userSelect: "none", pointerEvents: "none", transition: "color 0.28s" }}>{num}</div>
            <div className="veh-sub" style={{ color: C.mutedFg, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.24em", textAlign: "left", transition: "color 0.28s", position: "relative", zIndex: 1 }}>{sub}</div>
            <div className="veh-label" style={{ fontSize: "clamp(3rem,8vw,8.5rem)", fontWeight: 700, color: C.fg, letterSpacing: "-0.055em", textTransform: "uppercase", lineHeight: 0.85, textAlign: "left", position: "relative", zIndex: 1, transition: "color 0.28s" }}>
              {label}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   S3: CHECK-IN
───────────────────────────────────────────── */
function CheckinScreen({ vehicleType, info, setInfo, onNext, onBack }) {
  const [touched, setTouched] = useState({});
  const validate = {
    name:  v => v.trim().length >= 2,
    phone: v => /^\+?[\d\s]{10,14}$/.test(v.trim()),
    reg:   v => v.trim().length >= 5,
  };
  const errors = {
    name:  touched.name  && !validate.name(info.name || ""),
    phone: touched.phone && !validate.phone(info.phone || ""),
    reg:   touched.reg   && !validate.reg(info.reg || ""),
  };
  const isValid = validate.name(info.name || "") && validate.phone(info.phone || "") && validate.reg(info.reg || "");

  const fields = [
    { key: "name",  label: "FULL NAME",              placeholder: "YOUR NAME",       type: "text", error: "Please enter your full name." },
    { key: "phone", label: "MOBILE NUMBER",           placeholder: "+91 XXXXX XXXXX", type: "tel",  error: "Enter a valid 10-digit number." },
    { key: "reg",   label: "VEHICLE REGISTRATION NO",placeholder: "MH 01 AB 1234",   type: "text", error: "Enter your registration number." },
  ];

  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F }}>
      <NavBar screen="checkin" onBack={onBack} />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", overflow: "hidden" }}>
        {/* Form */}
        <div style={{ padding: "28px 48px 28px 40px", borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflowY: "auto" }}>
          <SectionLabel accent>CUSTOMER DETAILS</SectionLabel>
          <BigHead style={{ marginBottom: "28px" }}>WHO'S<br />CHECKING IN?</BigHead>
          <div style={{ display: "flex", flexDirection: "column", gap: "22px", flex: 1 }}>
            {fields.map(({ key, label, placeholder, type, error }) => (
              <div key={key}>
                <div style={{ color: errors[key] ? "#EF4444" : C.mutedFg, fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", marginBottom: "5px", transition: "color 0.2s" }}>
                  {label}
                </div>
                <input
                  className={`kiosk-input${errors[key] ? " error" : ""}`}
                  type={type}
                  placeholder={placeholder}
                  value={info[key] || ""}
                  onChange={e => setInfo(p => ({ ...p, [key]: e.target.value }))}
                  onBlur={() => setTouched(p => ({ ...p, [key]: true }))}
                />
                {errors[key] && (
                  <div style={{ color: "#EF4444", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em", marginTop: "5px" }}>
                    ⚠ {error}
                  </div>
                )}
              </div>
            ))}
          </div>
          <RippleBtn variant="primary" disabled={!isValid} onClick={isValid ? onNext : undefined} style={{ marginTop: "28px", alignSelf: "flex-start", minHeight: "64px", padding: "0 48px" }}>
            CONTINUE →
          </RippleBtn>
        </div>

        {/* Info panel */}
        <div style={{ padding: "28px 40px 28px 48px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div aria-hidden style={{ fontSize: "clamp(5rem,12vw,12rem)", fontWeight: 700, color: C.muted, lineHeight: 0.85, letterSpacing: "-0.07em", userSelect: "none" }}>
            {vehicleType === "car" ? "CA" : "BI"}
          </div>
          <div>
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: "20px", marginBottom: "16px" }}>
              <div style={{ color: C.mutedFg, fontSize: "0.875rem", lineHeight: 1.65 }}>
                Your details are used only for service tracking and billing. We never share your data with third parties.
              </div>
            </div>
            <GapGrid cols={3}>
              {[["500+","HAPPY CUSTOMERS"],["98%","SATISFACTION"],["24H","SUPPORT"]].map(([n,l]) => (
                <div key={l} style={{ background: C.bg, padding: "14px 16px" }}>
                  <div style={{ color: C.accent, fontSize: "1.4rem", fontWeight: 700, letterSpacing: "-0.03em" }}>{n}</div>
                  <div style={{ color: C.mutedFg, fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.15em", marginTop: "3px" }}>{l}</div>
                </div>
              ))}
            </GapGrid>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   S4: SERVICES
───────────────────────────────────────────── */
function ServicesScreen({ vehicleType, services, selectedServices, toggleService, onNext, onBack }) {
  const total = selectedServices.reduce((s, x) => s + x.price, 0);

  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F }}>
      <NavBar
        screen="services"
        onBack={onBack}
        right={
          <div style={{ textAlign: "right" }}>
            <div style={{ color: C.mutedFg, fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" }}>TOTAL</div>
            <div style={{ color: C.accent, fontSize: "1.35rem", fontWeight: 700, letterSpacing: "-0.03em" }}>₹{total.toLocaleString("en-IN")}</div>
          </div>
        }
      />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 280px", overflow: "hidden" }}>
        {/* Grid */}
        <div style={{ padding: "16px 40px", overflowY: "auto" }}>
          <SectionLabel accent>TAP TO SELECT — MULTIPLE ALLOWED</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "2px", background: C.muted }}>
            {services.map(svc => {
              const sel = !!selectedServices.find(s => s.id === svc.id);
              const { addRipple, RippleLayer } = useRippleStatic();
              return (
                <SvcCard key={svc.id} svc={svc} sel={sel} onToggle={toggleService} />
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ borderLeft: `1px solid ${C.border}`, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <SectionLabel accent>SELECTED ({selectedServices.length})</SectionLabel>
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {selectedServices.length === 0 ? (
              <div style={{ padding: "20px 18px", color: C.mutedFg, fontSize: "0.8rem", lineHeight: 1.65 }}>
                Tap any service to add it to your booking.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1px", background: C.muted }}>
                {selectedServices.map(s => (
                  <div key={s.id} style={{ background: C.bg, padding: "11px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => toggleService(s)}>
                    <div>
                      <div style={{ color: C.fg, fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "-0.01em" }}>{s.name}</div>
                      <div style={{ color: C.mutedFg, fontSize: "0.62rem", marginTop: "2px" }}>{s.duration}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: C.accent, fontWeight: 700, fontSize: "0.875rem" }}>₹{s.price.toLocaleString("en-IN")}</div>
                      <div style={{ color: C.mutedFg, fontSize: "0.55rem", letterSpacing: "0.08em", marginTop: "1px" }}>TAP TO REMOVE</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ borderTop: `1px solid ${C.border}`, padding: "14px 18px", flexShrink: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", alignItems: "baseline" }}>
              <span style={{ color: C.mutedFg, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>SUBTOTAL</span>
              <span style={{ color: C.fg, fontSize: "1.4rem", fontWeight: 700, letterSpacing: "-0.04em" }}>₹{total.toLocaleString("en-IN")}</span>
            </div>
            <RippleBtn variant="primary" disabled={selectedServices.length === 0} onClick={onNext} style={{ width: "100%", minHeight: "56px", fontSize: "0.875rem" }}>
              BOOK A SLOT →
            </RippleBtn>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Service card as a separate component so hook rules work */
function useRippleStatic() {
  const [ripples, setRipples] = useState([]);
  const addRipple = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.touches?.[0]?.clientX ?? e.clientX) - rect.left;
    const y = (e.touches?.[0]?.clientY ?? e.clientY) - rect.top;
    const id = Date.now();
    setRipples(r => [...r, { id, x, y }]);
    setTimeout(() => setRipples(r => r.filter(rip => rip.id !== id)), 600);
  };
  const RippleLayer = ({ dark }) => (
    <>
      {ripples.map(r => (
        <span key={r.id} style={{ position: "absolute", left: r.x, top: r.y, width: 0, height: 0, borderRadius: "50%", background: dark ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.12)", transform: "translate(-50%,-50%)", animation: "ripple-out 0.6s ease-out forwards", pointerEvents: "none" }} />
      ))}
    </>
  );
  return { addRipple, RippleLayer };
}

function SvcCard({ svc, sel, onToggle }) {
  const { addRipple, RippleLayer } = useRippleStatic();
  return (
    <button className={`svc-card ${sel ? "svc-sel" : ""}`} onMouseDown={addRipple} onTouchStart={addRipple} onClick={() => onToggle(svc)}>
      <RippleLayer dark={sel} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
        <div style={{ color: sel ? "#000" : C.mutedFg, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.2em" }}>{svc.code}</div>
        {svc.popular && !sel && <div style={{ background: C.accent, color: "#000", fontSize: "0.52rem", fontWeight: 700, letterSpacing: "0.12em", padding: "2px 6px" }}>POPULAR</div>}
      </div>
      <div style={{ color: sel ? "#000" : C.fg, fontSize: "0.9rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "-0.02em", lineHeight: 1.1 }}>{svc.name}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: "8px" }}>
        <div style={{ color: sel ? "#000" : C.accent, fontSize: "1rem", fontWeight: 700, letterSpacing: "-0.02em" }}>₹{svc.price.toLocaleString("en-IN")}</div>
        <div style={{ color: sel ? "#000" : C.mutedFg, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.1em" }}>{svc.duration}</div>
      </div>
    </button>
  );
}

/* ─────────────────────────────────────────────
   S5: BOOKING
───────────────────────────────────────────── */
function BookingScreen({ selectedServices, selectedSlot, setSelectedSlot, customerInfo, vehicleType, onNext, onBack }) {
  const total = selectedServices.reduce((s, x) => s + x.price, 0);
  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F }}>
      <NavBar screen="booking" onBack={onBack} />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 320px", overflow: "hidden" }}>
        {/* Slots */}
        <div style={{ padding: "20px 40px", overflowY: "auto" }}>
          <SectionLabel accent>AVAILABLE TIME SLOTS — TAP TO SELECT</SectionLabel>
          <BigHead style={{ marginBottom: "22px" }}>PICK YOUR<br />SERVICE TIME</BigHead>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "2px", background: C.muted }}>
            {TIME_SLOTS.map(slot => {
              const active = selectedSlot?.id === slot.id;
              return (
                <SlotCard key={slot.id} slot={slot} active={active} onSelect={() => slot.available && setSelectedSlot(slot)} />
              );
            })}
          </div>
        </div>

        {/* Summary */}
        <div style={{ borderLeft: `1px solid ${C.border}`, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <SectionLabel accent>BOOKING SUMMARY</SectionLabel>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
            {[
              { label: "CUSTOMER", val: customerInfo.name?.toUpperCase() },
              { label: "VEHICLE",  val: `${vehicleType?.toUpperCase()} · ${customerInfo.reg?.toUpperCase()}` },
              { label: "PHONE",    val: customerInfo.phone },
            ].map(({ label, val }) => (
              <div key={label} style={{ borderBottom: `1px solid ${C.border}`, paddingBottom: "12px" }}>
                <div style={{ color: C.mutedFg, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: "4px" }}>{label}</div>
                <div style={{ color: C.fg, fontWeight: 700, fontSize: "0.875rem", textTransform: "uppercase" }}>{val || "—"}</div>
              </div>
            ))}
            <div style={{ borderBottom: `1px solid ${C.border}`, paddingBottom: "12px" }}>
              <div style={{ color: C.mutedFg, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.25em", marginBottom: "6px" }}>SERVICES ({selectedServices.length})</div>
              {selectedServices.map(s => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ color: C.fg, fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase" }}>{s.name}</span>
                  <span style={{ color: C.mutedFg, fontSize: "0.78rem" }}>₹{s.price.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
            <div>
              <div style={{ color: C.mutedFg, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.25em", marginBottom: "6px" }}>SELECTED SLOT</div>
              {selectedSlot ? (
                <>
                  <div style={{ color: C.accent, fontWeight: 700, fontSize: "1.35rem", letterSpacing: "-0.03em" }}>{selectedSlot.time}</div>
                  <div style={{ color: C.mutedFg, fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.1em" }}>{selectedSlot.day} · {selectedSlot.date}</div>
                </>
              ) : (
                <div style={{ color: C.mutedFg, fontSize: "0.8rem" }}>Select a slot on the left.</div>
              )}
            </div>
          </div>
          <div style={{ borderTop: `1px solid ${C.border}`, padding: "16px 20px", flexShrink: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", alignItems: "baseline" }}>
              <span style={{ color: C.mutedFg, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" }}>EST. TOTAL</span>
              <span style={{ color: C.fg, fontSize: "1.6rem", fontWeight: 700, letterSpacing: "-0.05em" }}>₹{total.toLocaleString("en-IN")}</span>
            </div>
            <RippleBtn variant="primary" disabled={!selectedSlot} onClick={selectedSlot ? onNext : undefined} style={{ width: "100%", minHeight: "56px", fontSize: "0.875rem" }}>
              CONFIRM BOOKING →
            </RippleBtn>
          </div>
        </div>
      </div>
    </div>
  );
}

function SlotCard({ slot, active, onSelect }) {
  const { addRipple, RippleLayer } = useRippleStatic();
  return (
    <button className={`slot-btn ${active ? "slot-sel" : ""} ${!slot.available ? "slot-dis" : ""}`} onMouseDown={addRipple} onTouchStart={addRipple} onClick={onSelect}>
      <RippleLayer dark={active} />
      <div style={{ color: active ? "rgba(0,0,0,0.5)" : C.mutedFg, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.18em", marginBottom: "5px" }}>
        {slot.day} · {slot.date}
      </div>
      <div style={{ color: active ? "#000" : C.fg, fontSize: "1.6rem", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>
        {slot.time}
      </div>
      {!slot.available && (
        <div style={{ color: "#52525B", fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.12em", marginTop: "6px" }}>FULLY BOOKED</div>
      )}
    </button>
  );
}

/* ─────────────────────────────────────────────
   S6: CONFIRMATION
───────────────────────────────────────────── */
function ConfirmScreen({ bookingId, customerInfo, selectedSlot, selectedServices, vehicleType, onTrack, onNew }) {
  const total = selectedServices.reduce((s, x) => s + x.price, 0);
  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.accent, display: "flex", flexDirection: "column", fontFamily: F }}>
      <div style={{ padding: "16px 40px", borderBottom: "2px solid rgba(0,0,0,0.14)", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <div style={{ color: "#000", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.3em" }}>ANTARX SERVICE CENTER</div>
        <div style={{ background: "#000", color: C.accent, padding: "8px 20px", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.18em" }}>✓ BOOKING CONFIRMED</div>
      </div>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", overflow: "hidden" }}>
        <div style={{ padding: "36px 48px 36px 40px", borderRight: "2px solid rgba(0,0,0,0.12)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ color: "rgba(0,0,0,0.45)", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.35em", textTransform: "uppercase", marginBottom: "12px" }}>YOUR BOOKING IS CONFIRMED</div>
            <h1 style={{ fontSize: "clamp(3rem,7.5vw,8.5rem)", fontWeight: 700, color: "#000", textTransform: "uppercase", letterSpacing: "-0.055em", lineHeight: 0.82, fontFamily: F, margin: "0 0 24px" }}>
              SEE YOU<br />SOON!
            </h1>
            <div style={{ background: "#000", color: C.accent, padding: "16px 24px", display: "inline-block", marginBottom: "18px" }}>
              <div style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.3em", textTransform: "uppercase", marginBottom: "4px", color: C.mutedFg }}>BOOKING ID</div>
              <div style={{ fontSize: "1.35rem", fontWeight: 700, letterSpacing: "0.08em" }}>{bookingId}</div>
            </div>
            <p style={{ color: "rgba(0,0,0,0.55)", fontSize: "0.875rem", lineHeight: 1.7, maxWidth: "360px" }}>
              Please arrive 10 minutes before your slot. Show this Booking ID at the reception desk.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <RippleBtn variant="primary" onClick={onTrack} style={{ background: "#000", color: C.accent, minHeight: "60px", padding: "0 32px" }}>
              TRACK SERVICE →
            </RippleBtn>
            <button style={{ background: "transparent", color: "#000", border: "2px solid rgba(0,0,0,0.25)", padding: "0 28px", minHeight: "60px", fontSize: "0.875rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", cursor: "pointer", fontFamily: F, transition: "background 0.2s" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(0,0,0,0.1)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              onClick={onNew}>
              NEW BOOKING
            </button>
          </div>
        </div>
        <div style={{ padding: "36px 40px 36px 48px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ color: "rgba(0,0,0,0.45)", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.3em", textTransform: "uppercase", marginBottom: "10px" }}>BOOKING DETAILS</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1px", background: "rgba(0,0,0,0.18)" }}>
            {[
              ["CUSTOMER",        customerInfo.name?.toUpperCase()],
              ["VEHICLE",         `${vehicleType?.toUpperCase()} · ${customerInfo.reg?.toUpperCase()}`],
              ["DATE & TIME",     selectedSlot ? `${selectedSlot.time} · ${selectedSlot.day}, ${selectedSlot.date}` : "—"],
              ["SERVICES",        selectedServices.map(s => s.name).join(", ")],
              ["ESTIMATED TOTAL", `₹${total.toLocaleString("en-IN")}`],
            ].map(([label, value]) => (
              <div key={label} style={{ background: "rgba(255,255,255,0.14)", padding: "15px 20px" }}>
                <div style={{ color: "rgba(0,0,0,0.42)", fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", marginBottom: "4px" }}>{label}</div>
                <div style={{ color: "#000", fontSize: "0.9rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "-0.01em" }}>{value || "—"}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   S7: TRACKING
───────────────────────────────────────────── */
function TrackingScreen({ bookingId, customerInfo, vehicleType, onBill, onBack }) {
  const doneCount = TRACKING_STAGES.filter(s => s.done).length;
  const activeStage = TRACKING_STAGES.find(s => s.active);
  const progress = Math.round((doneCount / TRACKING_STAGES.length) * 100);
  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F }}>
      <div style={{ padding: "14px 40px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0, minHeight: "70px" }}>
        <RippleBtn variant="outline" onClick={onBack} style={{ minHeight: "48px", padding: "0 20px", fontSize: "0.78rem" }}>← BACK</RippleBtn>
        <div style={{ color: C.mutedFg, fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          BOOKING: <span style={{ color: C.accent }}>{bookingId}</span>
        </div>
        <RippleBtn variant="primary" onClick={onBill} style={{ minHeight: "48px", padding: "0 24px", fontSize: "0.8rem" }}>VIEW BILL →</RippleBtn>
      </div>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", overflow: "hidden" }}>
        <div style={{ padding: "28px 48px 28px 40px", borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <SectionLabel accent>CURRENT STATUS</SectionLabel>
            <BigHead style={{ marginBottom: "18px" }}>{activeStage?.label || "COMPLETE"}</BigHead>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", background: C.muted, padding: "10px 16px" }}>
              <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: C.accent, animation: "pulse-dot 1.8s ease-in-out infinite" }} />
              <span style={{ color: C.accent, fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" }}>LIVE UPDATE</span>
            </div>
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "7px" }}>
              <span style={{ color: C.mutedFg, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>OVERALL PROGRESS</span>
              <span style={{ color: C.accent, fontWeight: 700, fontSize: "0.875rem" }}>{progress}%</span>
            </div>
            <div style={{ height: "4px", background: C.muted, marginBottom: "24px" }}>
              <div style={{ height: "100%", width: `${progress}%`, background: C.accent, transition: "width 1s ease" }} />
            </div>
            <GapGrid cols={3}>
              <InfoCell label="VEHICLE"    value={`${vehicleType?.toUpperCase()} · ${customerInfo.reg?.toUpperCase()}`} />
              <InfoCell label="CUSTOMER"   value={customerInfo.name?.toUpperCase()} />
              <InfoCell label="EST. READY" value="02:30 PM" accent />
            </GapGrid>
          </div>
        </div>
        <div style={{ padding: "28px 40px 28px 48px", overflowY: "auto" }}>
          <SectionLabel accent>SERVICE TIMELINE</SectionLabel>
          {TRACKING_STAGES.map((stage, i) => (
            <div key={stage.id} style={{ display: "flex", gap: "18px", alignItems: "flex-start", paddingBottom: i < TRACKING_STAGES.length - 1 ? "24px" : 0, position: "relative" }}>
              {i < TRACKING_STAGES.length - 1 && (
                <div style={{ position: "absolute", left: "19px", top: "42px", width: "2px", height: "calc(100% - 14px)", background: stage.done ? C.accent : C.border }} />
              )}
              <div style={{ width: "40px", height: "40px", flexShrink: 0, background: stage.done || stage.active ? C.accent : C.muted, border: `2px solid ${stage.done || stage.active ? C.accent : C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.68rem", fontWeight: 700, color: stage.done || stage.active ? "#000" : C.mutedFg, position: "relative", zIndex: 1 }}>
                {stage.done ? "✓" : String(i + 1).padStart(2, "0")}
              </div>
              <div style={{ paddingTop: "8px" }}>
                <div style={{ color: stage.done || stage.active ? C.fg : C.mutedFg, fontWeight: 700, fontSize: "0.9rem", textTransform: "uppercase", letterSpacing: "-0.01em" }}>
                  {stage.label}
                  {stage.active && <span style={{ color: C.accent, marginLeft: "8px", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.12em" }}>← NOW</span>}
                </div>
                <div style={{ color: stage.done ? C.accent : C.mutedFg, fontSize: "0.68rem", fontWeight: 700, marginTop: "3px" }}>{stage.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   S8: BILLING
───────────────────────────────────────────── */
function BillingScreen({ selectedServices, customerInfo, vehicleType, bookingId, selectedSlot, onBack, onNew }) {
  const subtotal = selectedServices.reduce((s, x) => s + x.price, 0);
  const tax      = Math.round(subtotal * 0.18);
  const total    = subtotal + tax;

  const payMethods = [
    { id: "upi",  icon: "◈", label: "UPI",        sub: "PhonePe · GPay · Paytm" },
    { id: "card", icon: "▣", label: "CARD",        sub: "Debit / Credit"          },
    { id: "cash", icon: "◎", label: "CASH",        sub: "Pay at counter"          },
    { id: "net",  icon: "⊞", label: "NET BANKING", sub: "All major banks"         },
  ];
  return (
    <div className="screen-enter" style={{ height: "100vh", width: "100vw", background: C.bg, display: "flex", flexDirection: "column", fontFamily: F }}>
      <div style={{ padding: "14px 40px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0, minHeight: "70px" }}>
        <RippleBtn variant="outline" onClick={onBack} style={{ minHeight: "48px", padding: "0 20px", fontSize: "0.78rem" }}>← BACK</RippleBtn>
        <div style={{ color: C.accent, fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.28em" }}>BILLING & PAYMENT</div>
        <div style={{ color: C.mutedFg, fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em" }}>ID: {bookingId}</div>
      </div>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", overflow: "hidden" }}>
        {/* Invoice */}
        <div style={{ padding: "22px 48px 22px 40px", overflowY: "auto", borderRight: `1px solid ${C.border}` }}>
          <SectionLabel accent>INVOICE</SectionLabel>
          <BigHead style={{ marginBottom: "20px" }}>YOUR BILL</BigHead>
          <GapGrid cols={3} style={{ marginBottom: "2px" }}>
            <InfoCell label="CUSTOMER" value={customerInfo.name?.toUpperCase()} />
            <InfoCell label="VEHICLE"  value={`${vehicleType?.toUpperCase()} · ${customerInfo.reg?.toUpperCase()}`} />
            <InfoCell label="SLOT"     value={selectedSlot ? `${selectedSlot.time} · ${selectedSlot.day}` : "—"} accent />
          </GapGrid>
          <div style={{ display: "flex", flexDirection: "column", gap: "1px", background: C.muted, marginBottom: "1px" }}>
            <div style={{ background: C.muted, padding: "7px 16px", display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.mutedFg, fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.25em" }}>SERVICE</span>
              <span style={{ color: C.mutedFg, fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.25em" }}>AMOUNT</span>
            </div>
            {selectedServices.map(s => (
              <div key={s.id} style={{ background: C.bg, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ color: C.fg, fontWeight: 700, textTransform: "uppercase", letterSpacing: "-0.01em", fontSize: "0.9rem" }}>{s.name}</div>
                  <div style={{ color: C.mutedFg, fontSize: "0.62rem", marginTop: "2px" }}>{s.duration} · {vehicleType?.toUpperCase()}</div>
                </div>
                <div style={{ color: C.fg, fontWeight: 700, fontSize: "0.9rem" }}>₹{s.price.toLocaleString("en-IN")}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1px", background: C.muted }}>
            {[
              { label: "SUBTOTAL",     value: `₹${subtotal.toLocaleString("en-IN")}`, bold: false },
              { label: "GST (18%)",    value: `₹${tax.toLocaleString("en-IN")}`,      bold: false },
              { label: "TOTAL AMOUNT", value: `₹${total.toLocaleString("en-IN")}`,    bold: true  },
            ].map(({ label, value, bold }) => (
              <div key={label} style={{ background: bold ? C.accent : C.bg, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: bold ? "#000" : C.mutedFg, fontWeight: bold ? 700 : 400, textTransform: "uppercase", letterSpacing: "0.12em", fontSize: bold ? "0.875rem" : "0.78rem" }}>{label}</span>
                <span style={{ color: bold ? "#000" : C.fg, fontWeight: 700, fontSize: bold ? "1.4rem" : "0.9rem", letterSpacing: bold ? "-0.04em" : "-0.01em" }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment */}
        <div style={{ padding: "22px 40px 22px 48px", display: "flex", flexDirection: "column" }}>
          <SectionLabel accent>SELECT PAYMENT METHOD</SectionLabel>
          <BigHead style={{ marginBottom: "22px" }}>HOW WOULD<br />YOU LIKE TO PAY?</BigHead>
          <GapGrid cols={2} style={{ marginBottom: "18px" }}>
            {payMethods.map(({ id, icon, label, sub }) => (
              <PayCard key={id} icon={icon} label={label} sub={sub} />
            ))}
          </GapGrid>
          <div style={{ background: C.muted, padding: "14px 16px", borderLeft: `4px solid ${C.accent}`, marginBottom: "18px", flex: 1 }}>
            <div style={{ color: C.accent, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.25em", marginBottom: "5px" }}>NOTE</div>
            <div style={{ color: C.mutedFg, fontSize: "0.8rem", lineHeight: 1.65 }}>
              Payment is collected after service completion. A receipt will be sent via SMS to <strong style={{ color: C.fg }}>{customerInfo.phone || "your number"}</strong>.
            </div>
          </div>
          <RippleBtn variant="outline" onClick={onNew} style={{ width: "100%", minHeight: "60px", fontSize: "0.875rem" }}>
            DONE — RETURN TO HOME
          </RippleBtn>
        </div>
      </div>
    </div>
  );
}

function PayCard({ icon, label, sub }) {
  const { addRipple, RippleLayer } = useRippleStatic();
  return (
    <button className="pay-card" onMouseDown={addRipple} onTouchStart={addRipple}>
      <RippleLayer dark={false} />
      <span style={{ fontSize: "1.4rem", lineHeight: 1, color: C.accent, transition: "color 0.22s" }}>{icon}</span>
      <span style={{ color: C.fg, fontWeight: 700, fontSize: "0.875rem", textTransform: "uppercase", letterSpacing: "-0.01em", transition: "color 0.22s" }}>{label}</span>
      <span style={{ color: C.mutedFg, fontSize: "0.68rem", transition: "color 0.22s" }}>{sub}</span>
    </button>
  );
}

/* ─────────────────────────────────────────────
   ROOT
───────────────────────────────────────────── */
export default function AntarXKiosk() {
  const [screen,           setScreen]           = useState("welcome");
  const [lang,             setLang]             = useState("en");
  const [vehicleType,      setVehicleType]      = useState(null);
  const [customerInfo,     setCustomerInfo]     = useState({ name: "", phone: "", reg: "" });
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedSlot,     setSelectedSlot]     = useState(null);
  const [bookingId]                             = useState(`AX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);

  const resetAll = () => {
    setVehicleType(null);
    setCustomerInfo({ name: "", phone: "", reg: "" });
    setSelectedServices([]);
    setSelectedSlot(null);
    setScreen("welcome");
  };

  const idle = useIdleTimeout(screen, resetAll);

  const toggleService = svc =>
    setSelectedServices(prev =>
      prev.find(s => s.id === svc.id) ? prev.filter(s => s.id !== svc.id) : [...prev, svc]
    );

  const services = vehicleType === "car" ? CAR_SERVICES : BIKE_SERVICES;
  const go = s => setScreen(s);

  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <Noise />
      <IdleWarning remaining={idle} onContinue={() => {}} />

      {screen === "welcome"  && <WelcomeScreen  onStart={() => go("vehicle")} lang={lang} setLang={setLang} />}
      {screen === "vehicle"  && <VehicleScreen  onSelect={v => { setVehicleType(v); go("checkin"); }} onBack={() => go("welcome")} />}
      {screen === "checkin"  && <CheckinScreen  vehicleType={vehicleType} info={customerInfo} setInfo={setCustomerInfo} onNext={() => go("services")} onBack={() => go("vehicle")} />}
      {screen === "services" && <ServicesScreen vehicleType={vehicleType} services={services} selectedServices={selectedServices} toggleService={toggleService} onNext={() => go("booking")} onBack={() => go("checkin")} />}
      {screen === "booking"  && <BookingScreen  selectedServices={selectedServices} selectedSlot={selectedSlot} setSelectedSlot={setSelectedSlot} customerInfo={customerInfo} vehicleType={vehicleType} onNext={() => go("confirm")} onBack={() => go("services")} />}
      {screen === "confirm"  && <ConfirmScreen  bookingId={bookingId} customerInfo={customerInfo} selectedSlot={selectedSlot} selectedServices={selectedServices} vehicleType={vehicleType} onTrack={() => go("tracking")} onNew={resetAll} />}
      {screen === "tracking" && <TrackingScreen bookingId={bookingId} customerInfo={customerInfo} vehicleType={vehicleType} onBill={() => go("billing")} onBack={() => go("confirm")} />}
      {screen === "billing"  && <BillingScreen  selectedServices={selectedServices} customerInfo={customerInfo} vehicleType={vehicleType} bookingId={bookingId} selectedSlot={selectedSlot} onBack={() => go("tracking")} onNew={resetAll} />}
    </>
  );
}
