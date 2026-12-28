/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useRef, useCallback, useEffect, useLayoutEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';
import { MorphGroup, morphTransition, morphExpandTransition } from './Morph.tsx';

/**
 * SHADE DSL ARCHITECTURE
 * ----------------------
 * DATA: 
 *   - props: { label, value, onChange, options }
 *   - state: isOpen (boolean), rect (DOMRect | null)
 * 
 * LOGIC:
 *   - action.toggle: Toggles open state
 *   - action.select: Selects option and closes
 *   - action.updatePosition: Calculates trigger rect for portal placement
 *   - effect.clickOutside: Closes on blur
 *   - effect.syncPosition: Updates rect on scroll/resize when open
 *   - animation.highlight: useMotionValue driven follower fill
 * 
 * RENDER:
 *   - view.container: Relative wrapper
 *   - element.label: Minimal uppercase tag
 *   - element.trigger: Clean input-like button
 *   - view.overlay (Portal): Fixed-position floating menu
 *   - element.item: Interactive option row
 *   - element.indicator: Tiny dot for selected state in grid
 */

interface SelectProps<T extends string = string> {
  label?: string;
  value: T;
  onChange: (e: { target: { value: T } }) => void;
  options: { value: T; label: string; icon?: string }[];
  style?: React.CSSProperties;
  triggerStyle?: React.CSSProperties;
  variant?: 'default' | 'icon-grid';
  size?: 'S' | 'M';
}

interface SelectOverlayProps {
  triggerRef: React.RefObject<HTMLButtonElement>;
  isOpen: boolean;
  theme: any;
  options: { value: string; label: string; icon?: string }[];
  value: string;
  onSelect: (value: string) => void;
  instanceId: string;
  variant?: 'default' | 'icon-grid';
}

