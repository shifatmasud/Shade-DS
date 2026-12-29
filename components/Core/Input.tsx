/**
 * Cloned from Shade-DS components/Core/Input.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SHADE-DS SYNC NOTE (exact code + dependencies, 2026-12-22):
 * - Imports adapted to ./sub-components/theme-shim and ../../services/soundService
 *   (exact Shade-DS Theme.tsx tokens + sound service, already in Starfall).
 * - label optional (Starfall rows already label; no duplicate uppercase label),
 *   plus placeholder/ariaLabel/autoComplete/onKeyDown/wrapperStyle passthrough.
 * - Exact focus glow, getBorder1px resting border, typing/press/release
 *   sounds, Space.5XL (48px) Radius.L field (pill only buttons, 2026-12-29), Body.M unchanged. Callers pass Surface[2] fill +
 *   Radius.L via upstream style prop so the field reads on Starfall's
 *   white settings surface (upstream Surface[1]/Radius.S defaults kept).
 */
import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound, playTypingSound } from '../../services/soundService';

interface InputProps {
  label?: string;
  variant?: 'boxed' | 'row';
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  style?: React.CSSProperties;
  wrapperStyle?: React.CSSProperties;
  placeholder?: string;
  ariaLabel?: string;
  autoComplete?: string;
  id?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLInputElement>) => void;
}

const Input: React.FC<InputProps> = ({ label, variant = 'row', value, onChange, type = 'text', style, wrapperStyle, placeholder, ariaLabel, autoComplete, onKeyDown, onPaste, id }) => {
  const { theme } = useTheme();
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const baseInputStyle: React.CSSProperties = {
    width: '100%',
    // Starfall Input row variant exact geometry; fill Surface[1] is
    // figure-ground on DroidPod Surface[2] cards (Starfall row sits
    // on Surface[1] page with Surface[2] fill — same separation).
    ...(variant === 'row'
      ? { flex: 1, minWidth: 0, minHeight: theme.space['Space.5XL'], height: 'auto' as const }
      : { height: theme.height['Height.M'] }),
    padding: `0 ${theme.space['Space.M']}`,
    borderRadius: variant === 'row' ? theme.radius['Radius.L'] : theme.radius['Radius.S'],
    /* Shade-DS custom 1px border (getBorder1px), never plain CSS border. */
    ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
    backgroundColor: variant === 'row' ? theme.Color.Base.Surface[1] : theme.Color.Base.Surface[1],
    color: theme.Color.Base.Content[1],
    ...theme.Type.Readable.Body.M,
    outline: 'none',
    transition: `box-shadow ${theme.time['Time.2x']} ease`,
  };

  return (
    <motion.div layout style={wrapperStyle}>
      {label && (<label htmlFor={inputId} style={{ 
        ...theme.Type.Readable.Label.S, 
        textTransform: 'uppercase',
        display: 'block', 
        marginBottom: theme.space['Space.XS'], 
        color: theme.Color.Base.Content[2],
      }}>
        {label}
      </label>)}
      <input
        id={inputId}
        type={type}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel ?? label}
        autoComplete={autoComplete}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onChange={(e) => {
          onChange(e);
          playTypingSound();
        }} 
        style={{ ...baseInputStyle, ...style }} 
        onFocus={(e) => {
          playSound('press');
          /* SHADE DSL REWRITE: focus shadow update. To undo: revert back to customTarget.style.borderColor */
          e.currentTarget.style.boxShadow = theme.border.getBorder1px(theme.Color.Base.Content[1]).boxShadow;
          const ring = theme.border.getOutline2px(theme.Color.Focus.Content['1']);
          e.currentTarget.style.outline = ring.outline;
          e.currentTarget.style.outlineOffset = ring.outlineOffset;
        }}
        onBlur={(e) => {
          playSound('release');
          /* SHADE DSL REWRITE: blur shadow reset. To undo: revert back to customTarget.style.borderColor */
          e.currentTarget.style.boxShadow = theme.border.getBorder1px(theme.Color.Base.Surface[3]).boxShadow;
          e.currentTarget.style.outline = 'none';
        }}
      />
    </motion.div>
  );
};

let lastTickTime = 0;

export default Input;
