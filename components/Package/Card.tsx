/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * PACKAGE RESTRUCTURE NOTE:
 * This is a pure, generic, production-ready "base" UI Card. It is 100% portable for other react projects.
 * It intentionally lacks the heavy orchestration of our custom design playground (3D space offsets, nested radius calculators).
 * To undo: replace its entire contents with /components/staged/Card.tsx.
 */
import React from 'react';
import { motion, type MotionValue, useMotionValue, useTransform } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import StateLayer from '../Core/sub-components/StateLayer.tsx';
import RippleLayer from '../Core/sub-components/RippleLayer.tsx';
import { morphTransition } from '../Core/Morph.tsx';

interface CardProps {
  label: string; // Used as title
  variant?: 'primary' | 'secondary' | 'outline' | 'tertiary' | 'destructive';
  customFill?: string | MotionValue<string>;
  customColor?: string | MotionValue<string>;
  customRadius?: string | MotionValue<string>;
  disabled?: boolean;
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
  style?: React.CSSProperties;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>((({
  label,
  variant = 'secondary',
  customFill,
  customColor,
  customRadius,
  disabled = false,
  onClick,
  style,
}, ref) => {
  const { theme } = useTheme();
  const localRef = React.useRef<HTMLDivElement>(null);

  React.useImperativeHandle(ref, () => localRef.current!);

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

  const isPrimary = variant === 'primary';
  const isDestructive = variant === 'destructive';

  const fallbackBg = isPrimary 
    ? theme.Color.Accent.Surface[1] 
    : (isDestructive 
       ? theme.Color.Error.Surface[1] 
       : (variant === 'outline' || variant === 'tertiary' ? 'transparent' : theme.Color.Base.Surface[1]));
  const fallbackColor = isPrimary ? theme.Color.Accent.Content[1] : (isDestructive ? theme.Color.Error.Content[1] : theme.Color.Base.Content[1]);

  const isOutlineOrTertiary = variant === 'outline' || variant === 'tertiary';
  const bgColor = useResolvedMotionValue(isOutlineOrTertiary ? 'transparent' : customFill, fallbackBg);
  const contentColor1 = useResolvedMotionValue(customColor, fallbackColor);
  const contentColor2 = theme.Color.Base.Content[2];

  const baseStyles: React.CSSProperties = {
    position: 'relative',
    // >=48px target (Space.5XL = 48); size auto above the minimum.
    minHeight: theme.space['Space.5XL'],
    boxSizing: 'border-box',
    width: theme.space['Space.Panel.Width'],
    padding: theme.space['Space.XL'],
    cursor: disabled ? 'not-allowed' : 'pointer',
    background: bgColor as any,
    color: contentColor1 as any,
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space['Space.XL'],
    opacity: disabled ? theme.opacity['Opacity.Medium'] : 1,
    boxShadow: variant === 'outline'
      ? `0 0 1px 0px ${theme.Color.Base.Content[3]}, inset 0 0 1px 0px ${theme.Color.Base.Content[3]}, ${theme.effects['Effect.Shadow.Drop.2']}`
      : `0 0 1px 0px ${theme.Color.Base.Surface[3]}, inset 0 0 1px 0px ${theme.Color.Base.Surface[3]}, ${theme.effects['Effect.Shadow.Drop.2']}`,
    userSelect: 'none',
  };

  return (
    <motion.div
      layout="size"
      layoutDependency={[label, variant]}
      ref={localRef}
      style={{
        ...baseStyles,
        borderRadius: customRadius || '40px',
        ...style,
      }}
      whileHover={disabled ? undefined : { y: -8 }}
      transition={{ layout: morphTransition, type: 'spring', damping: 20, stiffness: 200 }}
      onClick={onClick}
    >
      {/* Media Placeholder Area */}
      <motion.div
        layout="position"
        className="card-media"
        style={{
          height: theme.height['Height.Half'],
          backgroundColor: theme.Color.Base.Surface[2],
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
        }}
      >
        <div style={{
          position: 'absolute',
          inset: 0,
          opacity: theme.opacity['Opacity.Subtle'],
          background: `repeating-linear-gradient(45deg, transparent, transparent 10px, ${theme.Color.Base.Content[3]} 10px, ${theme.Color.Base.Content[3]} 11px)`
        }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space['Space.S'], opacity: 0.5 }}>
          <i className="ph-bold ph-image" style={{ fontSize: '2em', color: theme.Color.Base.Content[2] }} />
        </div>
      </motion.div>

      {/* Content Area */}
      <motion.div layout="position" style={{ display: 'flex', flexDirection: 'column', gap: theme.space['Space.XS'] }}>
        <span style={{ 
            ...theme.Type.Readable.Label.S, 
            color: contentColor2, 
            textTransform: 'uppercase', 
            letterSpacing: '0.1em',
            fontWeight: 700 
        }}>
            Generic Component
        </span>
        <h3 className="card-title" style={{ 
            ...theme.Type.Expressive.Headline.S, 
            margin: 0, 
            color: contentColor1 as any,
            fontSize: theme.Type.Expressive.Headline.L.fontSize, 
            lineHeight: 1
        }}>
          {label}
        </h3>
        <p className="card-body" style={{ 
            ...theme.Type.Readable.Body.M, 
            margin: 0, 
            color: contentColor2,
            lineHeight: 1.5,
            textWrap: 'pretty' as any,
        }}>
          This is a direct, zero-orchestration portable Card. Excellent as a starting point for modular layout integrations!
        </p>
      </motion.div>

      {/* Smart Interaction Layers */}
      {!disabled && (
        <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
          <StateLayer 
            color={contentColor1} 
            opacity={theme.opacity['Opacity.Hover']}
            parentRef={localRef}
          />
          <RippleLayer 
            color={contentColor1}
            opacity={theme.opacity['Opacity.Pressed']}
            parentRef={localRef}
          />
        </div>
      )}
    </motion.div>
  );
}));

Card.displayName = 'Card';

export default Card;