const SelectOverlay: React.FC<SelectOverlayProps> = ({ 
  triggerRef, 
  isOpen, 
  theme, 
  options, 
  value, 
  onSelect,
  instanceId,
  variant = 'default'
}) => {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isGrid = variant === 'icon-grid';
  
  const globalMouseX = useMotionValue(0);
  const globalMouseY = useMotionValue(0);

  const updateRect = useCallback(() => {
    if (triggerRef.current) {
      const newRect = triggerRef.current.getBoundingClientRect();
      setRect(prev => {
        if (!prev) return newRect;
        if (prev.top === newRect.top && prev.left === newRect.left && prev.width === newRect.width && prev.bottom === newRect.bottom) return prev;
        return newRect;
      });
    }
  }, [triggerRef]);

  useLayoutEffect(() => {
    updateRect();
    window.addEventListener('scroll', updateRect, true);
    window.addEventListener('resize', updateRect);
    return () => {
      window.removeEventListener('scroll', updateRect, true);
      window.removeEventListener('resize', updateRect);
    };
  }, [updateRect]);

  const [hoveredIdx, setHoveredIdx] = useState(-1);
  const [touchStartIdx, setTouchStartIdx] = useState<number | null>(null);
  const [pillRect, setPillRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const handleItemHover = (idx: number, el: HTMLElement) => {
    setHoveredIdx(idx);
    setPillRect({
      top: el.offsetTop,
      left: el.offsetLeft,
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
  };

  const handleMouseLeave = () => {
    setHoveredIdx(-1);
    setPillRect(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    globalMouseX.set(e.clientX);
    globalMouseY.set(e.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (scrollRef.current) {
      const touch = e.touches[0];
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      const itemEl = target?.closest('[data-list-item], [data-grid-item]') as HTMLElement | null;
      if (itemEl && scrollRef.current.contains(itemEl)) {
        const selector = isGrid ? '[data-grid-item]' : '[data-list-item]';
        const items = Array.from(scrollRef.current.querySelectorAll(selector));
        const idx = items.indexOf(itemEl);
        if (idx !== -1 && idx !== hoveredIdx) {
          handleItemHover(idx, itemEl);
        }
      }
      globalMouseX.set(touch.clientX);
      globalMouseY.set(touch.clientY);
    }
  };

  const styles = {
    overlay: {
      position: 'fixed' as const,
      top: rect ? rect.bottom + parseInt(theme.space['Space.XS']) : 0,
      left: rect ? rect.left : 0,
      width: rect ? rect.width : 'auto',
      backgroundColor: theme.Color.Base.Surface[1],
      borderStyle: 'none',
      boxShadow: `0 0 1px 0px ${theme.Color.Base.Surface[3]}, inset 0 0 1px 0px ${theme.Color.Base.Surface[3]}, ${theme.effects['Effect.Shadow.Drop.2']}`,
      borderRadius: theme.radius['Radius.S'],
      zIndex: 1000,
      overflow: 'hidden',
      padding: 0, // Removed padding for flush highlight
      visibility: rect ? 'visible' as const : 'hidden' as const,
      minWidth: isGrid ? '240px' : '160px',
    },
    option: (isSelected: boolean) => ({
      position: 'relative' as const,
      zIndex: 1,
      minHeight: theme.space['Space.5XL'],
      height: 'auto',
      padding: `${theme.space['Space.S']} ${theme.space['Space.M']}`,
      cursor: 'pointer',
      borderRadius: 0, // Flush with container
      color: isSelected ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2],
      backgroundColor: 'transparent',
      ...theme.Type.Readable.Body.S,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }),
    gridContainer: {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: '1px', // Minimal gap for flush look
      padding: 0,
      position: 'relative' as const,
    },
    gridItem: (isSelected: boolean) => ({
      position: 'relative' as const,
      width: '100%',
      aspectRatio: '1/1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 0, // Flush with grid
      cursor: 'pointer',
      color: isSelected ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2],
      fontSize: '20px',
      zIndex: 1,
    }),
    floatingLabel: {
      position: 'fixed' as const,
      pointerEvents: 'none' as const,
      zIndex: 1001,
      backgroundColor: theme.Color.Accent.Surface[1],
      color: theme.Color.Accent.Content[1],
      padding: `${theme.space['Space.2XS']} ${theme.space['Space.S']}`,
      borderRadius: theme.radius['Radius.S'],
      ...theme.Type.Expressive.Data,
      fontSize: '10px',
      textTransform: 'uppercase' as const,
      boxShadow: theme.effects['Effect.Shadow.Drop.2'],
      whiteSpace: 'nowrap' as const,
      x: globalMouseX,
      y: useTransform(globalMouseY, (v) => v - 30),
    }
  };

  const hoveredLabel = hoveredIdx !== -1 ? options[hoveredIdx].label : '';

  return (
    <motion.div
      ref={dropdownRef}
      data-select-overlay={instanceId}
      style={styles.overlay}
      initial={{ height: 0, scale: 0.98 }}
      animate={{ height: 'auto', scale: 1, width: rect ? rect.width : undefined }}
      exit={{ height: 0, scale: 0.98 }}
      transition={{ height: morphExpandTransition, width: morphTransition, scale: morphTransition }}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => {
        const targetIdx = hoveredIdx !== -1 ? hoveredIdx : touchStartIdx;
        if (targetIdx !== null && targetIdx !== -1 && options[targetIdx]) {
          onSelect(options[targetIdx].value);
        }
        setTouchStartIdx(null);
      }}
      onMouseLeave={handleMouseLeave}
      onPointerLeave={handleMouseLeave}
    >
      <div ref={scrollRef} style={{ maxHeight: '240px', overflowY: 'auto', position: 'relative' }}>
        {isGrid ? (
          <motion.div layout="size" layoutDependency={options.length} transition={morphTransition} style={styles.gridContainer}>
            <AnimatePresence>
              {pillRect && (
                <motion.div
                  key="select-hover-pill-grid"
                  layout
                  style={{ position: 'absolute', pointerEvents: 'none', zIndex: 0, top: pillRect.top + 2, left: pillRect.left + 2, width: Math.max(0, pillRect.width - 4), height: Math.max(0, pillRect.height - 4), borderRadius: theme.radius['Radius.Full'], overflow: 'hidden' }}
                  exit={{ scale: 0 }}
                  transition={{ layout: { duration: parseInt(theme.time['Time.3x']) / 1000, ease: [0.22, 1, 0.36, 1] } }}
                  >
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: parseInt(theme.time['Time.3x']) / 1000, ease: [0.22, 1, 0.36, 1] }} style={{ position: 'absolute', inset: 0, borderRadius: '50%', pointerEvents: 'none', backgroundColor: theme.Color.Base.Content[1], opacity: theme.opacity['Opacity.Hover'] }} />
                  </motion.div>
              )}
            </AnimatePresence>
            {options.map((option, idx) => (
              <motion.div
                key={option.value}
                layout
                layoutDependency={options.length}
                transition={morphTransition}
                data-grid-item
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
                    e.preventDefault();
                    onSelect(option.value);
                  } else {
                    setTouchStartIdx(idx);
                    setHoveredIdx(idx);
                  }
                }}
                animate={{ color: option.value === value ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}
                style={styles.gridItem(option.value === value)}
                onPointerEnter={(e) => handleItemHover(idx, e.currentTarget)}
                onMouseEnter={(e) => handleItemHover(idx, e.currentTarget)}
                whileTap={{ scale: 0.95 }}
              >
                {option.value === value && (
                  <motion.div
                    layoutId={`select-active-dot-${instanceId}`}
                    style={{
                      position: 'absolute',
                      bottom: '4px',
                      left: 'calc(50% - 2px)',
                      width: '4px',
                      height: '4px',
                      borderRadius: '50%',
                      backgroundColor: theme.Color.Base.Content[1],
                      zIndex: 2,
                      pointerEvents: 'none',
                    }}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {option.icon ? (
                    <i className={`ph-bold ${option.icon}`} />
                  ) : (
                    <span style={{ fontSize: '14px' }}>{option.label.slice(0, 2)}</span>
                  )}
                </span>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <>
            <AnimatePresence>
              {pillRect && (
                <motion.div
                  key="select-hover-pill-list"
                  layout
                  style={{ position: 'absolute', pointerEvents: 'none', zIndex: 0, top: pillRect.top + 2, left: pillRect.left + 4, width: Math.max(0, pillRect.width - 8), height: Math.max(0, pillRect.height - 4), borderRadius: theme.radius['Radius.Full'], overflow: 'hidden' }}
                  exit={{ scale: 0 }}
                  transition={{ layout: { duration: parseInt(theme.time['Time.3x']) / 1000, ease: [0.22, 1, 0.36, 1] } }}
                  >
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: parseInt(theme.time['Time.3x']) / 1000, ease: [0.22, 1, 0.36, 1] }} style={{ position: 'absolute', inset: 0, borderRadius: '50%', pointerEvents: 'none', backgroundColor: theme.Color.Base.Content[1], opacity: theme.opacity['Opacity.Hover'] }} />
                  </motion.div>
              )}
            </AnimatePresence>
            {options.map((option, idx) => (
              <motion.div
                key={option.value}
                layout
                layoutDependency={options.length}
                transition={morphTransition}
                data-list-item
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
                    e.preventDefault();
                    onSelect(option.value);
                  } else {
                    setTouchStartIdx(idx);
                    setHoveredIdx(idx);
                  }
                }}
                style={styles.option(option.value === value)}
                onPointerEnter={(e) => handleItemHover(idx, e.currentTarget)}
                onMouseEnter={(e) => handleItemHover(idx, e.currentTarget)}
                whileTap={{ scale: 0.98 }}
              >
                <motion.span layout="position" style={{ position: 'relative', zIndex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{option.label}</motion.span>
                <AnimatePresence mode="popLayout" initial={false}>
                {option.value === value && (
                  <motion.span
                    key="check"
                    layout="position"
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.8 }}
                    style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center' }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </motion.span>
                )}
                </AnimatePresence>
              </motion.div>
            ))}
          </>
        )}
      </div>

      {isGrid && (
        <motion.div layout="size" layoutDependency={hoveredLabel} animate={{ scale: hoveredIdx === -1 ? 0.8 : 1 }} transition={morphTransition} style={styles.floatingLabel}>
          <motion.span layout="position">{hoveredLabel}</motion.span>
        </motion.div>
      )}
    </motion.div>
  );
};

