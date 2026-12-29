/**
 * Cloned from Shade-DS components/Core/sub-components/RippleLayer.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion, type MotionValue } from 'framer-motion';
import { useHost, useHostEvents, useHostRect } from '../../../hooks/useHost';
import { shadeTime } from '../motion';

const FORCED_SPRING = { type: 'spring', stiffness: 600, damping: 34 } as const;

export interface Ripple {
  id: number;
  x: number;
  y: number;
}

export interface RippleLayerProps {
  color: string | MotionValue<string>;
  opacity?: number;
  transition?: any;
  forced?: boolean;
  parentRef?: React.RefObject<any>;
  mode?: 'parent' | 'sibling';
}

/**
 * 💧 SMART RIPPLE LAYER (Self-Aware Tap / Click Burst)
 */
export default function RippleLayer({
  color,
  opacity = 0.15,
  transition,
  forced = false,
  parentRef,
  mode = 'parent'
}: RippleLayerProps) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const target = useHost(containerRef, mode);
  const activeTarget = parentRef?.current || target;
  const rect = useHostRect(activeTarget);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const maxDiameter = rect ? Math.hypot(rect.width, rect.height) * 2 : 0;

  useHostEvents(activeTarget, {
    click: (e: MouseEvent) => {
      if (!activeTarget || activeTarget.getAttribute('data-success') === 'true' || activeTarget.getAttribute('disabled') !== null) return;

      const currentRect = activeTarget.getBoundingClientRect();
      const x = e.detail === 0 ? currentRect.width / 2 : e.clientX - currentRect.left;
      const y = e.detail === 0 ? currentRect.height / 2 : e.clientY - currentRect.top;

      setRipples(prev => [...prev, { id: Date.now() + Math.random(), x, y }]);
    }
  });

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 'inherit',
    pointerEvents: 'none',
  };

  const effectiveTransition = useMemo(() => reducedMotion ? { duration: 0 } : (transition && typeof transition === 'object' && ((transition as any).duration !== undefined || (transition as any).type) ? transition : { duration: shadeTime['3x'] / 1000, ease: 'easeOut' }), [transition, reducedMotion]);

  if (forced) {
    return (
      <div style={containerStyle}>
        <motion.div
          initial={reducedMotion ? false : { scale: 0.98 }}
          animate={{ scale: 1 }}
          transition={reducedMotion ? { duration: 0 } : FORCED_SPRING}
          style={{ width: '100%', height: '100%', backgroundColor: color as any, pointerEvents: 'none', opacity }}
        />
      </div>
    );
  }

  if (reducedMotion) {
    return null;
  }

  return (
    <div ref={containerRef} style={containerStyle}>
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.div
            key={ripple.id}
            // Soft filled wash (Shade-DS): scale-only, constant opacity, soft radial edge.
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 1 }}
            style={{
              position: 'absolute',
              top: ripple.y,
              left: ripple.x,
              width: maxDiameter,
              height: maxDiameter,
              x: '-50%',
              y: '-50%',
              borderRadius: '50%',
              backgroundColor: color as any,
              WebkitMaskImage: 'radial-gradient(circle, black 55%, transparent 72%)',
              maskImage: 'radial-gradient(circle, black 55%, transparent 72%)',
              opacity,
            }}
            transition={effectiveTransition}
            onAnimationComplete={() => setRipples(prev => prev.filter(r => r.id !== ripple.id))}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
