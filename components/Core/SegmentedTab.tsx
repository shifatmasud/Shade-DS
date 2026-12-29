/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../Theme.tsx';
import { playSound } from '../../services/soundService';
import { Morph, MorphGroup, morphTransition } from './Morph.tsx';

interface SegmentedTabProps {
  tabs: { id: string; title: string; icon?: React.ReactNode }[];
  activeTab: string;
  onTabClick: (id: string) => void;
}

const SegmentedTab: React.FC<SegmentedTabProps> = ({ tabs, activeTab, onTabClick }) => {
  const { theme } = useTheme();
  const instanceId = useId();

  return (
    <MorphGroup id={instanceId}>
    <Morph layout="size" layoutDependency={[activeTab, tabs.length]} style={{
      display: 'flex',
      width: '100%',
      padding: theme.space['Space.2XS'],
      backgroundColor: theme.Color.Base.Surface[2],
      borderRadius: theme.radius['Radius.M'],
      ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
      position: 'relative',
      boxSizing: 'border-box',
      gap: theme.space['Space.2XS'],
    }}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <motion.button
            key={tab.id}
            layout
            layoutDependency={[activeTab, tabs.length]}
            animate={{ color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}
            transition={morphTransition}
            onPointerDown={(e) => {
              e.preventDefault();
              playSound('tick');
              onTabClick(tab.id);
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
              borderStyle: 'none',
              color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2],
              cursor: 'pointer',
              position: 'relative',
              zIndex: 1,
              ...theme.Type.Readable.Label.S,
              outline: 'none',
            }}
          >
            {isActive && (
              <motion.div
                layoutId={`segmented-active-${instanceId}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: theme.Color.Base.Surface[1],
                  borderRadius: `calc(${theme.radius['Radius.M']} - ${theme.space['Space.2XS']})`,
                  borderStyle: 'none',
                  boxShadow: `${theme.effects['Effect.Shadow.Drop.1']}, ${theme.border.getBorder1px(theme.Color.Base.Surface[3]).boxShadow}`,
                  zIndex: -1,
                }}
                transition={morphTransition}
              />
            )}
            <motion.span layout="position" style={{ display: 'flex', alignItems: 'center', gap: theme.space['Space.S'], color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}>
              {tab.icon}
              {tab.title}
            </motion.span>
          </motion.button>
        );
      })}
    </Morph>
    </MorphGroup>
  );
};

export default SegmentedTab;
