
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { type MotionValue, motion, useVelocity, useTransform, AnimatePresence, useSpring } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import AnimatedCounter from './sub-components/AnimatedCounter.tsx';
import { playSound } from '../../services/soundService';
import { Morph, MorphPosition, morphTransition } from './Morph.tsx';

/**
 * 🛠️ ValueDisplay Sub-component
 * Extracted outside the rendering scope of RangeSlider to completely eliminate
 * DOM Thrashing / constant mount/unmount and recreation during fast slide drags.
 * 
 * TO UNDO: Inline this component back into the RangeSlider return statement below.
 */
interface ValueDisplayProps {
  isEditing: boolean;
  min: number;
  max: number;
  step: number;
  decimals: number;
  inputValue: string | number;
  displayValue: MotionValue<number>;
  inputStyle: React.CSSProperties;
  animatedCounterWrapperStyle: React.CSSProperties;
  numberInputContainerStyle: React.CSSProperties;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onStartEdit: () => void;
}

const ValueDisplay: React.FC<ValueDisplayProps> = React.memo(({
  isEditing,
  min,
  max,
  step,
  decimals,
  inputValue,
  displayValue,
  inputStyle,
  animatedCounterWrapperStyle,
  numberInputContainerStyle,
  onChange,
  onBlur,
  onKeyDown,
  onStartEdit,
}) => {
  return (
    <motion.div layout="size" layoutDependency={isEditing} transition={morphTransition} style={numberInputContainerStyle}>
      <AnimatePresence mode="popLayout" initial={false}>
      {isEditing ? (
        <motion.input
          key="edit"
          layout="position"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.9 }}
          transition={morphTransition}
          type="number"
          min={min}
          max={max}
          step={step}
          value={inputValue}
          onChange={onChange}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          autoFocus
          style={inputStyle}
        />
      ) : (
        <motion.div
          key="value"
          layout="position"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.9 }}
          transition={morphTransition}
          style={animatedCounterWrapperStyle}
          onClick={onStartEdit}
        >
          {/* Animated counter stays completely preserved here & receives displayValue directly */}
          <AnimatedCounter value={displayValue} useFormatting={false} decimals={decimals} />
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
});

ValueDisplay.displayName = 'ValueDisplay';

interface RangeSliderProps {
  label: string;
  motionValue: MotionValue<number>;
  onCommit: (value: number) => void;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  trackBackground?: string;
}

