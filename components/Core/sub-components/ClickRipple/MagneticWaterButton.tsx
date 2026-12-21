import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { animate, type AnimationPlaybackControls } from "framer-motion";
import ripplePng from "../assets/ripple.svg";
import { Button, type ButtonProps } from "./core/Button";
import { shadeTokens } from "../theme";

export interface MagneticWaterButtonProps extends ButtonProps {
  /** Fine-pointer proximity radius in CSS px around the stationary button center. */
  proximityRadius?: number;
  /** Maximum magnetic translation in CSS px. */
  maxOffset?: number;
}

type TweenInstance = AnimationPlaybackControls;

const DEFAULT_PROXIMITY_RADIUS = 72;
const DEFAULT_MAX_OFFSET = 6;
const SPRING_STIFFNESS = 320;
const SPRING_DAMPING = 24;
const SPRING_MAX_STEP = 0.008;
const POINTER_DOWN_MAX_AGE_MS = 1000;
const LOCK_SCALE = { scale: 1, y: 0 } as const;

function normalizeClientOffset(
  el: HTMLElement,
  clientX: number,
  clientY: number,
): { offsetX: number; offsetY: number } {
  const rect = el.getBoundingClientRect();
  const baseWidth = el.offsetWidth;
  const baseHeight = el.offsetHeight;
  const scaleX = baseWidth > 0 && rect.width > 0 ? rect.width / baseWidth : 1;
  const scaleY = baseHeight > 0 && rect.height > 0 ? rect.height / baseHeight : 1;
  return {
    offsetX: (clientX - rect.left) / scaleX,
    offsetY: (clientY - rect.top) / scaleY,
  };
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

/**
 * Primary circle wrapper for Shade-DS Button adding:
 * 1. Exact Codrops DistortedButtonEffects #09 ripple click effect
 *    (Adrien Denat; ripple based on Blake Bowen; original TweenLite/GSAP by Jack Doyle/GreenSock, replaced here by Framer Motion animate;
 *    Codrops/MIT license: integrate and build upon, do not redistribute as-is):
 *    - SVG filter `filter-ripple-2` with original default filter region, exact chain
 *      feImage (exact ripple.png bytes embedded in src/assets/ripple.svg — byte-identical
 *      runtime asset emitted as a separate cached asset, not inlined JS; text push route
 *      corrupts binary) -> feDisplacementMap (sRGB, R/G) ->
 *      feComposite (in) -> feComposite (over SourceGraphic).
 *    - Filter applied continuously to `.mwb-visual` (disc + icon together), matching
 *      the original whole-button filter. Gemini outer glow stays outside unfiltered.
 *    - Click-triggered Motion animation (exact TweenLite timing/ease): 5s expansion (`-=300`, `600x600`) and
 *      3s displacement scale (`30 -> 0`) with default GSAP ease. Starfall adaptation
 *      uses the exact `.mwb-visual` border-box coordinate origin across all browsers
 *      (original non-Firefox `+20` compensation removed after measured +20px/+20px
 *      ripple drift), captures scale-normalized `.mwb-visual` `offsetX`/`offsetY` +
 *      timestamp at `pointerdown` and reuses those stored offsets directly when click
 *      occurs within 1000ms (preventing drift if the rect moves before click; fallback
 *      click `clientX`/`clientY` are normalized against the current rect; keyboard
 *      `e.detail === 0` stays centered). Previous animations are stopped on rapid
 *      re-click (matching the original overwrite behavior) and on
 *      unmount.
 * 2. Magnetic hover proximity (separate Starfall feature): fine mouse pointers within
 *    proximityRadius gently pull the inner mover via rAF damped spring capped at maxOffset.
 *    Center is measured on the stationary anchor to avoid jitter loops or layout shifts.
 * 3. Outer blurry light glow (Starfall adaptation): seamless two-layer vivid-light Gemini
 *    halo behind the button visual (.mwb-scale::before wide 16px blur at -12px inset,
 *    .mwb-scale::after nearer 10px blur at -6px inset; explicit Shifat exception to
 *    no-idle-shadow for this button only). Kept outside `.mwb-visual` so it stays
 *    unfiltered and unclipped while magnetic pull carries everything together.
 */
export const MagneticWaterButton = React.forwardRef<HTMLButtonElement, MagneticWaterButtonProps>(({
  proximityRadius = DEFAULT_PROXIMITY_RADIUS,
  maxOffset = DEFAULT_MAX_OFFSET,
  className,
  disabled = false,
  onClick,
  onPointerDown,
  onKeyDown,
  onKeyUp,
  children,
  ...rest
}, ref) => {
  const rawId = useId();
  const idSuffix = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = idSuffix ? `filter-ripple-2-${idSuffix}` : "filter-ripple-2";

  const anchorRef = useRef<HTMLSpanElement>(null);
  const moverRef = useRef<HTMLSpanElement>(null);
  const visualRef = useRef<HTMLSpanElement>(null);
  const feImageRef = useRef<SVGFEImageElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const rippleTweensRef = useRef<{ feImage: TweenInstance | null; dm: TweenInstance | null }>({
    feImage: null,
    dm: null,
  });
  const lastPointerDownRef = useRef<{ offsetX: number; offsetY: number; time: number } | null>(null);

  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const finePointer = useMediaQuery("(pointer: fine)");
  const rippleEnabled = !disabled && !reducedMotion;

  const killRippleTweens = useCallback(() => {
    rippleTweensRef.current.feImage?.stop();
    rippleTweensRef.current.dm?.stop();
    rippleTweensRef.current.feImage = null;
    rippleTweensRef.current.dm = null;
  }, []);

  // Cleanup active Motion animations on unmount.
  useEffect(() => () => killRippleTweens(), [killRippleTweens]);

  // Reset filter attributes and stop tweens if disabled or reduced motion turns on.
  useEffect(() => {
    if (!rippleEnabled) {
      lastPointerDownRef.current = null;
      killRippleTweens();
      const turb = feImageRef.current;
      if (turb) {
        turb.setAttribute("x", "30");
        turb.setAttribute("y", "20");
        turb.setAttribute("width", "0");
        turb.setAttribute("height", "0");
      }
      if (dispRef.current) {
        dispRef.current.setAttribute("scale", "20");
      }
    }
  }, [rippleEnabled, killRippleTweens]);

  // Magnetic hover proximity — fine mouse pointers only, zero idle rAF loop.
  useEffect(() => {
    const mover = moverRef.current;
    if (!finePointer || reducedMotion || disabled) {
      if (mover) mover.style.transform = "";
      return;
    }

    const pos = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let rafId = 0;
    let lastTime = 0;

    const step = (now: number) => {
      const node = moverRef.current;
      if (!node) {
        rafId = 0;
        return;
      }

      const totalDt = lastTime ? Math.min(0.032, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      let remaining = totalDt;
      while (remaining > 0) {
        const dt = Math.min(SPRING_MAX_STEP, remaining);
        const ax = (target.x - pos.x) * SPRING_STIFFNESS - vel.x * SPRING_DAMPING;
        const ay = (target.y - pos.y) * SPRING_STIFFNESS - vel.y * SPRING_DAMPING;
        vel.x += ax * dt;
        vel.y += ay * dt;
        pos.x += vel.x * dt;
        pos.y += vel.y * dt;
        remaining -= dt;
      }

      const settled =
        Math.hypot(pos.x - target.x, pos.y - target.y) < 0.04 &&
        Math.hypot(vel.x, vel.y) < 0.04;

      if (settled) {
        pos.x = target.x;
        pos.y = target.y;
        vel.x = 0;
        vel.y = 0;
        rafId = 0;
        lastTime = 0;
        if (target.x === 0 && target.y === 0) {
          node.style.transform = "";
        } else {
          node.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
        }
        return;
      }

      node.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      rafId = window.requestAnimationFrame(step);
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(step);
      }
    };

    const resetTarget = () => {
      if (target.x !== 0 || target.y !== 0 || pos.x !== 0 || pos.y !== 0) {
        target.x = 0;
        target.y = 0;
        ensureLoop();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > 0 && dist < proximityRadius) {
        // C1-smooth radial pull: 0 at center, peaks at maxOffset at radius/2, 0 at boundary.
        const u = dist / proximityRadius;
        const mag = 4 * u * (1 - u) * maxOffset;
        target.x = (dx / dist) * mag;
        target.y = (dy / dist) * mag;
        ensureLoop();
      } else {
        resetTarget();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", resetTarget);
    window.addEventListener("blur", resetTarget);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", resetTarget);
      window.removeEventListener("blur", resetTarget);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (moverRef.current) moverRef.current.style.transform = "";
    };
  }, [finePointer, reducedMotion, disabled, proximityRadius, maxOffset]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (rippleEnabled) {
      const refEl = visualRef.current ?? anchorRef.current;
      if (refEl) {
        const { offsetX, offsetY } = normalizeClientOffset(refEl, e.clientX, e.clientY);
        lastPointerDownRef.current = {
          offsetX,
          offsetY,
          time: Date.now(),
        };
      } else {
        lastPointerDownRef.current = null;
      }
    }
    onPointerDown?.(e);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const pointerPoint = lastPointerDownRef.current;
    lastPointerDownRef.current = null;

    if (rippleEnabled) {
      const turb = feImageRef.current;
      const dm = dispRef.current;
      if (turb && dm) {
        const refEl = visualRef.current ?? anchorRef.current;
        const fallbackHalf = shadeTokens.Height.L / 2; // 28 for 56px button
        let offsetX = fallbackHalf;
        let offsetY = fallbackHalf;

        if (e.detail === 0) {
          if (refEl) {
            const rect = refEl.getBoundingClientRect();
            const baseWidth = refEl.offsetWidth;
            const baseHeight = refEl.offsetHeight;
            offsetX = baseWidth > 0 ? baseWidth / 2 : rect.width > 0 ? rect.width / 2 : fallbackHalf;
            offsetY = baseHeight > 0 ? baseHeight / 2 : rect.height > 0 ? rect.height / 2 : fallbackHalf;
          }
        } else if (
          pointerPoint !== null &&
          Date.now() - pointerPoint.time <= POINTER_DOWN_MAX_AGE_MS
        ) {
          // Reuse offsets captured at pointerdown directly instead of recomputing
          // against a rect that may have shifted before click fired.
          offsetX = pointerPoint.offsetX;
          offsetY = pointerPoint.offsetY;
        } else if (refEl) {
          const normalized = normalizeClientOffset(refEl, e.clientX, e.clientY);
          offsetX = normalized.offsetX;
          offsetY = normalized.offsetY;
        }

        // Codrops DistortedButtonEffects #09 tween logic (initBt9) with exact `.mwb-visual`
        // border-box origin. Original non-Firefox +20 compensation is removed for all browsers:
        // Starfall has no original outer-ring geometry, so +20 shifted the ripple center +20px
        // right/+20px down (measured 28,28 -> 48,48; 15.7,15.7 -> 36,36).
        killRippleTweens();
        turb.setAttribute("x", String(offsetX));
        turb.setAttribute("y", String(offsetY));
        turb.setAttribute("width", "0");
        turb.setAttribute("height", "0");
        // Framer Motion animate() replaces GSAP TweenLite (removed per
        // Shifat: "Rm gsap. Framer motion is enough") with the exact
        // effect-9 timing and GSAP's default power1.out ease curve
        // (1-(1-t)^2), so the watery feel is unchanged.
        const power1Out = (t: number) => 1 - (1 - t) ** 2;
        rippleTweensRef.current.feImage = animate(0, 1, {
          duration: 5,
          ease: power1Out,
          onUpdate: (v) => {
            turb.setAttribute("x", String(offsetX - 300 * v));
            turb.setAttribute("y", String(offsetY - 300 * v));
            turb.setAttribute("width", String(600 * v));
            turb.setAttribute("height", String(600 * v));
          },
        });
        rippleTweensRef.current.dm = animate(30, 0, {
          duration: 3,
          ease: power1Out,
          onUpdate: (v) => dm.setAttribute("scale", String(v)),
        });
      }
    }
    onClick?.(e);
  };

  return (
    <span ref={anchorRef} className="mwb-anchor">
      <svg className="mwb-svg-filters" aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId}>
            <feImage
              ref={feImageRef}
              href={ripplePng}
              x="30"
              y="20"
              width="0"
              height="0"
              result="ripple"
            />
            <feDisplacementMap
              ref={dispRef}
              xChannelSelector="R"
              yChannelSelector="G"
              colorInterpolationFilters="sRGB"
              in="SourceGraphic"
              in2="ripple"
              scale="20"
              result="dm"
            />
            <feComposite operator="in" in2="ripple" />
            <feComposite in2="SourceGraphic" />
          </filter>
        </defs>
      </svg>
      <span ref={moverRef} className="mwb-mover">
        <span className="mwb-scale">
          <span
            ref={visualRef}
            className="mwb-visual"
            style={rippleEnabled ? { filter: `url(#${filterId})` } : undefined}
          >
            <span className="mwb-disc" aria-hidden="true" />
            <Button
              ref={ref}
              variant="tertiary"
              size="L"
              customRadius="full"
              customColor="var(--shade-accent-content-1)"
              className={className ? `mwb-btn ${className}` : "mwb-btn"}
              disabled={disabled}
              whileHover={LOCK_SCALE}
              whileTap={LOCK_SCALE}
              animate={LOCK_SCALE}
              onClick={handleClick}
              onPointerDown={handlePointerDown}
              onKeyDown={onKeyDown}
              onKeyUp={onKeyUp}
              {...rest}
            >
              {children}
            </Button>
          </span>
        </span>
      </span>
    </span>
  );
});

MagneticWaterButton.displayName = "MagneticWaterButton";

export default MagneticWaterButton;
