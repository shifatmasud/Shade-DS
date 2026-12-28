/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { motion } from 'framer-motion';
import { Morph, morphTransition } from './Morph.tsx';
import { useTheme } from '../../Theme.tsx';
import { playSound, playTypingSound } from '../../services/soundService';

interface InputProps {
  label?: string;
  variant?: 'boxed' | 'row';
  placeholder?: string;
  ariaLabel?: string;
  autoComplete?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLInputElement>) => void;
  wrapperStyle?: React.CSSProperties;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  style?: React.CSSProperties;
}

const Input: React.FC<InputProps> = ({ label, variant = 'boxed', placeholder, ariaLabel, autoComplete, onKeyDown, onPaste, wrapperStyle, value, onChange, type = 'text', style }) => {
  const { theme } = useTheme();

  const baseInputStyle: React.CSSProperties = {
    width: '100%',
    // Row variant (upstream) flexes in a row; boxed keeps the morph
    // >=48 touch target (Space.5XL) instead of Height.M (44px).
    ...(variant === 'row'
      ? { flex: 1, minWidth: 0, minHeight: theme.space['Space.5XL'], height: 'auto' as const }
      : { height: theme.space['Space.5XL'] }),
    padding: `0 ${theme.space['Space.M']}`,
    borderRadius: variant === 'row' ? theme.radius['Radius.L'] : theme.radius['Radius.S'],
    /* 
     * SHADE DSL REWRITE: Replaced 1px solid border with getBorder1px box shadow glow.
     * Plain CSS border is never used; Theme helper only.
     */
    ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
    backgroundColor: variant === 'row' ? theme.Color.Base.Surface[2] : theme.Color.Base.Surface[1],
    color: theme.Color.Base.Content[1],
    ...theme.Type.Readable.Body.M,
    outline: 'none',
    transition: `box-shadow ${theme.time['Time.2x']} ease`,
  };

  return (
    <Morph layout="size" layoutDependency={[label, variant]} style={wrapperStyle}>
      {label && <motion.label layout="position" style={{
        ...theme.Type.Readable.Label.S, 
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        display: 'block', 
        marginBottom: theme.space['Space.XS'], 
        color: theme.Color.Base.Content[2]
      }}>
        {label}
      </motion.label>}
      <motion.input
        layout="position"
        transition={morphTransition}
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
          e.currentTarget.style.boxShadow = `0 0 1px 0px ${theme.Color.Base.Content[1]}, inset 0 0 1px 0px ${theme.Color.Base.Content[1]}`;
        }}
        onBlur={(e) => {
          playSound('release');
          /* SHADE DSL REWRITE: blur shadow reset. To undo: revert back to customTarget.style.borderColor */
          e.currentTarget.style.boxShadow = `0 0 1px 0px ${theme.Color.Base.Surface[3]}, inset 0 0 1px 0px ${theme.Color.Base.Surface[3]}`;
        }}
      />
    </Morph>
  );
};

let lastTickTime = 0;

export default Input;
