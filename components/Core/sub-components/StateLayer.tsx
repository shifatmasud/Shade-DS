/**
 * Cloned from Shade-DS components/Core/sub-components/StateLayer.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion, type MotionValue } from 'framer-motion';
import { useHost, useHostEvents, useHostRect } from '../../../hooks/useHost';
import { shadeTime } from '../motion';

// Hover StateLayer (Shifat 2026-12-24): ease-out grow, ease-in
// shrink, both exactly 300ms — the Shade-DS Time["3x"] token, never
// a raw number. Gentle named eases: the old ease-out-quint curve
// reached most of its size early, so 300ms still felt too fast.
// Exported once and reused by every hover surface (Button,
// PodShell CheckCard, SegmentedTab) — no duplicate hover constants.
export const STATE_LAYER_GROW_TRANSITION = {
  duration: shadeTime["3x"] / 1000,
  ease: [0.22, 1, 0.36, 1],
} as const;
export const STATE_LAYER_SHRINK_TRANSITION = {
  duration: shadeTime["3x"] / 1000,
  ease: [0.4, 0, 1, 1],
} as const;
/* Glide reuses the grow transition (SegmentedTab selected pill):
   transform/layout only, never opacity. */
export const STATE_LAYER_MOVE_TRANSITION = STATE_LAYER_GROW_TRANSITION;
const FORCED_SPRING = { type: 'spring', stiffness: 600, damping: 34 } as const;

interface LayerInstance {
  id: number;
  isActive: boolean;
  frozenX?: number;
  frozenY?: number;
}

export interface StateLayerProps {
  color: string | MotionValue<string>;
  opacity?: number;
  transition?: any;
  forced?: boolean;
  parentRef?: React.RefObject<any>;
  mode?: 'parent' | 'sibling';
}

/**
 * 🔮 SMART STATE LAYER (Self-Aware Interactive Soul)
 */
export default function StateLayer({
  color,
  opacity = 0.1,
  transition,
  forced = false,
  parentRef,
  mode = 'parent'
}: StateLayerProps) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const target = useHost(containerRef, mode);
  const activeTarget = parentRef?.current || target;
  const rect = useHostRect(activeTarget);
  
  const [layers, setLayers] = useState<LayerInstance[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const prevActive = useRef(isActive);


  const maxDiameter = rect ? Math.hypot(rect.width, rect.height) * 2 : 0;

  useHostEvents(activeTarget, {
    pointerenter: (e: PointerEvent) => {
      // Full Button StateLayer must (Shifat 2026-12-23): touch press
      // grows the same layer, lift shrinks it. Buttons do not scrub —
      // no drag-across; this is press feedback only.
      if (activeTarget?.getAttribute('disabled') !== null) return;
      if (e.pointerType !== 'touch') setIsActive(true);
    },
    pointerleave: () => setIsActive(false),
    pointermove: (e: PointerEvent) => {
      if (!activeTarget || activeTarget.getAttribute('disabled') !== null) return;
      const r = activeTarget.getBoundingClientRect();
      setMousePos({ x: e.clientX - r.left, y: e.clientY - r.top });
    },
    pointerdown: (e: PointerEvent) => {
      if (!activeTarget || activeTarget.getAttribute('disabled') !== null) return;
      const r = activeTarget.getBoundingClientRect();
      setMousePos({ x: e.clientX - r.left, y: e.clientY - r.top });
      setIsActive(true);
    },
    pointerup: (e: PointerEvent) => {
      if (e.pointerType === 'touch') setIsActive(false);
    },
    pointercancel: () => setIsActive(false)
  });

  useEffect(() => {
    if (isActive && !prevActive.current) {
      // One free StateLayer per container: re-entering mid-shrink
      // revives the same layer instead of stacking/retriggering a new one.
      setLayers(prev => prev.length
        ? prev.map(l => ({ ...l, isActive: true, frozenX: undefined, frozenY: undefined }))
        : [{ id: Date.now() + Math.random(), isActive: true }]);
    } else if (!isActive && prevActive.current) {
      setLayers(prev => prev.map(l => l.isActive ? { ...l, isActive: false, frozenX: mousePos.x, frozenY: mousePos.y } : l));
    }
    prevActive.current = isActive;
  }, [isActive, mousePos.x, mousePos.y]);

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 'inherit',
    pointerEvents: 'none',
    touchAction: 'pan-y',
  };

  if (forced) {
    return (
      <div style={containerStyle}>
        <motion.div
          initial={reducedMotion ? false : { scale: 0.95 }}
          animate={{ scale: 1 }}
          transition={reducedMotion ? { duration: 0 } : (transition || FORCED_SPRING)}
          style={{ position: 'absolute', inset: 0, backgroundColor: color as any, opacity }}
        />
      </div>
    );
  }

  const getLayerTransition = (active: boolean) => {
    if (reducedMotion) return { duration: 0 };
    if (transition) return transition;
    return active ? STATE_LAYER_GROW_TRANSITION : STATE_LAYER_SHRINK_TRANSITION;
  };

  return (
    <div ref={containerRef} style={containerStyle}>
      <AnimatePresence>
        {layers.map(layer => {
          const currentX = layer.isActive ? mousePos.x : layer.frozenX;
          const currentY = layer.isActive ? mousePos.y : layer.frozenY;

          return (
            <motion.div
              key={layer.id}
              style={{
                position: 'absolute',
                left: currentX,
                top: currentY,
                width: maxDiameter,
                height: maxDiameter,
                x: '-50%',
                y: '-50%',
                backgroundColor: color as any,
                borderRadius: '50%',
                opacity: opacity,
              }}
              initial={{ scale: 0 }}
              animate={{ scale: layer.isActive ? 1 : 0 }}
              exit={{ scale: 0, transition: reducedMotion ? { duration: 0 } : (transition || STATE_LAYER_SHRINK_TRANSITION) }}
              transition={getLayerTransition(layer.isActive)}
              onAnimationComplete={() => { if (!layer.isActive) setLayers(prev => prev.filter(l => l.id !== layer.id)); }}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
