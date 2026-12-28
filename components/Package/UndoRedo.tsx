/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUUpLeft, ArrowUUpRight } from 'phosphor-react';
import { useTheme } from '../../Theme.tsx';
import { Morph } from '../Core/Morph.tsx';

interface UndoRedoProps {
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const UndoRedo: React.FC<UndoRedoProps> = ({ onUndo, onRedo, canUndo, canRedo }) => {
  const { theme } = useTheme();

  const buttonStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: theme.space['Space.5XL'],
    height: theme.space['Space.5XL'],
    border: 'none',
    borderRadius: theme.radius['Radius.M'],
    backgroundColor: 'rgba(0,0,0,0)',
    cursor: 'pointer',
  };

  return (
    <Morph
      layout="size"
      layoutDependency={[canUndo, canRedo]}
      style={{
        display: 'flex',
        gap: theme.space['Space.XS'],
      }}
    >
      <motion.button
        style={buttonStyle}
        disabled={!canUndo}
        onClick={onUndo}
        whileHover={{ backgroundColor: theme.Color.Base.Surface[2] }}
        whileTap={{ scale: 0.9, backgroundColor: theme.Color.Base.Surface[3] }}
        animate={{ color: canUndo ? theme.Color.Base.Content[1] : theme.Color.Base.Content[3] }}
        transition={{ duration: 0.1 }}
      >
        <ArrowUUpLeft size={16} />
      </motion.button>
      <motion.button
        style={buttonStyle}
        disabled={!canRedo}
        onClick={onRedo}
        whileHover={{ backgroundColor: theme.Color.Base.Surface[2] }}
        whileTap={{ scale: 0.9, backgroundColor: theme.Color.Base.Surface[3] }}
        animate={{ color: canRedo ? theme.Color.Base.Content[1] : theme.Color.Base.Content[3] }}
        transition={{ duration: 0.1 }}
      >
        <ArrowUUpRight size={16} />
      </motion.button>
    </Morph>
  );
};

export default UndoRedo;