const RangeSlider: React.FC<RangeSliderProps> = ({ 
  label, 
  motionValue, 
  onCommit, 
  onChange,
  min = 0, 
  max = 100,
  step = 1,
  trackBackground 
}) => {
  const { theme } = useTheme();
  const trackRef = useRef<HTMLDivElement>(null);

  // Derived precision for float handling
  const decimals = useMemo(() => {
    const stepStr = step.toString();
    if (stepStr.includes('.')) {
        return stepStr.split('.')[1].length;
    }
    return 0;
  }, [step]);

  // Cache bounding client rect during active pointer drag to eliminate 120Hz/240Hz layout reflows
  const trackRectRef = useRef<DOMRect | null>(null);
  const lastSoundTimeRef = useRef<number>(0);
  const isDraggingRef = useRef(false);

  // Direct 1:1 normalized percentage (Zero Latency - tracks cursor at hardware refresh rate like native <input type="range">)
  const normalizedValue = useTransform(motionValue, [min, max], [0, 100]);
  
  // Use a fallback for the initial value to avoid NaN in calculations
  const [internalValue, setInternalValue] = useState(() => {
    const val = motionValue.get();
    return typeof val === 'number' ? val : min;
  });
  
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState<string | number>('');

  // Velocity based rotation for tooltip - decoupled from thumb position so thumb is 100% direct
  const velocity = useVelocity(normalizedValue);
  
  // mapping normalized velocity (percentage per second) to rotation
  const rawRotate = useTransform(velocity, [-250, 250], [45, -45]);
  const rawSkew = useTransform(velocity, [-250, 250], [-12, 12]);

  // Snappy responsive inertia spring for tooltip tilt
  const lagRotate = useSpring(rawRotate, {
    stiffness: 80,
    damping: 18,
    mass: 1.2
  });

  const lagSkew = useSpring(rawSkew, {
    stiffness: 80,
    damping: 18,
    mass: 1.2
  });

  // Sync internal state with external motion value updates (e.g. undo/redo)
  useEffect(() => {
    const unsubscribe = motionValue.on("change", (v) => {
      if (!isDraggingRef.current) {
        setInternalValue(v);
      }
    });
    return unsubscribe;
  }, [motionValue]);

  const updateValueFromPointer = (clientX: number) => {
    let rect = trackRectRef.current;
    if (!rect && trackRef.current) {
      rect = trackRef.current.getBoundingClientRect();
      trackRectRef.current = rect;
    }
    if (!rect || rect.width <= 0) return;

    const percent = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    
    // Robust stepped calculation with floating point correction
    const rawValue = min + percent * (max - min);
    const stepped = Math.round(rawValue / step) * step;
    const clamped = Math.min(Math.max(stepped, min), max);
    const newValue = parseFloat(clamped.toFixed(decimals));
    
    // 0ms direct update to motion value; zero React virtual DOM re-renders during drag
    if (newValue !== motionValue.get()) {
      motionValue.set(newValue);

      // Throttle audio ticks to optimal human perceptual threshold (~40ms) to prevent audio thread starvation
      const now = performance.now();
      if (now - lastSoundTimeRef.current >= 40) {
        lastSoundTimeRef.current = now;
        playSound('tick', 0.15);
      }

      if (onChange) onChange(newValue);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return; // Primary pointer button only
    isDraggingRef.current = true;
    setIsDragging(true);
    
    if (trackRef.current) {
      // Cache bounding box once for the entire drag session (prevents layout thrashing)
      trackRectRef.current = trackRef.current.getBoundingClientRect();
      try {
        trackRef.current.setPointerCapture(e.pointerId);
      } catch (_) {
        // Fallback for environments where pointer capture might fail
      }
    }
    
    playSound('press');
    updateValueFromPointer(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      updateValueFromPointer(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      setIsDragging(false);
      trackRectRef.current = null;

      if (trackRef.current) {
        try {
          trackRef.current.releasePointerCapture(e.pointerId);
        } catch (_) {}
      }
      playSound('release');
      
      // Flush back to React state ONLY when pointer dragging is finalized
      const committedValue = motionValue.get();
      setInternalValue(committedValue);
      onCommit(committedValue);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      setIsDragging(false);
      trackRectRef.current = null;

      if (trackRef.current) {
        try {
          trackRef.current.releasePointerCapture(e.pointerId);
        } catch (_) {}
      }
      const committedValue = motionValue.get();
      setInternalValue(committedValue);
      onCommit(committedValue);
    }
  };

  const handleCommit = () => {
    setIsEditing(false);
    const v = parseFloat(String(inputValue));
    const clamped = isNaN(v) ? min : parseFloat(Math.min(Math.max(v, min), max).toFixed(decimals));
    setInternalValue(clamped);
    motionValue.set(clamped);
    onCommit(clamped);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    const v = parseFloat(e.target.value);
    
    if (!isNaN(v)) {
        const clamped = parseFloat(Math.min(Math.max(v, min), max).toFixed(decimals));
        motionValue.set(clamped);
        if (onChange) onChange(clamped);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === 'Escape') {
      handleCommit();
      (e.target as HTMLInputElement).blur();
    }
  };

  // Convert the current motion value to percentage translation style for zero re-render DOM sync
  const percentageStyle = useTransform(normalizedValue, (v) => `${v}%`);

  const numberInputContainerStyle: React.CSSProperties = {
    width: theme.space['Space.7XL'],
    height: theme.space['Space.5XL'], // >=48 touch target
    position: 'relative',
    ...theme.Type.Readable.Body.M,
    textAlign: 'center',
    color: theme.Color.Base.Content[1],
  };
  
  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    padding: `0 ${theme.space['Space.XS']}`,
    borderRadius: theme.radius['Radius.S'],
    ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
    backgroundColor: theme.Color.Base.Surface[2],
    color: 'inherit',
    fontFamily: 'inherit',
    fontSize: 'inherit',
    textAlign: 'inherit',
    outline: 'none',
  };

  const animatedCounterWrapperStyle: React.CSSProperties = {
    ...inputStyle,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontVariantNumeric: 'tabular-nums',
  };

  const tooltipStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: 'calc(100% + 5px)', // Arrow is 5px tall, so this makes tip touch handle exactly
    left: '50%',
    backgroundColor: theme.Color.Accent.Surface[1],
    color: theme.Color.Accent.Content[1],
    padding: `${theme.space['Space.XS']} ${theme.space['Space.S']}`,
    borderRadius: theme.radius['Radius.S'],
    ...theme.Type.Expressive.Data,
    fontWeight: theme.Type.Readable.Title.S.fontWeight,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    boxShadow: theme.effects['Effect.Shadow.Drop.2'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: theme.space['Space.2XL'],
    height: theme.space['Space.XL'],
    zIndex: 100,
  };

  const arrowStyle: React.CSSProperties = {
    position: 'absolute',
    top: '100%',
    left: '50%',
    transform: 'translateX(-50%)',
    width: 0,
    height: 0,
    borderLeft: '5px solid transparent',
    borderRight: '5px solid transparent',
    borderTop: `5px solid ${theme.Color.Accent.Surface[1]}`,
  };

  // Tactile bouncy spring config
  const tactileSpring = {
    type: 'spring' as const,
    damping: 12,
    stiffness: 60,
    mass: 1,
  };

  return (
    <Morph layout="size" layoutDependency={[label, isEditing]}>
      <motion.label layout="position" style={{ ...theme.Type.Readable.Label.S, display: 'block', marginBottom: theme.space['Space.S'], color: theme.Color.Base.Content[2] }}>
        {label}
      </motion.label>

      <MorphPosition style={{ display: 'flex', alignItems: 'center', gap: theme.space['Space.S'] }}>
        
        {/* Custom Track */}
        <motion.div
            layout="position"
            transition={morphTransition}
            ref={trackRef}
            style={{
                flex: 1,
                height: theme.space['Space.5XL'], // >=48 hit area, visual track centred
                display: 'flex', 
                alignItems: 'center', 
                cursor: 'pointer',
                touchAction: 'none' // Prevent scrolling while dragging
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div style={{ 
                position: 'relative', 
                width: '100%', 
                height: '6px', 
                // Use the shorthand 'background' solely to avoid conflicts with 'backgroundColor'
                background: trackBackground || theme.Color.Base.Surface[3],
                borderRadius: '3px',
                overflow: 'visible' 
            }}>
                {/* Fill Bar (Only show if no custom background gradient) */}
                {!trackBackground && (
                  <motion.div style={{ 
                      position: 'absolute', 
                      top: 0, 
                      left: 0, 
                      height: '100%', 
                      width: percentageStyle, // Binds width directly to motion value transform
                      backgroundColor: theme.Color.Accent.Surface[1], 
                      borderRadius: '3px' 
                  }} />
                )}
                
                {/* Thumb Container for Positioning */}
                <motion.div style={{
                    position: 'absolute',
                    top: '50%',
                    left: percentageStyle, // Binds coordinates directly to motion value transform
                    transform: 'translate(-50%, -50%)',
                    width: theme.space['Space.L'], // Approximated from 18px
                    height: theme.space['Space.L'],
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 10,
                }}>
                    <AnimatePresence>
                        {(isDragging || isHovered) && (
                            <motion.div
                                initial={{ scale: 0.8, rotate: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0.8 }}
                                transition={tactileSpring}
                                style={{
                                    ...tooltipStyle,
                                    x: "-50%",
                                    rotate: lagRotate,
                                    skewX: lagSkew,
                                    transformOrigin: '50% 29px', // 24px height + 5px arrow
                                }}
                            >
                                <AnimatedCounter value={motionValue} useFormatting={false} decimals={decimals} />
                                <div style={arrowStyle} />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Thumb Visual */}
                    <motion.div 
                        animate={{ 
                            scale: isDragging ? 1.25 : 1,
                            backgroundColor: isDragging ? theme.Color.Base.Surface[1] : theme.Color.Base.Surface[1]
                        }}
                        transition={tactileSpring}
                        style={{
                            width: theme.space['Space.L'], // Approximated from 18px
                            height: theme.space['Space.L'],
                            backgroundColor: theme.Color.Base.Surface[1],
                            ...theme.border.getOutline2px(theme.Color.Accent.Surface[1]),
                            borderRadius: '50%',
                            boxShadow: theme.effects['Effect.Shadow.Drop.1'],
                            position: 'relative'
                        }} 
                    />
                </motion.div>
            </div>
        </motion.div>

        {/* Number Input */}
        <ValueDisplay
          isEditing={isEditing}
          min={min}
          max={max}
          step={step}
          decimals={decimals}
          inputValue={inputValue}
          displayValue={motionValue}
          inputStyle={inputStyle}
          animatedCounterWrapperStyle={animatedCounterWrapperStyle}
          numberInputContainerStyle={numberInputContainerStyle}
          onChange={handleInputChange}
          onBlur={handleCommit}
          onKeyDown={handleInputKeyDown}
          onStartEdit={() => {
            setInputValue(motionValue.get());
            setIsEditing(true);
          }}
        />
      </MorphPosition>
    </Morph>
  );
};

export default RangeSlider;
