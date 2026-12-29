/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { useTheme } from '../../Theme.tsx';
import { LogEntry as LogEntryType } from '../../types/index.tsx';
import DoubleLayeredText from './sub-components/DoubleLayeredText.tsx';

interface LogEntryProps {
  log: LogEntryType;
  active?: boolean;
  onComplete?: () => void;
}

const LogEntry: React.FC<LogEntryProps> = ({ log, active = true, onComplete }) => {
  const { theme } = useTheme();

  const getLogColor = (msg: string) => {
    const lower = msg ? msg.toLowerCase() : '';
    
    // Error
    if (lower.includes('error') || lower.includes('failed')) {
        return theme.Color.Error.Content[1];
    }
    
    // Warning
    if (lower.includes('warning') || lower.includes('warn')) {
        return theme.Color.Warning.Content[1];
    }
    
    // Success / Actions
    if (lower.includes('clicked') || lower.includes('triggered') || lower.includes('performed') || lower.includes('success')) {
        return theme.Color.Success.Content[1];
    }
    
    // Active / Info / Updates
    if (lower.includes('updated') || lower.includes('toggled') || lower.includes('copied') || lower.includes('changed') || lower.includes('ready')) {
        return theme.Color.Active.Content[1];
    }

    // Default
    return theme.Color.Base.Content[1];
  };

  // Extract 'tag' to avoid passing invalid CSS property to the div
  const { tag, ...typeStyles } = theme.Type.Expressive.Data;

  return (
    <div style={{ 
        display: 'flex', 
        gap: theme.space['Space.M'], 
        alignItems: 'flex-start',
        padding: `${theme.space['Space.XS']} 0`,
        boxShadow: `0 2px 1px -1px ${theme.Color.Base.Surface[3]}, inset 0 -2px 1px -1px ${theme.Color.Base.Surface[3]}`,
        ...theme.Type.Readable.Label.S, 
        width: '100%'
    }}>
      <span style={{ 
          color: theme.Color.Base.Content[2], 
          flexShrink: 0, 
          fontVariantNumeric: 'tabular-nums' 
      }}>
          {log.timestamp}
      </span>
      <span style={{ 
          color: getLogColor(log.message), 
          wordBreak: 'break-word',
          flex: 1
      }}>
          <DoubleLayeredText 
            text={log.message}
            color={getLogColor(log.message)}
            shimmerColor={getLogColor(log.message)}
            typingSpeed={0.003}
            active={active}
            onComplete={onComplete}
          />
      </span>
    </div>
  );
};

export default LogEntry;