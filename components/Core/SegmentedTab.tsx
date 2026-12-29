/**
 * Cloned from Shade-DS components/Core/SegmentedTab.tsx, MIT, Shifat Masud
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SHADE-DS SYNC NOTE (exact code + dependencies, 2026-12-22):
 * - Imports adapted to ./sub-components/theme-shim and ../../services/soundService
 *   (exact Shade-DS Theme.tsx tokens + sound service, already in Starfall).
 * - Plain CSS borders replaced with Theme.tsx custom getBorder1px technique
 *   (standing rule: no CSS borders, Theme.tsx custom ones only).
 * - Optional `layoutId` prop; default is namespaced per instance with
 *   useId (Shade-DS pattern) so multiple groups never share one pill.
 * - OLD PERFECT TABS RESTORED (Shifat 2026-12-29): "I didn't ask for
 *   new sTabs. Our old tabs was perfect." Radius.M track, active
 *   calc(Radius.M - Space.2XS), no pill/StateLayer/ripple redesign.
 * - 1:1 parity: ONE look everywhere. Header and card-nested render the
 *   exact same component/tokens (track Surface[3], border Surface[3],
 *   active Surface[1]); no `nested` variant. Figure-ground (2026-12-29):
 *   cards are Surface[2], so the track is Surface[3] — card and segmented
 *   surfaces always differ, on the page (Surface[1]) and inside cards.
 * - type="button", aria-pressed, keyboard activation (click detail 0),
 *   Space.5XL (48px) touch height; geometry/motion/sound unchanged.
 * - Keyboard focus-visible getOutline2px Focus ring (same pattern as
 *   Toggle/CheckCard; pointer focus shows none) and reduced-motion
 *   instant glide (2026-12-29 a11y pass).
 */
import React, { useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';
import { buttonSpring } from './motion';

interface SegmentedTabProps {
  tabs: { id: string; title: string; icon?: React.ReactNode }[];
  activeTab: string;
  onTabClick: (id: string) => void;
  layoutId?: string;
  ariaLabel?: string;
}

const SegmentedTab: React.FC<SegmentedTabProps> = ({ tabs, activeTab, onTabClick, layoutId, ariaLabel }) => {
  const { theme } = useTheme();
  const instanceId = useId();
  const resolvedLayoutId = layoutId ?? `segmented-active-${instanceId}`;
  const scrubbingRef = useRef(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  // Columns touch scrub: drag across columns, active pill follows;
  // scroll blocked while scrubbing (touch-action none on container).
  const scrubTo = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const btn = el?.closest?.('[data-segmented-tab]') as HTMLElement | null;
    const id = btn?.getAttribute('data-segmented-tab');
    if (id && id !== activeTab) { playSound('tick'); onTabClick(id); }
  };

  return (
    <motion.div layout role="group" aria-label={ariaLabel}
      onPointerDown={(e) => { if (e.pointerType === 'touch') scrubbingRef.current = true; }}
      onPointerMove={(e) => { if (e.pointerType === 'touch' && scrubbingRef.current) scrubTo(e.clientX, e.clientY); }}
      onPointerUp={() => { scrubbingRef.current = false; }}
      onPointerCancel={() => { scrubbingRef.current = false; }}
      style={{ touchAction: 'none',
      display: 'flex',
      width: '100%',
      padding: theme.space['Space.2XS'],
      backgroundColor: theme.Color.Base.Surface[3],
      borderRadius: theme.radius['Radius.M'],
      ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
      position: 'relative',
      gap: theme.space['Space.2XS'],
      boxSizing: 'border-box',
    }}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <motion.button layout
            key={tab.id}
            type="button"
            aria-pressed={isActive}
            data-segmented-tab={tab.id}
            onPointerDown={(e) => {
              e.preventDefault();
              playSound('tick');
              onTabClick(tab.id);
            }}
            onFocus={(e) => setFocusedId(e.currentTarget.matches(':focus-visible') ? tab.id : null)}
            onBlur={() => setFocusedId(null)}
            onClick={(e) => {
              // Keyboard activation only; pointer already handled above.
              if (e.detail === 0) {
                playSound('tick');
                onTabClick(tab.id);
              }
            }}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space['Space.S'],
              minHeight: theme.space['Space.5XL'],
              minWidth: theme.space['Space.5XL'],
              padding: `${theme.space['Space.S']} ${theme.space['Space.L']}`,
              backgroundColor: 'transparent',
              border: 'none',
              color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2],
              cursor: 'pointer',
              position: 'relative',
              zIndex: 1,
              ...theme.Type.Readable.Label.S,
              transition: reducedMotion ? 'none' : `color ${theme.time['Time.2x']} ease`,
              borderRadius: `calc(${theme.radius['Radius.M']} - ${theme.space['Space.2XS']})`,
              outline: 'none',
              ...(focusedId === tab.id ? theme.border.getOutline2px(theme.Color.Focus.Content['1']) : {}),
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            {isActive && (
              <motion.div
                layoutId={resolvedLayoutId}
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: theme.Color.Base.Surface[1],
                  borderRadius: `calc(${theme.radius['Radius.M']} - ${theme.space['Space.2XS']})`,
                  border: 'none',
                  boxShadow: `${theme.effects['Effect.Shadow.Drop.1']}, ${theme.border.getBorder1px(theme.Color.Base.Surface[3]).boxShadow}`,
                  zIndex: -1,
                }}
                transition={reducedMotion ? { duration: 0 } : buttonSpring}
              />
            )}
            <motion.span layout="position" style={{ display: 'flex', alignItems: 'center', gap: theme.space['Space.S'], color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}>
              {tab.icon}
              {tab.title}
            </motion.span>
          </motion.button>
        );
      })}
    </motion.div>
  );
};

export default SegmentedTab;
