/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { useTheme } from '../../Theme.tsx';
import { Eye, EyeSlash, FloppyDisk } from 'phosphor-react';
import { AnimatedCheckIcon } from '../Core';
import { motion, AnimatePresence } from 'framer-motion';
import { Morph, morphTransition } from '../Core/Morph.tsx';

interface ApiInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSave: (value: string) => void;
  placeholder?: string;
}

const ApiInput: React.FC<ApiInputProps> = ({ 
  label, 
  value, 
  onChange, 
  onSave, 
  placeholder = "Enter API Key..." 
}) => {
  const { theme } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  React.useEffect(() => {
    if (isSaved) {
      const timer = setTimeout(() => setIsSaved(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isSaved]);

  const handleSave = () => {
    onSave(value);
    setIsSaved(true);
  };

  return (
    <Morph layout="size" layoutDependency={[label, isSaved]} style={{ display: 'flex', flexDirection: 'column', gap: theme.space['Space.S'], width: '100%' }}>
      <motion.label layout="position" style={{ 
        ...theme.Type.Readable.Label.S, 
        color: theme.Color.Base.Content[3],
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        fontWeight: 600
      }}>
        {label}
      </motion.label>

      <motion.div layout="position" style={{
        display: 'flex',
        gap: theme.space['Space.XS'],
        alignItems: 'center',
        backgroundColor: theme.Color.Base.Surface[2],
        borderRadius: theme.radius['Radius.M'],
        padding: theme.space['Space.XS'],
        ...theme.border.getBorder1px(theme.Color.Base.Surface[3]),
      }}>
        <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
          <input
            type={isVisible ? 'text' : 'password'}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            style={{
              width: '100%',
              backgroundColor: 'transparent',
              border: 'none',
              outline: 'none',
              padding: '8px 12px',
              color: theme.Color.Base.Content[1],
              ...theme.Type.Expressive.Data,
            }}
          />
          <motion.button
            layout="position"
            onClick={() => setIsVisible(!isVisible)}
            style={{
              position: 'absolute',
              right: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: theme.Color.Base.Content[3],
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: theme.space['Space.XS'],
              minWidth: theme.space['Space.5XL'],
              minHeight: theme.space['Space.5XL'],
            }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={String(isVisible)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} exit={{ scale: 0.5 }} transition={morphTransition} style={{ display: 'flex' }}>
                {isVisible ? <EyeSlash size={14} /> : <Eye size={14} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>

        <motion.button
          layout="size"
          layoutDependency={isSaved}
          transition={morphTransition}
          animate={{
          }}
          onClick={handleSave}
          style={{
            minHeight: theme.space['Space.5XL'],
            minWidth: theme.space['Space.5XL'],
            padding: `0 ${theme.space['Space.M']}`,
            borderRadius: theme.radius['Radius.S'],
            backgroundColor: isSaved ? theme.Color.Success.Surface[1] : theme.Color.Base.Content[1],
            color: isSaved ? theme.Color.Success.Content[1] : theme.Color.Base.Surface[1],
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.space['Space.S'],
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {isSaved ? (
              <motion.div
                key="check"
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.5 }}
                style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <AnimatedCheckIcon size={14} color={theme.Color.Success.Content[1]} />
                <span style={{ ...theme.Type.Readable.Label.S, fontWeight: 700 }}>SAVED</span>
              </motion.div>
            ) : (
              <motion.div
                key="save"
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.5 }}
                style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <FloppyDisk size={14} weight="bold" />
                <span style={{ ...theme.Type.Readable.Label.S, fontWeight: 700 }}>SAVE</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </motion.div>
    </Morph>
  );
};

export default ApiInput;
