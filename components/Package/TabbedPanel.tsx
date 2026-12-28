import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import SegmentedTab from '../Core/SegmentedTab.tsx';
import { Morph, MorphGroup, MorphPageSwap, morphTransition } from '../Core/Morph.tsx';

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

  return (
    <MorphGroup>
    <Morph layout="size" layoutDependency={activeTab} style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <motion.div layout="position" style={{ padding: theme.space['Space.M'], flexShrink: 0 }}>
        <SegmentedTab
          tabs={panels}
          activeTab={activeTab}
          onTabClick={setActiveTab}
        />
      </motion.div>
      {/* One panel at a time (MorphPageSwap mode="wait"): the old
          sync slide kept both panels fully opaque passing through
          each other. Zero fade; pill glide above is unchanged. */}
      <motion.div layout="position" layoutDependency={activeTab} transition={morphTransition} style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <MorphPageSwap fill activeKey={activeTab}>
          <div style={{
              width: '100%',
              height: '100%',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              flex: 1,
              minHeight: 0,
            }}
          >
            {panels.find(p => p.id === activeTab)?.content}
          </div>
        </MorphPageSwap>
      </motion.div>
    </Morph>
    </MorphGroup>
  );
};

export default TabbedPanel;
