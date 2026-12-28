import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../Theme';
import { playSound } from '../../services/soundService';
import { Morph, MorphGroup, morphTransition } from './Morph.tsx';

interface SegmentedControlItem {
  id: string;
  icon: React.ReactNode;
  label: string;
}

interface SegmentedControlProps {
  items: SegmentedControlItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

const SegmentedControl: React.FC<SegmentedControlProps> = ({ items, activeId, onSelect }) => {
  const { theme } = useTheme();
  const instanceId = useId();

  const containerStyle: React.CSSProperties = {
    display: 'flex',
    width: '100%',
    alignItems: 'center',
    padding: theme.space['Space.XS'],
    backgroundColor: theme.Color.Base.Surface[2],
    borderRadius: theme.radius['Radius.Full'],
    boxShadow: theme.effects['Effect.Shadow.Inset.1'],
  };

  const itemStyle: React.CSSProperties = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: `${theme.space['Space.S']} ${theme.space['Space.M']}`,
    minHeight: theme.space['Space.5XL'],
    minWidth: theme.space['Space.5XL'],
    boxSizing: 'border-box',
    cursor: 'pointer',
    userSelect: 'none',
    zIndex: 2,
  };

  const activeIndicatorStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.Color.Base.Surface[1],
    borderRadius: theme.radius['Radius.Full'],
    boxShadow: theme.effects['Effect.Shadow.Drop.1'],
    zIndex: 1,
  };

  return (
    <MorphGroup id={instanceId}>
    <Morph layout="size" layoutDependency={[activeId, items.length]} style={containerStyle}>
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <motion.div
            key={item.id}
            layout
            layoutDependency={[activeId, items.length]}
            transition={morphTransition}
            style={itemStyle}
            onPointerDown={(e) => {
              e.preventDefault();
              playSound('tick');
              onSelect(item.id);
            }}
            animate={{ color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}
          >
            <motion.div layout="position" style={{ display: 'flex', alignItems: 'center', color: isActive ? theme.Color.Base.Content[1] : theme.Color.Base.Content[2] }}>
              {item.icon}
            </motion.div>
            <motion.div
              style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}
              initial={{ width: 0, marginLeft: 0 }}
              animate={{
                width: isActive ? 'auto' : 0,
                marginLeft: isActive ? theme.space['Space.S'] : 0,
              }}
              transition={{ type: 'spring', damping: 20, stiffness: 200 }}
            >
              <span style={{ ...theme.Type.Readable.Label.M }}>{item.label}</span>
            </motion.div>
            
            {isActive && (
              <motion.div
                style={activeIndicatorStyle}
                layoutId={`active-segment-${instanceId}`}
                transition={morphTransition}
              />
            )}
          </motion.div>
        );
      })}
    </Morph>
    </MorphGroup>
  );
};

export default SegmentedControl;
