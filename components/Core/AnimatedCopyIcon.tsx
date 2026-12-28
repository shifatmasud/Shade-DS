/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedCheckIcon } from './sub-components/AnimatedCheckIcon.tsx';

const copyPath = "M216,40H88a8,8,0,0,0-8,8V88H40a8,8,0,0,0-8,8v120a8,8,0,0,0,8,8H160a8,8,0,0,0,8-8V184h48a8,8,0,0,0,8-8V48A8,8,0,0,0,216,40Zm-56,168H48V104H160Zm48-48H176V96a8,8,0,0,0-8-8H96V56H208Z";

interface AnimatedCopyIconProps {
    isCopied: boolean;
}

export const AnimatedCopyIcon: React.FC<AnimatedCopyIconProps> = ({ isCopied }) => {
  return (
    <motion.div layout style={{ 
      width: 14, 
      height: 14, 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      position: 'relative'
    }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {isCopied ? (
          <motion.div
            key="check"
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <AnimatedCheckIcon size={14} strokeWidth={32} />
          </motion.div>
        ) : (
          <motion.svg
            key="copy"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            style={{ width: 14, height: 14 }}
            fill="currentColor"
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            aria-hidden="true"
          >
            <path d={copyPath} />
          </motion.svg>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
