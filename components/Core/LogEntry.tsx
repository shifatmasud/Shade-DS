/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { useTheme } from '../../Theme.tsx';
import { LogEntry as LogEntryType } from '../../types/index.tsx';
import DoubleLayeredText from './sub-components/DoubleLayeredText.tsx';
import { Morph, MorphPosition } from './Morph.tsx';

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
    <Morph layoutDependency={log.message} style={{
        display: 'flex',
        gap: theme.space['Space.M'],
        alignItems: 'flex-start',
        padding: `${theme.space['Space.XS']} 0`,
        // Single-edge custom divider (Theme.tsx technique), softened.
        boxShadow: `0 2px 1px -1px ${theme.Color.Base.Surface[3]}33, inset 0 -2px 1px -1px ${theme.Color.Base.Surface[3]}33`,
        ...theme.Type.Readable.Label.S, 
        lineHeight: '1.6',
        width: '100%'
    }}>
      <MorphPosition style={{
          color: theme.Color.Base.Content[2],
          flexShrink: 0,
          fontVariantNumeric: 'tabular-nums'
      }}>
          {log.timestamp}
      </MorphPosition>
      <MorphPosition style={{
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
      </MorphPosition>
    </Morph>
  );
};

export default LogEntry;