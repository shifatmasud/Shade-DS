# ClickRipple (saved from Starfall, 2026-12-21)

Shifat: click ripple felt off in Starfall, replaced by border-glow click.
Code saved here before removal so it is never lost.

## Files
- `MagneticWaterButton.tsx` — exact Starfall component as removed:
  Codrops DistortedButtonEffects #09 watery ripple (SVG filter-ripple-2,
  feImage -> feDisplacementMap -> feComposite), Framer Motion `animate()`
  replacing GSAP TweenLite with exact timing (5s expand to 600, displacement
  30->0 over 3s, power1.out ease), magnetic hover proximity, Gemini outer glow.
- `ripple.svg` — exact original Codrops ripple.png bytes embedded base64.
- `magnetic-water-button.css` — Starfall styles excerpt (.mwb-* classes).

## Dependencies
- react, framer-motion (`animate`)
- Shade-DS Button (`./core/Button` in Starfall; adjust import) + Theme.tsx tokens
  (`--shade-*`, `--gemini-*` CSS vars from Starfall src/theme.ts)

## Attribution
Codrops DistortedButtonEffects #09 by Adrien Denat; ripple based on
Blake Bowen; original TweenLite by Jack Doyle/GreenSock. MIT-style Codrops
license: integrate and build upon, do not redistribute as-is.

## CSS excerpt (Starfall src/styles.css)

```css
/* ---- Primary circle watery click + magnetic proximity + outer blurry light glow ---- */
.mwb-anchor {
  position: relative;
  flex: none;
  width: var(--shade-height-l);
  height: var(--shade-height-l);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}
/* Original Codrops DistortedButtonEffects .svg-filters CSS */
.mwb-svg-filters {
  position: absolute;
  visibility: hidden;
  width: 1px;
  height: 1px;
}
.mwb-mover {
  position: relative;
  width: 100%;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}
.mwb-scale {
  position: relative;
  width: 100%;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
  isolation: isolate;
  /* Safe fallback stops (no plateau, vivid light hues, never dark/deep) for older WebViews */
  --mwb-gemini-stops:
    var(--gemini-red) 0deg,
    var(--gemini-blue-light) 75deg,
    var(--gemini-blue) 105deg,
    var(--gemini-green) 180deg,
    var(--gemini-yellow) 270deg,
    var(--gemini-red) 360deg;
}
@supports (color: color-mix(in oklch, red, blue)) {
  .mwb-scale {
    /* Seamless vivid-light Gemini stops with OKLCH intermediates (no dark/muddy midpoints, no plateaus) */
    --mwb-gemini-stops:
      var(--gemini-red) 0deg,
      color-mix(in oklch, var(--gemini-red) 67%, var(--gemini-blue-light)) 28deg,
      color-mix(in oklch, var(--gemini-red) 33%, var(--gemini-blue-light)) 52deg,
      var(--gemini-blue-light) 75deg,
      var(--gemini-blue) 100deg,
      color-mix(in oklch, var(--gemini-blue) 67%, var(--gemini-green)) 126deg,
      color-mix(in oklch, var(--gemini-blue) 33%, var(--gemini-green)) 152deg,
      var(--gemini-green) 180deg,
      color-mix(in oklch, var(--gemini-green) 67%, var(--gemini-yellow)) 210deg,
      color-mix(in oklch, var(--gemini-green) 33%, var(--gemini-yellow)) 240deg,
      var(--gemini-yellow) 270deg,
      color-mix(in oklch, var(--gemini-yellow) 67%, var(--gemini-red)) 300deg,
      color-mix(in oklch, var(--gemini-yellow) 33%, var(--gemini-red)) 330deg,
      var(--gemini-red) 360deg;
  }
}
/* Two-layer vivid-light outer glow with balanced blur (Shifat rules: vivid light, never dark, no border ring, no clipping; explicit exception to no-idle-shadow, voice button only) */
.mwb-scale::before,
.mwb-scale::after {
  content: "";
  position: absolute;
  z-index: -1;
  border-radius: var(--shade-radius-full);
  background: conic-gradient(from 0deg, var(--mwb-gemini-stops));
  pointer-events: none;
  animation: mwb-glow-spin calc(var(--shade-time-4x) * 20) linear infinite;
}
/* Wide halo (-12px inset, 16px blur, 0.55 opacity) — balanced soft bleed into #121212 */
.mwb-scale::before {
  inset: calc(-1 * var(--shade-space-m));
  filter: blur(var(--shade-space-l));
  opacity: calc(var(--shade-opacity-medium) + var(--shade-opacity-subtle) / 2);
}
/* Nearer halo (-6px inset, 10px blur, 0.5 opacity) — defined vivid-light aura around the white disc */
.mwb-scale::after {
  inset: calc(-1 * var(--shade-space-m) / 2);
  filter: blur(calc(var(--shade-space-s) + var(--shade-space-2xs)));
  opacity: var(--shade-opacity-medium);
}
/* Filtered button visual wrapper (disc + icon together; Gemini outer glow stays outside unfiltered).
   Exact Codrops DistortedButtonEffects #09 transition timing (0.45s ease-out) and circular radius;
   Starfall adaptation keeps 56px size, light white disc, dark icon, and no border ring. */
.mwb-visual {
  position: relative;
  width: 100%;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--shade-radius-full);
  transition: all 0.45s ease-out;
}
@supports (background: conic-gradient(in oklch, red, blue)) {
  .mwb-scale::before,
  .mwb-scale::after {
    background: conic-gradient(from 0deg in oklch, var(--mwb-gemini-stops));
  }
}
.mwb-mover:has(.mwb-btn:disabled) .mwb-scale::before,
.mwb-mover:has(.mwb-btn:disabled) .mwb-scale::after {
  opacity: calc(var(--shade-opacity-subtle) / 2);
  animation-play-state: paused;
}
.mwb-disc {
  position: absolute;
  inset: 0;
  border-radius: var(--shade-radius-full);
  background: var(--shade-accent-surface-1);
  pointer-events: none;
}
.mwb-btn {
  position: relative;
  z-index: 1;
}
@keyframes mwb-glow-spin {
  to {
    transform: rotate(360deg);
  }
}

```
