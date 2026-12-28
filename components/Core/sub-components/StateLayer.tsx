/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, type MotionValue } from 'framer-motion';
import { useHost, useHostEvents, useHostRect } from '../../../hooks/useHost.ts';

/**
 * Hover StateLayer grow/shrink = scale ONLY (Shifat 2026-12-27):
 * fixed-diameter circle, constant opacity, zero opacity animation,
 * no width/height animation. 300ms (Theme Time.3x): ease-out grow,
 * ease-in shrink — same shared timing as HoverPillRows/Select.
 */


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
    pointerup: (e: PointerEvent) => { if (e.pointerType === 'touch') setIsActive(false); },
    pointercancel: () => setIsActive(false)
  });

  useEffect(() => {
    if (isActive && !prevActive.current) {
      setLayers(prev => [...prev, { id: Date.now() + Math.random(), isActive: true }]);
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
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            style={{ position: 'absolute', inset: 0, backgroundColor: color as any, opacity }}
        />
      </div>
    );
  }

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
              exit={{ scale: 0 }}
              transition={transition || (layer.isActive ? { duration: 0.3, ease: [0.22, 1, 0.36, 1] } : { duration: 0.3, ease: [0.4, 0, 1, 1] })}
              onAnimationComplete={() => { if (!layer.isActive) setLayers(prev => prev.filter(l => l.id !== layer.id)); }}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
