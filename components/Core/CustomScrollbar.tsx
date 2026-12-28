/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'framer-motion';

interface CustomScrollbarProps {
  children: React.ReactNode;
}

const CustomScrollbar: React.FC<CustomScrollbarProps> = ({ children }) => {
  return (
    <motion.div
      layoutScroll
      className="custom-scrollbar-viewport"
      style={{ 
        position: 'relative', 
        height: '100%', 
        width: '100%', 
        overflow: 'auto',
        WebkitOverflowScrolling: 'touch'
      }}
    >
      {children}
    </motion.div>
  );
};

export default CustomScrollbar;
