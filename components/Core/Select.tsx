/**
 * Cloned from Shade-DS components/Core/Select.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SHADE-DS SYNC NOTE (exact code + dependencies, 2026-12-22):
 * - Imports adapted to ./sub-components/theme-shim and ../../services/soundService
 *   (exact Shade-DS Theme.tsx tokens + sound service, already in Starfall).
 * - Hover-pill unwanted behaviors fixed, visuals/geometry/spring unchanged:
 *   touch-scroll no longer selects on release (tap slop), mouse selects on
 *   click so drag-off cancels, menu flips above / clamps to the viewport,
 *   selected option scrolls into view on open, pill clears while the list
 *   scrolls (never points at the wrong row), keyboard + listbox aria,
 *   disabled/ariaLabel passthrough, 44px Height.M option rows for thumbs,
 *   trigger label ellipsizes instead of squeezing the chevron.
 * - List hover = exact Button StateLayer grow/shrink (2026-12-23):
 *   circle grows from pointer, shrinks to pointer, constant
 *   Opacity.Hover. No fade, no blur; grow/shrink scale ONLY (2026-12-27). Grow/move ease-out,
 *   shrink ease-in, both exactly 300ms via the shared motion.ts
 *   StateLayer transition (Shade-DS Time["3x"] token) — no hardcoded
 *   duration, no fast pill spring (Shifat 2026-12-24).
 */