const Select = <T extends string = string>({ label, value, onChange, options, style, triggerStyle, variant = 'default', size = 'M' }: SelectProps<T>) => {
  const { theme } = useTheme();
  const instanceId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const currentOption = options.find(opt => opt.value === value);
  const currentLabel = currentOption?.label || value;
  const currentIcon = currentOption?.icon;

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      const isOutsideContainer = containerRef.current && !containerRef.current.contains(target);
      
      // Also check if we're clicking inside the portal (dropdown menu)
      // Since it's in a portal, it won't be inside containerRef.
      // We search for the select overlay by the instance ID or a data attribute.
      const isInsideOverlay = document.querySelector(`[data-select-overlay="${instanceId}"]`)?.contains(target);

      if (isOutsideContainer && !isInsideOverlay) {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen, handleClose, instanceId]);

  const handleSelect = (newValue: string) => {
    playSound('chime');
    onChange({ target: { value: newValue } as any });
    setIsOpen(false);
  };

  const isCompact = size === 'S';

  const styles = {
    container: {
      position: 'relative' as const,
      width: '100%',
      ...style,
    },
    label: {
      ...theme.Type.Readable.Label.S,
      textTransform: 'uppercase' as const,
      letterSpacing: '0.05em',
      marginBottom: theme.space['Space.XS'],
      color: theme.Color.Base.Content[2],
    },
    trigger: {
      width: '100%',
      minHeight: theme.space['Space.5XL'],
      minWidth: theme.space['Space.5XL'],
      height: 'auto',
      padding: isCompact ? `${theme.space['Space.S']} ${theme.space['Space.S']}` : `${theme.space['Space.M']} ${theme.space['Space.M']}`,
      borderRadius: theme.radius['Radius.S'],
      ...theme.border.getBorder1px(isOpen ? theme.Color.Base.Content[1] : theme.Color.Base.Surface[3]),
      backgroundColor: theme.Color.Base.Surface[1],
      color: theme.Color.Base.Content[1],
      ...(isCompact ? theme.Type.Readable.Body.S : theme.Type.Readable.Body.M),
      cursor: 'pointer',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      outline: 'none',
      transition: `box-shadow ${theme.time['Time.2x']} ease`, // no transform: layout morph owns it
      fontWeight: theme.Type.Readable.Label.L.fontWeight,
      ...triggerStyle,
    }
  };

  return (
    <MorphGroup id={instanceId}>
    <motion.div layout="size" layoutDependency={[value, label, isOpen]} transition={morphTransition} ref={containerRef} style={styles.container}>
      {label ? <div style={styles.label}>{label}</div> : null}
      
      <motion.button
        layout="size"
        layoutDependency={[value, isOpen]}
        transition={morphTransition}
        ref={triggerRef}
        style={styles.trigger}
        onPointerDown={(e) => {
          e.preventDefault();
          playSound('tick');
          setIsOpen(!isOpen);
        }}
        whileHover={{ boxShadow: `0 0 1px 0px ${theme.Color.Base.Content[2]}, inset 0 0 1px 0px ${theme.Color.Base.Content[2]}` }}
        whileTap={{ scale: 0.995 }}
        type="button"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={value}
            layout="position"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            style={{ display: 'flex', alignItems: 'center', gap: theme.space['Space.S'], color: currentOption ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2], minWidth: 0 }}
          >
            {currentIcon && <i className={`ph-bold ${currentIcon}`} style={{ fontSize: '18px' }} />}
            <span>{currentLabel}</span>
          </motion.div>
        </AnimatePresence>
        <motion.span
          layout="position"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          style={{ display: 'flex', alignItems: 'center' }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </motion.span>
      </motion.button>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <SelectOverlay
              triggerRef={triggerRef}
              isOpen={isOpen}
              theme={theme}
              options={options}
              value={value}
              onSelect={handleSelect}
              instanceId={instanceId}
              variant={variant}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
    </MorphGroup>
  );
};

export default Select;
