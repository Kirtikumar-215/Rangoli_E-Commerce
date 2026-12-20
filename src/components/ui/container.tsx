import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: 'default' | 'narrow' | 'wide';
}

export function Container({
  className,
  width = 'default',
  ...props
}: ContainerProps) {
  return (
    <div
      data-slot="container"
      className={cn(
        'mx-auto w-full px-5 sm:px-8 lg:px-12',
        width === 'default' && 'max-w-[1440px]',
        width === 'narrow' && 'max-w-[960px]',
        width === 'wide' && 'max-w-[1600px]',
        className,
      )}
      {...props}
    />
  );
}
