/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * CORE RESTRUCTURE NOTE:
 * This is a pure, generic, production-ready "base" UI Button. It is 100% portable for other react projects.
 * It intentionally lacks the heavy orchestration of our custom design playground (3D space offsets, dynamic audio triggers).
 * To undo: replace its entire contents with /components/staged/Button.tsx.
 */
import React from 'react';
import { motion, type MotionValue, useMotionValue, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import StateLayer from './sub-components/StateLayer.tsx';
import RippleLayer from './sub-components/RippleLayer.tsx';
import SuccessLayer from './sub-components/SuccessLayer.tsx';
import { playSound } from '../../services/soundService';
import { morphTransition } from './Morph.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'outline' | 'destructive';
export type ButtonSize = 'S' | 'M' | 'L';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label?: string;
  successLabel?: string;
  icon?: React.ReactNode;
  customFill?: string | MotionValue<string>;
  customColor?: string | MotionValue<string>;
  customRadius?: string | MotionValue<string>;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  style?: React.CSSProperties;
  enableSuccess?: boolean;
  /** What changed the button's size (label swap etc.); layout morphs only then. */
  layoutDependency?: unknown;
  // Allow custom motion values
  animate?: any;
  whileHover?: any;
  whileTap?: any;
  transition?: any;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'primary',
  size = 'M',
  label,
  successLabel,
  icon,
  customFill,
  customColor,
  customRadius,
  disabled = false,
  onClick,
  style,
  children,
  type = 'button',
  enableSuccess = false,
  layoutDependency,
  // standard motion attributes can be default or customized
  animate,
  whileHover,
  whileTap,
  transition,
  ...rest
}, ref) => {
  const { theme } = useTheme();
  const localRef = React.useRef<HTMLButtonElement>(null);

  React.useImperativeHandle(ref, () => localRef.current!);

  const [isSuccess, setIsSuccess] = React.useState(false);
  const [showGlow, setShowGlow] = React.useState(false);
  const [isTouchPress, setIsTouchPress] = React.useState(false);
  const [isClicking, setIsClicking] = React.useState(false);
  const successTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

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

  // Simple, elegant motion value handler for blank states
  const useResolvedMotionValue = (prop: any, fallback: string): any => {
    const isMV = prop && typeof prop === 'object' && 'get' in prop && 'on' in prop;
    const resolvedMV = useMotionValue(isMV ? (prop.get() || fallback) : (prop || fallback));
    
    React.useEffect(() => {
      const updateValue = () => {
        const currentVal = isMV ? prop.get() : prop;
        resolvedMV.set(currentVal || fallback);
      };
      
      updateValue();
      
      if (isMV) {
        const unsubscribe = prop.on("change", (v: any) => {
          resolvedMV.set(v || fallback);
        });
        return unsubscribe;
      }
    }, [prop, isMV, fallback]);

    return resolvedMV;
  };

  const fallbackBg = variant === 'primary' 
    ? theme.Color.Accent.Surface['1'] 
    : (variant === 'destructive' 
       ? theme.Color.Error.Surface['1'] 
       : (variant === 'secondary' ? theme.Color.Base.Surface['2'] : 'transparent'));

  const fallbackColor = variant === 'primary' 
    ? theme.Color.Accent.Content['1'] 
    : (variant === 'destructive' 
       ? theme.Color.Error.Content['1'] 
       : theme.Color.Base.Content['1']);

  const isOutlineOrTertiary = variant === 'outline' || variant === 'tertiary';
  const resolvedFill = useResolvedMotionValue(isOutlineOrTertiary ? 'transparent' : customFill, fallbackBg);
  const resolvedColor = useResolvedMotionValue(customColor, fallbackColor);

  const getButtonShadow = () => {
    // Standardize to 2 layers to prevent transition "snapping"
    const emptyShadow = '0 0 0 rgba(0,0,0,0)';
    
    // Maintain glow as long as showGlow is true OR isSuccess is true
    // No success glow (2026-12-22): halo clipped at scroller edges.

    switch (variant) {
      case 'primary':
        return `${theme.effects['Effect.Shadow.Drop.1']}, ${emptyShadow}`;
      case 'destructive':
        return `0 0 1px 0px ${theme.Color.Error.Content['1']}, ${theme.effects['Effect.Shadow.Drop.1']}`;
      case 'outline':
      case 'secondary':
      case 'tertiary':
      default:
        return `${emptyShadow}, ${emptyShadow}`;
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          background: resolvedFill,
          color: resolvedColor,
          borderStyle: 'none',
        };
      case 'secondary':
        return {
          background: resolvedFill,
          color: resolvedColor,
          borderStyle: 'none',
        };
      case 'outline':
        return {
          background: resolvedFill,
          color: resolvedColor,
          ...theme.border.getBorder1px(theme.Color.Base.Content['3']),
        };
      case 'destructive':
        return {
          background: resolvedFill,
          color: resolvedColor,
          borderStyle: 'none',
        };
      case 'tertiary':
      default:
        return {
          background: resolvedFill,
          color: resolvedColor,
          borderStyle: 'none',
        };
    }
  };

  // Auto >=48x48 (Space.5XL), Shade padding, height/width auto so long
  // labels grow instead of cutting off. Icon-only gets no pill padding
  // or the icon is crushed under border-box (matches Starfall Button).
  const isIconOnly = !label && ((Boolean(icon) && !children) ||
    (React.Children.count(children) === 1 && React.isValidElement(children) &&
      children.type !== 'span' && children.type !== 'div' && children.type !== React.Fragment));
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
    width: 'auto',
    height: 'auto',
    maxWidth: '100%',
    boxSizing: 'border-box',
    textAlign: 'center',
    alignItems: 'center',
    justifyContent: 'center',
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
      return <i className={iconClass} style={{ fontSize: '1.20em' }} />;
    }
    return iconProp;
  };

  const handleSuccessComplete = React.useCallback(() => setShowGlow(true), []);

  return (
    <motion.button
      layout="size"
      layoutDependency={layoutDependency ?? [label, size, variant, Boolean(icon)]}
      ref={localRef}
      style={{
        ...baseStyles,
        borderRadius: customRadius || theme.radius['Radius.Full'],
        ...style,
        background: 'transparent', // We'll use a layered background for the mask slide
      }}
      disabled={disabled}
      type={type}
      whileHover={disabled ? undefined : (whileHover || { scale: 1.02, y: -1 })}
      whileTap={disabled ? undefined : (whileTap || { scale: 0.95, y: 1 })}
      animate={{
        scale: isClicking ? 0.95 : (isTouchPress ? 1.05 : 1),
        y: isClicking ? 1 : (isTouchPress ? -2 : 0),
        boxShadow: getButtonShadow(),
        ...(animate || {})
      }}
      transition={{ layout: morphTransition, ...(transition || { type: 'spring', stiffness: 400, damping: 30 }) }}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerEnter={(e) => { if (!disabled && e.pointerType !== 'touch') playSound('whisper', 0.5); }}
      data-success={isSuccess ? "true" : "false"}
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
      <motion.div layout="position" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0, maxWidth: '100%' }}>
        {/* Default Content (Always in flow, determines button size) */}
        <motion.div
          layout="position"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.space['Space.S'],
            minWidth: 0,
            maxWidth: '100%',
            flexWrap: 'wrap',
            overflowWrap: 'anywhere',
            zIndex: 1,
            pointerEvents: 'auto',
          }}
        >
          {icon && renderIcon(icon)}
          {children || (label && <motion.span layout="position">{label}</motion.span>)}
        </motion.div>
      </motion.div>

      {/* Smart Interaction Layers */}
      {!disabled && (
        <>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none', zIndex: 2 }}>
            <StateLayer 
              color={resolvedColor} 
              opacity={theme.opacity['Opacity.Hover']}
              parentRef={localRef}
            />
          </div>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none', zIndex: 2 }}>
            <RippleLayer 
              color={resolvedColor}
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
        onComplete={handleSuccessComplete}
        onExitComplete={() => setShowGlow(false)}
        parentRef={localRef}
      />
    </motion.button>
  );
});

Button.displayName = 'Button';

export default Button;
