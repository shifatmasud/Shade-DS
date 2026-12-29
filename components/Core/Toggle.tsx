/**
 * Cloned from Shade-DS components/Core/Toggle.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SHADE-DS SYNC NOTE (exact code + dependencies, 2026-12-22):
 * - Imports adapted to ./sub-components/theme-shim and ../../services/soundService
 *   (exact Shade-DS Theme.tsx tokens + sound service, already in Starfall).
 * - Monochrome only (Shifat's pick): active track uses Accent.Surface[1]
 *   instead of upstream purple Active.Content[1]. Nothing else recolored.
 * - Optional label (SwitchRow already renders label/description/state),
 *   disabled, and switch semantics (role/aria-checked/keyboard) on the track;
 *   upstream geometry, springs, clip reveal, stretch and sound unchanged.
 * - Keyboard focus-visible ring (Shifat 2026-12-29): Theme.tsx
 *   getOutline2px Focus token on the 48px hit wrapper (an inner
 *   ring on the track would be covered by its active/thumb layers),
 *   same pattern as
 *   PodShell CheckCard; pointer focus shows no ring.
 */
import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';

interface ToggleProps {
  label?: string;
  ariaLabel?: string;
  isOn: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

const Toggle: React.FC<ToggleProps> = ({ label, ariaLabel, isOn, disabled, onToggle }) => {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  const reducedMotion = useReducedMotion();

  const activeColor = theme.Color.Accent.Surface[1];

  // Thumb travel = exact Space.L token (track Space.3XL - thumb Space.L
     // - Space.XS padding each side); never a raw spacing number.
  const travel = Number.parseInt(theme.space['Space.L'], 10);
  const motionX = useMotionValue(isOn ? travel : 0);
  const springX = useSpring(motionX, { stiffness: 220, damping: 22, mass: 1 });

  useEffect(() => {
    motionX.set(isOn ? travel : 0);
  }, [isOn, motionX, travel]);

  const clampedX = useTransform(reducedMotion ? motionX : springX, v => Math.min(travel, Math.max(0, v)));
  const scaleX = useTransform(clampedX, [0, travel / 2, travel], reducedMotion ? [1, 1, 1] : [1, 1.75, 1]);

  const trackStyle: React.CSSProperties = {
    width: theme.space['Space.3XL'],
    height: theme.space['Space.XL'],
    borderRadius: theme.radius['Radius.Full'], // pill exceptions: toggles pill, thumb circle (2026-12-29)
    display: 'flex',
    alignItems: 'center',
    padding: theme.space['Space.XS'],
    cursor: disabled ? 'not-allowed' : 'pointer',
    flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: theme.Color.Base.Surface[3],
    boxSizing: 'border-box',
    outline: 'none',
    opacity: disabled ? theme.opacity['Opacity.Disabled'] : undefined,
  };

  const thumbStyle: React.CSSProperties = {
    width: theme.space['Space.L'],
    height: theme.space['Space.L'],
    borderRadius: '50%',
    backgroundColor: theme.Color.Base.Surface[1],
    boxShadow: theme.effects['Effect.Shadow.Drop.1'],
    position: 'relative',
    zIndex: 2,
  };

  const activate = () => {
    if (disabled) return;
    playSound('toggle');
    onToggle();
  };

  const track = (
    <div onClick={activate} style={{ minWidth: theme.space['Space.5XL'], minHeight: theme.space['Space.5XL'], display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, borderRadius: theme.radius['Radius.Full'], ...(focused && !disabled ? theme.border.getOutline2px(theme.Color.Focus.Content['1']) : {}) }}>
    <motion.div
      role="switch"
      aria-checked={isOn}
      aria-label={ariaLabel ?? label}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      style={trackStyle}
      onFocus={(e) => setFocused(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      onClick={(e) => {
        e.stopPropagation();
        activate();
      }}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          activate();
        }
      }}
    >
      <AnimatePresence mode="popLayout">
        {isOn && (
          <motion.div
            key="active-bg"
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            exit={{ clipPath: 'inset(0 0 0 100%)' }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 22 }}
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: activeColor,
              zIndex: 1,
            }}
          />
        )}
      </AnimatePresence>
      <motion.div
        layout="size"
        transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 22 }}
        style={{
          ...thumbStyle,
          x: clampedX,
          scaleX,
          originX: 0.5,
          originY: 0.5
        }}
      />
    </motion.div>
    </div>
  );

  if (!label) return track;

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <label style={{ ...theme.Type.Readable.Label.S, color: theme.Color.Base.Content[2] }}>
        {label}
      </label>
      {track}
    </div>
  );
};

export default Toggle;
