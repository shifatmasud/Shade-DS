/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../../Theme.tsx';

interface DockIconProps {
  icon: string;
  isActive: boolean;
  onClick: () => void;
}

const DockIcon: React.FC<DockIconProps> = ({ icon, isActive, onClick }) => {
  const { theme } = useTheme();
  
  const activeBg = isActive ? theme.Color.Base.Surface[3] : 'transparent';
  const iconColor = isActive ? theme.Color.Accent.Surface[1] : theme.Color.Base.Content[2];

  return (
    <motion.button
      onClick={onClick}
      style={{
        position: 'relative',
        width: theme.space['Space.5XL'],
        height: theme.space['Space.5XL'],
        borderRadius: '50%',
        border: 'none',
        backgroundColor: activeBg,
        color: iconColor,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...theme.Type.Expressive.Headline.S,
        overflow: "hidden",
        transition: `background-color ${theme.time['Time.3x']} ease, color ${theme.time['Time.3x']} ease`
      }}
      whileHover={{ 
        scale: 1.1, 
        backgroundColor: theme.Color.Base.Surface[2] 
      }}
      whileTap={{ scale: 0.95 }}
    >
      <i className={`ph-bold ${icon}`} />
    </motion.button>
  );
};

export default DockIcon;
