/**
 * Cloned from Shade-DS components/Core/Accordion.tsx, MIT, Shifat Masud
 *
 * SHADE-DS SYNC (2026-12-29, direct from Shade-DS, no Shade-DS write):
 * - Plus icon: phosphor-react -> @phosphor-icons/react (same icon set).
 * - useTheme: ../../Theme.tsx -> ./sub-components/theme-shim (exact
 *   Theme.tsx tokens via shared/theme.ts, reactive light/dark).
 * - playSound: exact Shade-DS services/soundService.ts at
 *   ../../services/soundService.
 * - Geometry/typography/sound exact Shade-DS: Radius.M, header padding
 *   Space.M/Space.L, uppercase Label.S title, Plus rotates 45deg.
 * - Standing overrides (same as Starfall port): body height only, zero
 *   fade, no y-slide (Shade source fades/slides — superseded by
 *   Shifat's zero-fade + morph laws); header is a native button with
 *   aria-expanded/aria-controls and >=48px touch height; icon Content2
 *   (Content3 is borders only); reduced motion is instant.
 * - Layout morph: container carries native `layout`, body height-morphs
 *   in flow, ancestors/siblings morph nested both ways.
 */
import React, { useId, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Plus } from 'phosphor-react';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';
import { easeOutBack, easeInBack, accordionOpenTransition as sfOpen, accordionCloseTransition as sfClose } from './motion';

interface AccordionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const Accordion: React.FC<AccordionProps> = ({ title, children, defaultOpen = false }) => {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isHovered, setIsHovered] = useState(false);
  const [settled, setSettled] = useState(false);
  const bodyId = useId();
  const reducedMotion = useReducedMotion();
  const accordionOpenTransition = reducedMotion ? { height: { duration: 0 } } : sfOpen;
  const accordionCloseTransition = reducedMotion ? { height: { duration: 0 } } : sfClose;

  const containerStyle: React.CSSProperties = {
    marginBottom: theme.space['Space.S'],
    borderRadius: theme.radius['Radius.M'],
    width: '100%',
    position: 'relative',
  };

  const headerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${theme.space['Space.M']} ${theme.space['Space.L']}`,
    cursor: 'pointer',
    userSelect: 'none',
    backgroundColor: 'transparent',
    position: 'relative',
    borderRadius: theme.radius['Radius.M'],
    // >=48px touch target: Space.5XL is exactly 48 (Shade-DS source).
    minHeight: theme.space['Space.5XL'],
    boxSizing: 'border-box',
  };

  const titleStyle: React.CSSProperties = {
    ...theme.Type.Readable.Label.S,
    color: isHovered || isOpen ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2],
    textTransform: 'uppercase',
    letterSpacing: `calc(${theme.Type.Readable.Label.S.letterSpacing} * 4)`, // exact Shade 0.08em = 4x Label.S tracking, token-derived
    fontWeight: theme.Type.Readable.Title.S.fontWeight, // exact Shade 600 via token
  };

  // Gestalt continuity: body text aligns with the header title (one
  // inset level, Space.L) instead of header inset + body padding +
  // body margin stacking into a card-in-card second level.
  const contentWrapperStyle: React.CSSProperties = {
    padding: `0 ${theme.space['Space.L']} ${theme.space['Space.M']}`,
  };

  return (
    <motion.div layout style={containerStyle}>
      {/* Expandable disclosure: morph = full layout size/position +
          height, zero fade, nested propagation both ways. */}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        style={{ ...headerStyle, width: '100%', border: 'none', font: 'inherit', textAlign: 'left' }}
        onClick={() => {
          playSound('tick');
          setIsOpen(!isOpen);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') {
            playSound('whisper', 0.4);
          }
          setIsHovered(true);
        }}
        onPointerLeave={() => setIsHovered(false)}
      >
        <span style={titleStyle}>{title}</span>
        <motion.div
          layout="position"
          initial={false}
          animate={{ 
            rotate: isOpen ? 45 : 0,
            scale: isHovered ? 1.1 : 1,
            color: isOpen ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2]
          }}
          transition={{ duration: reducedMotion ? 0 : parseInt(isOpen ? theme.time['Time.3x'] : theme.time['Time.2x']) / 1000, ease: isOpen ? easeOutBack : easeInBack }}
        >
          <Plus size={parseInt(theme.space['Space.L'])} weight="bold" aria-hidden="true" />
        </motion.div>
      </button>
      <AnimatePresence initial={false} onExitComplete={() => setSettled(false)}>
        {isOpen && (
          /* Height only: content is fully opaque and static; the clip grows.
             Outer layout wrapper propagates size changes to ancestors. */
          <motion.div layout key="content">
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto', transition: accordionOpenTransition }}
            exit={{ height: 0, transition: accordionCloseTransition }}
            onAnimationComplete={() => setSettled(true)}
            style={{ overflow: settled ? 'visible' : 'hidden' }}
          >
            <motion.div layout="position" id={bodyId} style={contentWrapperStyle}>
              {children}
            </motion.div>
          </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Accordion;