import React, { useState, useRef, useCallback, useEffect, useLayoutEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';
import { shadeTime } from './motion';
import { stateLayerGrowTransition, stateLayerMoveTransition, stateLayerShrinkTransition } from './motion';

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
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

interface SelectOverlayProps {
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  isOpen: boolean;
  theme: any;
  options: { value: string; label: string; icon?: string }[];
  value: string;
  onSelect: (value: string) => void;
  instanceId: string;
  variant?: 'default' | 'icon-grid';
  activeIdx: number;
  onActiveChange: (idx: number) => void;
  listLabel?: string;
}

const SelectOverlay: React.FC<SelectOverlayProps> = ({ 
  triggerRef, 
  isOpen, 
  theme, 
  options, 
  value, 
  onSelect,
  instanceId,
  variant = 'default',
  activeIdx,
  onActiveChange,
  listLabel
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
        if (prev.top === newRect.top && prev.left === newRect.left && prev.width === newRect.width && prev.height === newRect.height) return prev;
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
  const touchStartRef = useRef<{ x: number; y: number; scrollTop: number } | null>(null);
  const touchMovedRef = useRef(false);
  const lastTouchSelectRef = useRef(0);
  const TOUCH_SLOP = 8;
  const [pillRect, setPillRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const pillRef = useRef<{ top: number; left: number } | null>(null);
  const listPointerX = useMotionValue(0);
  const listPointerY = useMotionValue(0);
  const circleX = useTransform(listPointerX, (v) => v - (pillRef.current?.left ?? 0));
  const circleY = useTransform(listPointerY, (v) => v - (pillRef.current?.top ?? 0));
  const trackListPointer = (clientX: number, clientY: number) => {
    const box = scrollRef.current; if (!box) return;
    const r = box.getBoundingClientRect();
    listPointerX.set(clientX - r.left + box.scrollLeft);
    listPointerY.set(clientY - r.top + box.scrollTop);
  };

  const handleItemHover = (idx: number, el: HTMLElement, e?: { clientX: number; clientY: number }) => {
    if (e) trackListPointer(e.clientX, e.clientY);
    else { listPointerX.set(el.offsetLeft + el.offsetWidth / 2); listPointerY.set(el.offsetTop + el.offsetHeight / 2); }
    // PointerEnter + MouseEnter both fire: same row again must not
    // retrigger the pill (frame RCA 2026-12-22).
    const next = {
      top: el.offsetTop, left: el.offsetLeft,
      width: el.offsetWidth, height: el.offsetHeight,
    };
    setHoveredIdx((prev) => (prev === idx ? prev : idx));
    pillRef.current = { top: next.top + 2, left: next.left + (isGrid ? 2 : 4) };
    setPillRect((prev) => (prev && prev.top === next.top && prev.left === next.left
      && prev.width === next.width && prev.height === next.height ? prev : next));
    onActiveChange(idx);
  };

  const handleMouseLeave = () => {
    // Hide, never unmount: the same free layer shrinks out and grows
    // back in place instead of snapping a fresh pill.
    setHoveredIdx(-1);
  };

  // Keyboard/selected active row: pill follows it and it scrolls into view.
  useEffect(() => {
    if (!isOpen || activeIdx < 0 || !scrollRef.current) return;
    const selector = isGrid ? '[data-grid-item]' : '[data-list-item]';
    const el = scrollRef.current.querySelectorAll(selector)[activeIdx] as HTMLElement | undefined;
    if (!el) return;
    el.scrollIntoView({ block: 'nearest' });
    if (hoveredIdx === -1) {
      listPointerX.set(el.offsetLeft + el.offsetWidth / 2);
      listPointerY.set(el.offsetTop + el.offsetHeight / 2);
      pillRef.current = { top: el.offsetTop + 2, left: el.offsetLeft + (isGrid ? 2 : 4) };
      setPillRect({ top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, isOpen]);

  const handleListScroll = () => {
    // Wheel/programmatic scroll: pill would point at wrong row, clear
    // it. Touch scrub auto-scroll keeps the pill (finger owns it).
    if (!touchMovedRef.current && hoveredIdx !== -1) setHoveredIdx(-1);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    globalMouseX.set(e.clientX);
    globalMouseY.set(e.clientY);
    trackListPointer(e.clientX, e.clientY);
  };

  // Touch scrub (Shifat 2026-12-22): drag over options, the same pill
  // moves with the finger; scrolling is blocked while scrubbing
  // (touch-action none on the list), edge proximity auto-scrolls the
  // list so long menus stay reachable; release selects the scrubbed
  // option, tap selects as before, lift off-menu selects nothing.
  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const start = touchStartRef.current;
    if (start && (Math.abs(touch.clientX - start.x) > TOUCH_SLOP
      || Math.abs(touch.clientY - start.y) > TOUCH_SLOP)) {
      touchMovedRef.current = true;
    }
    if (touchMovedRef.current && scrollRef.current) {
      const box = scrollRef.current.getBoundingClientRect();
      if (touch.clientY > box.bottom - 36) scrollRef.current.scrollTop += 10;
      else if (touch.clientY < box.top + 36) scrollRef.current.scrollTop -= 10;
      const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
      const item = el?.closest?.('[data-list-item],[data-grid-item]') as HTMLElement | null;
      if (item && scrollRef.current.contains(item)) {
        const items = [...scrollRef.current.querySelectorAll('[data-list-item],[data-grid-item]')];
        const idx = items.indexOf(item);
        if (idx >= 0) { setTouchStartIdx(idx); handleItemHover(idx, item, touch); }
      } else setHoveredIdx(-1);
    }
    globalMouseX.set(touch.clientX);
    globalMouseY.set(touch.clientY);
  };

  const styles = {
    overlay: (() => {
      const gap = parseInt(theme.space['Space.XS']);
      const menuHeight = Math.min(240, options.length * parseInt(theme.height['Height.M']));
      const spaceBelow = rect ? window.innerHeight - rect.bottom - gap : 0;
      const spaceAbove = rect ? rect.top - gap : 0;
      const flipAbove = Boolean(rect) && spaceBelow < menuHeight && spaceAbove > spaceBelow;
      const width = rect ? Math.min(Math.max(rect.width, isGrid ? 240 : 160), window.innerWidth - 16) : 'auto';
      const left = rect && typeof width === 'number'
        ? Math.min(Math.max(rect.left, 8), Math.max(8, window.innerWidth - width - 8))
        : rect ? rect.left : 0;
      return {
      position: 'fixed' as const,
      top: rect ? (flipAbove ? Math.max(8, rect.top - gap - menuHeight) : rect.bottom + gap) : 0,
      left,
      width,
      // Figure-ground: Drop.2 shadow token is 'none', so the overlay
      // needs a surface step (Surface 2) + Content-3 border to separate
      // from the Surface-1 page instead of merging with its text.
      backgroundColor: theme.Color.Base.Surface[2],
      border: 'none',
      boxShadow: `${theme.border.getBorder1px(theme.Color.Base.Content[3]).boxShadow}, ${theme.effects['Effect.Shadow.Drop.2']}`,
      borderRadius: theme.radius['Radius.S'],
      zIndex: 1000,
      overflow: 'hidden',
      padding: 0, // Removed padding for flush highlight
      visibility: rect ? 'visible' as const : 'hidden' as const,
      minWidth: isGrid ? '240px' : '160px',
      };
    })(),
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
      scale: hoveredIdx === -1 ? 0.8 : 1,
    }
  };

  const hoveredLabel = hoveredIdx !== -1 ? (options[hoveredIdx]?.label ?? '') : '';

  return (
    <motion.div
      layout
      ref={dropdownRef}
      data-select-overlay={instanceId}
      style={styles.overlay}
      initial={{ scale: 0.98 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0.98 }}
      transition={{ duration: shadeTime['2x'] / 1000, ease: [0.23, 1, 0.32, 1] }}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => {
        // Tap selects; scrub release selects the option under finger
        // (touchStartIdx tracks it); off-menu lift selects nothing.
        if (touchStartIdx !== null && options[touchStartIdx] && hoveredIdx !== -1) {
          lastTouchSelectRef.current = Date.now();
          onSelect(options[touchStartIdx].value);
        }
        touchMovedRef.current = false;
        touchStartRef.current = null;
        setTouchStartIdx(null);
      }}
      onMouseLeave={handleMouseLeave}
      onPointerLeave={handleMouseLeave}
    >
      <div ref={scrollRef} id={`${instanceId}-listbox`} role="listbox" aria-label={listLabel ?? 'Options'} onScroll={handleListScroll} style={{ maxHeight: '240px', overflowY: 'auto', position: 'relative', touchAction: 'none' }}>
        {isGrid ? (
          <div style={styles.gridContainer}>
            {pillRect && (
                <motion.div
                  key="select-hover-pill-grid"
                  style={{
                    position: 'absolute',
                    pointerEvents: 'none',
                    zIndex: 0,
                    top: 0, left: 0,
                    width: Math.max(0, pillRect.width - 4),
                    height: Math.max(0, pillRect.height - 4),
                    borderRadius: theme.radius['Radius.S'],
                    overflow: 'hidden',
                  }}
                  initial={{ x: pillRect.left + 2, y: pillRect.top + 2 }}
                  animate={{ x: pillRect.left + 2, y: pillRect.top + 2 }}
                  transition={stateLayerMoveTransition}
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: hoveredIdx === -1 ? 0 : 1 }}
                    transition={hoveredIdx === -1 ? stateLayerShrinkTransition : stateLayerGrowTransition}
                    style={{
                      position: 'absolute', left: circleX, top: circleY,
                      width: Math.hypot(Math.max(0, pillRect.width - 4), Math.max(0, pillRect.height - 4)) * 2,
                      height: Math.hypot(Math.max(0, pillRect.width - 4), Math.max(0, pillRect.height - 4)) * 2,
                      x: '-50%', y: '-50%', borderRadius: '50%',
                      pointerEvents: 'none',
                      backgroundColor: theme.Color.Accent.Surface[1],
                      opacity: theme.opacity['Opacity.Hover'],
                    }}
                  />
                </motion.div>
              )}
            {options.map((option, idx) => (
              <motion.div
                layout
                key={option.value}
                data-grid-item
                id={`${instanceId}-option-${idx}`}
                role="option"
                aria-label={option.label}
                aria-selected={option.value === value}
                onPointerDown={(e) => {
                  if (e.pointerType === 'touch') {
                    touchStartRef.current = { x: e.clientX, y: e.clientY, scrollTop: scrollRef.current?.scrollTop ?? 0 };
                    touchMovedRef.current = false;
                    setTouchStartIdx(idx);
                    handleItemHover(idx, e.currentTarget, e);
                  }
                }}
                onClick={() => {
                  // Mouse/pen select on click so drag-off cancels; the tap
                  // already selected on touch end, ignore its ghost click.
                  if (Date.now() - lastTouchSelectRef.current > 350) onSelect(option.value);
                }}
                animate={{ color: option.value === value ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}
                style={styles.gridItem(option.value === value)}
                onPointerEnter={(e) => handleItemHover(idx, e.currentTarget, e)}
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
                      backgroundColor: theme.Color.Accent.Surface[1],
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
          </div>
        ) : (
          <>
            {pillRect && (
                <motion.div
                  key="select-hover-pill-list"
                  style={{
                    position: 'absolute',
                    pointerEvents: 'none',
                    zIndex: 0,
                    top: 0, left: 0,
                    width: Math.max(0, pillRect.width - 8),
                    height: Math.max(0, pillRect.height - 4),
                    borderRadius: theme.radius['Radius.S'],
                    overflow: 'hidden',
                  }}
                  initial={{ x: pillRect.left + 4, y: pillRect.top + 2 }}
                  animate={{ x: pillRect.left + 4, y: pillRect.top + 2 }}
                  transition={stateLayerMoveTransition}
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: hoveredIdx === -1 ? 0 : 1 }}
                    transition={hoveredIdx === -1 ? stateLayerShrinkTransition : stateLayerGrowTransition}
                    style={{
                      position: 'absolute', left: circleX, top: circleY,
                      width: Math.hypot(Math.max(0, pillRect.width - 8), Math.max(0, pillRect.height - 4)) * 2,
                      height: Math.hypot(Math.max(0, pillRect.width - 8), Math.max(0, pillRect.height - 4)) * 2,
                      x: '-50%', y: '-50%', borderRadius: '50%',
                      pointerEvents: 'none',
                      backgroundColor: theme.Color.Accent.Surface[1],
                      opacity: theme.opacity['Opacity.Hover'],
                    }}
                  />
                </motion.div>
              )}
            {options.map((option, idx) => (
              <motion.div
                layout
                key={option.value}
                data-list-item
                id={`${instanceId}-option-${idx}`}
                role="option"
                aria-selected={option.value === value}
                onPointerDown={(e) => {
                  if (e.pointerType === 'touch') {
                    touchStartRef.current = { x: e.clientX, y: e.clientY, scrollTop: scrollRef.current?.scrollTop ?? 0 };
                    touchMovedRef.current = false;
                    setTouchStartIdx(idx);
                    handleItemHover(idx, e.currentTarget, e);
                  }
                }}
                onClick={() => {
                  // Mouse/pen select on click so drag-off cancels; the tap
                  // already selected on touch end, ignore its ghost click.
                  if (Date.now() - lastTouchSelectRef.current > 350) onSelect(option.value);
                }}
                style={styles.option(option.value === value)}
                onPointerEnter={(e) => handleItemHover(idx, e.currentTarget, e)}
                whileTap={{ scale: 0.98 }}
              >
                <span style={{ position: 'relative', zIndex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{option.label}</span>
                {option.value === value && (
                  <motion.span 
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center' }}
                  >
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </motion.span>
                )}
              </motion.div>
            ))}
          </>
        )}
      </div>

      {isGrid && (
        <motion.div style={styles.floatingLabel}>
          <motion.span>{hoveredLabel}</motion.span>
        </motion.div>
      )}
    </motion.div>
  );
};

const Select = <T extends string = string>({ label, value, onChange, options, style, triggerStyle, variant = 'default', size = 'M', disabled = false, ariaLabel, className }: SelectProps<T>) => {
  const { theme } = useTheme();
  const instanceId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const isDisabled = disabled || options.length === 0;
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

  const openMenu = () => {
    if (isDisabled) return;
    setActiveIdx(Math.max(0, options.findIndex(opt => opt.value === value)));
    setIsOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isDisabled) return;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); playSound('tick'); openMenu(); }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIdx(prev => Math.min(options.length - 1, Math.max(0, (prev < 0 ? 0 : prev) + delta)));
    } else if (e.key === 'Home') { e.preventDefault(); setActiveIdx(0); }
    else if (e.key === 'End') { e.preventDefault(); setActiveIdx(options.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (options[activeIdx]) handleSelect(options[activeIdx].value);
    } else if (e.key === 'Escape') { e.preventDefault(); handleClose(); }
    else if (e.key === 'Tab') { handleClose(); }
  };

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
      cursor: isDisabled ? 'default' : 'pointer',
      opacity: isDisabled ? theme.opacity['Opacity.Disabled'] : 1,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      outline: 'none',
      transition: `box-shadow ${theme.time['Time.2x']} ease, transform ${theme.time['Time.2x']} ease`,
      ...triggerStyle,
    }
  };

  return (
    <motion.div layout ref={containerRef} className={className} style={styles.container}>
      {label ? <div style={styles.label}>{label}</div> : null}
      
      <motion.button
        layout
        ref={triggerRef}
        style={styles.trigger}
        disabled={isDisabled}
        aria-label={`${ariaLabel ?? label ?? 'Select'}: ${currentLabel}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${instanceId}-listbox`}
        aria-activedescendant={isOpen && activeIdx >= 0 ? `${instanceId}-option-${activeIdx}` : undefined}
        onKeyDown={handleKeyDown}
        onPointerDown={(e) => {
          if (isDisabled) return;
          e.preventDefault();
          triggerRef.current?.focus();
          playSound('tick');
          if (isOpen) handleClose(); else openMenu();
        }}
        whileHover={{ boxShadow: `0 0 1px 0px ${theme.Color.Base.Content[2]}, inset 0 0 1px 0px ${theme.Color.Base.Content[2]}` }}
        whileTap={{ scale: 0.995 }}
        type="button"
      >
        <AnimatePresence mode="wait">
          <motion.div
            layout="position"
            key={value}
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            style={{ display: 'flex', alignItems: 'center', gap: theme.space['Space.S'], color: currentOption ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2], minWidth: 0 }}
          >
            {currentIcon && <i className={`ph-bold ${currentIcon}`} style={{ fontSize: '18px' }} />}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentLabel}</span>
          </motion.div>
        </AnimatePresence>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          style={{ display: 'flex', alignItems: 'center', flex: 'none' }}
        >
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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
              activeIdx={activeIdx}
              onActiveChange={setActiveIdx}
              listLabel={ariaLabel ?? label}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
  );
};

export default Select;
