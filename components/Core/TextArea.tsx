/**
 * Cloned from Shade-DS components/Core/TextArea.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SHADE-DS SYNC NOTE (exact code + dependencies, 2026-12-22):
 * - Imports adapted to ./sub-components/theme-shim and ../../services/soundService
 *   (exact Shade-DS Theme.tsx tokens + sound service, already in Starfall).
 * - placeholder/ariaLabel/autoComplete/rows/className/onKeyDown/onPaste/onDrop
 *   passthrough only; exact Expressive.Data type, Surface[3], Radius.M,
 *   Space.12XL min height, sounds unchanged. Callers may pass Surface[2] +
 *   Radius.L via upstream style prop to read on white settings (Input lesson).
 */
import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound, playTypingSound } from '../../services/soundService';

interface TextAreaProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  style?: React.CSSProperties;
  placeholder?: string;
  ariaLabel?: string;
  autoComplete?: string;
  rows?: number;
  className?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onDrop?: (e: React.DragEvent<HTMLTextAreaElement>) => void;
  onDragOver?: (e: React.DragEvent<HTMLTextAreaElement>) => void;
}

const TextArea: React.FC<TextAreaProps> = ({ value, onChange, onFocus, onBlur, style, placeholder, ariaLabel, autoComplete, rows, className, onKeyDown, onPaste, onDrop, onDragOver }) => {
  const { theme } = useTheme();

  const baseStyle: React.CSSProperties = {
    ...theme.Type.Expressive.Data,
    width: '100%',
    minHeight: theme.space['Space.12XL'],
    backgroundColor: theme.Color.Base.Surface[3],
    padding: theme.space['Space.M'],
    borderRadius: theme.radius['Radius.M'],
    color: theme.Color.Base.Content[1],
    resize: 'none',
    outline: 'none',
    ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
  };

  return (
    <motion.textarea
      layout
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoComplete={autoComplete}
      rows={rows}
      className={className}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onChange={(e) => {
        onChange(e);
        playTypingSound();
      }}
      onFocus={(e) => {
        e.currentTarget.style.boxShadow = theme.border.getBorder1px(theme.Color.Base.Content[1]).boxShadow;
        playSound('press');
        if (onFocus) onFocus();
      }}
      onBlur={(e) => {
        e.currentTarget.style.boxShadow = theme.border.getBorder1px(theme.Color.Base.Surface[3]).boxShadow;
        playSound('release');
        if (onBlur) onBlur();
      }}
      spellCheck={false}
      style={{ ...baseStyle, ...style }}
    />
  );
};

let lastTickTime = 0;

export default TextArea;
