/**
 * Cloned from Shade-DS components/Core/Button.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SHADE-DS SYNC NOTE:
 * - Imports adapted to ./sub-components/* and ./sub-components/theme-shim (dark tokens).
 * - soundService: exact Shade-DS services/soundService.ts at ../../services/soundService;
 *   playSound('success' | 'tick' | 'whisper') calls restored verbatim.
 * - Named export `Button` added alongside default export, `ReturnType<typeof setTimeout>` replaces `NodeJS.Timeout` for browser tsconfig compatibility.
 * - Inline `width: '100%'` removed from `baseStyles` so buttons default to intrinsic `auto` width
 *   (fit content) instead of overriding CSS classes (`.btn-auto`, `.composer-btn`,
 *   `.composer-btn-talk`, `.panel-close`, `.menu-btn`, `.composer-add`, `.settings-back`,
 *   `.rail-btn`). No overrides: pill Radius.Full always, no override props.
 *
 * CORE RESTRUCTURE NOTE:
 * This is a pure, generic, production-ready "base" UI Button. It is 100% portable for other react projects.
 * It intentionally lacks the heavy orchestration of our custom design playground (3D space offsets, dynamic audio triggers).
 * To undo: replace its entire contents with /components/staged/Button.tsx.
 */
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';
import StateLayer from './sub-components/StateLayer';
import { buttonSpring } from './motion';
import RippleLayer from './sub-components/RippleLayer';
import SuccessLayer from './sub-components/SuccessLayer';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';
/** One Button (Shifat 2026-12-29): 3 variants x Error/Success states.
 *  No extra variants, no bespoke color escapes:
 *  every button color comes from this matrix, existing tokens only. */
export type ButtonState = 'default' | 'error' | 'success';
export type ButtonSize = 'S' | 'M' | 'L';

