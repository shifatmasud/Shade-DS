import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Morph, MorphPosition, MorphExpand } from './Morph.tsx';
import { Plus } from 'phosphor-react';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';

interface AccordionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const Accordion: React.FC<AccordionProps> = ({ title, children, defaultOpen = false }) => {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isHovered, setIsHovered] = useState(false);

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
    minHeight: theme.space['Space.5XL'],
    boxSizing: 'border-box',
    borderRadius: theme.radius['Radius.M'],
  };

  const titleStyle: React.CSSProperties = {
    ...theme.Type.Readable.Label.S,
    color: isHovered || isOpen ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2],
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    fontWeight: theme.Type.Readable.Title.S.fontWeight,
    // Zero fade: no color/background transition on the card.
  };

  const contentWrapperStyle: React.CSSProperties = {
    padding: theme.space['Space.M'],
    margin: `0 ${theme.space['Space.L']} ${theme.space['Space.S']} ${theme.space['Space.L']}`,
  };

  return (
    <Morph layout="size" layoutDependency={isOpen} data-hover-row data-hover-card style={containerStyle}>
      {/* Expandable card: the ONE shared HoverPillRows StateLayer
          covers this whole card (header + expanded body), clipped
          to the card radius, never just the button/header row, so
          data-hover-row lives on this container, not the header.
          Morph = size + nested layout position, zero fade, header
          min-height Space.5XL = 48px. Same component as Starfall. */}
      <MorphPosition
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        style={headerStyle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playSound('tick');
            setIsOpen(!isOpen);
          }
        }}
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
        <motion.span layout="position" animate={{ color: titleStyle.color }} transition={{ duration: parseInt(theme.time['Time.2x']) / 1000 }} style={titleStyle}>{title}</motion.span>
        <motion.div
          layout="position"
          initial={false}
          animate={{ 
            rotate: isOpen ? 45 : 0,
            scale: isHovered ? 1.1 : 1,
            color: isOpen ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2]
          }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        >
          <Plus size={parseInt(theme.space['Space.L'])} weight="bold" />
        </motion.div>
      </MorphPosition>
      {/* Height only, fully opaque: ancestors/siblings morph in
          flow both ways (MorphExpand, shared Core pattern). */}
      <MorphExpand open={isOpen} style={contentWrapperStyle}>
        {children}
      </MorphExpand>
    </Morph>
  );
};

export default Accordion;
