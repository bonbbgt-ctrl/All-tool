import React from 'react';
import { cn } from '../../lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        interactive ? 'tn-surface-interactive' : 'tn-surface',
        className,
      )}
      {...props}
    />
  );
}
