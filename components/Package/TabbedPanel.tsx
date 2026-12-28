import React, { useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import SegmentedTab from '../Core/SegmentedTab.tsx';
import { Morph, MorphGroup, morphTransition } from '../Core/Morph.tsx';

interface TabbedPanelProps {
  panels: {
    id: string;
    title: string;
    icon?: React.ReactNode;
    content: React.ReactNode;
  }[];
}

const TabbedPanel: React.FC<TabbedPanelProps> = ({ panels }) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState(panels[0].id);
  const [direction, setDirection] = useState(0);

  const handleTabClick = (id: string) => {
    const currentIndex = panels.findIndex(p => p.id === activeTab);
    const nextIndex = panels.findIndex(p => p.id === id);
    setDirection(nextIndex > currentIndex ? 1 : -1);
    setActiveTab(id);
  };

  const variants: Variants = {
    // Zero fade/blur: directional slide morph only, fully opaque.
    enter: (direction: number) => ({
      x: direction > 0 ? 40 : -40,
    }),
    center: {
      x: 0,
      transition: {
        x: morphTransition as any,
      }
    },
    exit: (direction: number) => ({
      x: direction > 0 ? -40 : 40,
      position: 'absolute',
      width: '100%',
      transition: {
        x: morphTransition as any,
      }
    }),
  };

  return (
    <MorphGroup>
    <Morph layout="size" layoutDependency={activeTab} style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <motion.div layout="position" style={{ padding: theme.space['Space.M'], flexShrink: 0 }}>
        <SegmentedTab 
          tabs={panels}
          activeTab={activeTab}
          onTabClick={handleTabClick}
        />
      </motion.div>
      <motion.div layout="position" layoutDependency={activeTab} transition={morphTransition} style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <AnimatePresence mode="sync" custom={direction} initial={false}>
          <motion.div
            key={activeTab}
            layout="position"
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ 
              width: '100%',
              height: '100%',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              flex: 1
            }}
          >
            {panels.find(p => p.id === activeTab)?.content}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </Morph>
    </MorphGroup>
  );
};

export default TabbedPanel;