export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'className' | 'size'> {
  variant?: ButtonVariant;
  state?: ButtonState;
  size?: ButtonSize;
  label?: string;
  successLabel?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  enableSuccess?: boolean;
  /** Canonical layout only (no overrides): fill parent width. */
  fullWidth?: boolean;
  /** Canonical alignment only: text-link rows align glyph edge. */
  align?: 'center' | 'start';
  /* Morph layout (2026-12-29): opt-in framer layout so a label
     change (Copy -> Copied, Pause -> Resume) morphs the button
     size and glides siblings instead of snapping. Default off:
     approved Button geometry/motion unchanged unless asked. */
  layout?: boolean | 'position' | 'size' | 'preserve-aspect';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'primary',
  state = 'default',
  size = 'M',
  label,
  successLabel,
  icon,
  disabled = false,
  onClick,
  children,
  type = 'button',
  enableSuccess = false,
  fullWidth = false,
  align = 'center',
  ...rest
}, ref) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const localRef = React.useRef<HTMLButtonElement>(null);

  React.useImperativeHandle(ref, () => localRef.current!);

  const [isSuccess, setIsSuccess] = React.useState(false);
  const [isTouchPress, setIsTouchPress] = React.useState(false);
  const [isClicking, setIsClicking] = React.useState(false);
  const successTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.pointerType === 'touch') {
      setIsTouchPress(true);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch') {
      setIsTouchPress(false);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch') {
      setIsTouchPress(false);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    
    setIsClicking(true);
    setIsTouchPress(false);
    setTimeout(() => setIsClicking(false), 200);

    // If not in success mode, or if we want to allow multiple success ripples
    if (enableSuccess) {
      setIsSuccess(true);
      playSound('success');
      
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = setTimeout(() => setIsSuccess(false), 2000);
    } else {
      if (isSuccess) return; 
      playSound('tick');
    }
    
    if (onClick) onClick(e);
  };

  React.useEffect(() => {
    return () => {
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
    };
  }, []);

  // Color matrix: Primary = Accent filled, Secondary = Base Surface3
  // filled (separates from Surface2 cards, matches segmented track),
  // Tertiary = transparent text. Error/Success swap the semantic pair:
  // Primary takes the semantic Surface, Secondary/Tertiary keep their
  // fill and take the semantic Content. Tokens only, no bespoke color.
  const semantic = state === 'error' ? theme.Color.Error : state === 'success' ? theme.Color.Success : null;
  const fallbackBg = variant === 'tertiary'
    ? 'transparent'
    : semantic && variant === 'primary'
      ? semantic.Surface['1']
      : variant === 'primary'
        ? theme.Color.Accent.Surface['1']
        : theme.Color.Base.Surface['3'];
  const fallbackColor = semantic
    ? semantic.Content['1']
    : variant === 'primary'
      ? theme.Color.Accent.Content['1']
      : theme.Color.Base.Content['1'];
  const resolvedFill = fallbackBg;
  const resolvedColor = fallbackColor;

  const getButtonShadow = () => {
    // Standardize to 2 layers to prevent transition "snapping"
    const emptyShadow = '0 0 0 transparent';
    
    // No success glow (Shifat 2026-12-22): the 24px halo clipped at
    // accordion/scroller edges. SuccessLayer fill + check carry it.

    if (state === 'error') {
      return `${theme.border.getBorder1px(theme.Color.Error.Content['1']).boxShadow}, ${theme.effects['Effect.Shadow.Drop.1']}`;
    }
    return variant === 'primary'
      ? `${theme.effects['Effect.Shadow.Drop.1']}, ${emptyShadow}`
      : `${emptyShadow}, ${emptyShadow}`;
  };

  const getVariantStyles = () => ({
    background: resolvedFill,
    color: resolvedColor,
    border: 'none',
  });

  // Icon-only buttons (e.g. Talk 56px circle, menu/back/close/add/send 44px) must not receive
  // horizontal pill padding under border-box sizing, or their icon gets crushed to a few px.
  const isIconOnly =
    !label &&
    ((Boolean(icon) && !children) ||
      (React.Children.count(children) === 1 &&
        React.isValidElement(children) &&
        children.type !== 'span' &&
        children.type !== 'div' &&
        children.type !== React.Fragment));

  const getSizeStyles = () => {
    const pad = (y: string, x: string) => (isIconOnly ? 0 : `${y} ${x}`);
    switch (size) {
      case 'S': return { minHeight: theme.space['Space.5XL'], minWidth: theme.space['Space.5XL'], padding: pad(theme.space['Space.S'], theme.space['Space.L']), ...theme.Type.Readable.Label.S };
      case 'L': return { minHeight: theme.height['Height.L'], minWidth: theme.height['Height.L'], padding: pad(theme.space['Space.L'], theme.space['Space.2XL']), ...theme.Type.Readable.Label.L };
      case 'M': 
      default: return { minHeight: theme.space['Space.5XL'], minWidth: theme.space['Space.5XL'], padding: pad(theme.space['Space.M'], theme.space['Space.XL']), ...theme.Type.Readable.Label.M };
    }
  };

  const baseStyles: React.CSSProperties = {
    position: 'relative',
    display: 'inline-flex',
    width: fullWidth ? '100%' : 'auto',
    height: 'auto',
    maxWidth: '100%',
    boxSizing: 'border-box',
    textAlign: 'center',
    alignItems: 'center',
    justifyContent: align === 'start' ? 'flex-start' : 'center',
    gap: theme.space['Space.S'],
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? theme.opacity['Opacity.Disabled'] : 1,
    overflow: 'hidden',
    userSelect: 'none',
    boxShadow: getButtonShadow(),
    isolation: 'isolate',
    // GESTURE LOCKUP FIX: Keep pointerEvents as 'auto' during success to allow the browser and Framer Motion to receive pointerup/mouseup events, preventing UI freeze.
    pointerEvents: 'auto',
    ...getSizeStyles(),
    ...getVariantStyles(),
  };

  const renderIcon = (iconProp: React.ReactNode) => {
    if (!iconProp) return null;
    if (typeof iconProp === 'string') {
      let iconClass = iconProp;
      if (!iconClass.startsWith('ph-')) {
        iconClass = `ph-${iconClass.toLowerCase()}`;
      }
      if (!iconClass.includes('ph-bold')) {
        iconClass = `ph-bold ${iconClass}`;
      }
      return <i className={iconClass} style={{ fontSize: theme.Type.Readable.Label.L.fontSize }} />;
    }
    return iconProp;
  };

  const resolvedRadius = theme.radius['Radius.Full']; // pill only, no overrides (Shifat 2026-12-29)

  return (
    <motion.button
      layout
      ref={localRef}
      style={{
        ...baseStyles,
        borderRadius: resolvedRadius,
        background: 'transparent', // We'll use a layered background for the mask slide
      }}
      disabled={disabled}
      type={type}
      whileHover={disabled || reducedMotion ? undefined : { scale: 1.02, y: -1 }}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.95, y: 1 }}
      animate={
        reducedMotion
          ? { scale: 1, y: 0, boxShadow: getButtonShadow() }
          : {
              scale: isClicking ? 0.95 : (isTouchPress ? 1.05 : 1),
              y: isClicking ? 1 : (isTouchPress ? -2 : 0),
              boxShadow: getButtonShadow(),
            }
      }
      transition={reducedMotion ? { duration: 0 } : buttonSpring}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerEnter={(e) => { if (!disabled && e.pointerType !== 'touch') playSound('whisper', 0.5); }}
      data-success={isSuccess ? "true" : "false"}
      data-variant={variant}
      data-state={state}
      {...(rest as any)}
    >
      {/* Background Layers for Mask Slide */}
      <motion.div
        style={{
          position: 'absolute',
          inset: 0,
          background: fallbackBg,
          zIndex: -2,
        }}
      />
      <motion.div
        style={{
          position: 'absolute',
          inset: 0,
          background: resolvedFill,
          zIndex: -1,
        }}
      />

      {/* Content Container - Rendered with zero-layout-shift preservation */}
      {/* width 100% so full-width callers (CheckCard header) can lay
          out label + trailing caret across the button; auto-width
          buttons still size to content (max-content intrinsic). */}
      <motion.div layout="position" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0, width: '100%', maxWidth: '100%' }}>
        {/* Default Content (Always in flow, determines button size) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.space['Space.S'],
            minWidth: 0,
            width: '100%',
            maxWidth: '100%',
            flexWrap: 'wrap',
            overflowWrap: 'anywhere',
            zIndex: 1,
            pointerEvents: 'auto',
          }}
        >
          {icon && renderIcon(icon)}
          {children || (label && <span>{label}</span>)}
        </div>
      </motion.div>

      {/* Smart Interaction Layers */}
      {!disabled && (
        <>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none', zIndex: 2 }}>
            <StateLayer 
              color={semantic ? semantic.Surface['1'] : theme.Color.Accent.Surface['1']} 
              opacity={theme.opacity['Opacity.Hover']}
              parentRef={localRef}
            />
          </div>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none', zIndex: 2 }}>
            <RippleLayer 
              color={semantic ? semantic.Surface['1'] : theme.Color.Accent.Surface['1']}
              opacity={theme.opacity['Opacity.Pressed']}
              parentRef={localRef}
            />
          </div>
        </>
      )}

      {/* Success Mask Slide layer inside Core/Button - Moved to top of stack */}
      <SuccessLayer
        isSuccess={isSuccess}
        label={successLabel}
        size={size}
        zIndex={10}
        parentRef={localRef}
      />
    </motion.button>
  );
});

Button.displayName = 'Button';

export default Button;
