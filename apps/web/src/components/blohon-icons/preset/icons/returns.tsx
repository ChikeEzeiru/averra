import { forwardRef } from 'react';
import type { ReactElement } from 'react';
import type { IconProps } from '../types';

export const ReturnsIcon = forwardRef<SVGSVGElement, IconProps>(function ReturnsIcon(
  { size = 24, color = 'currentColor', title, weight = 2, ...props },
  ref
) {
  const drawings: Record<string, () => ReactElement> = {
    "2": () => <><path d="M6.2 3 L17.8 3 C20.45 3 21 3.55 21 6.2 L21 17.8 C21 20.45 20.45 21 17.8 21 L6.2 21 C3.55 21 3 20.45 3 17.8 L3 6.2 C3 3.55 3.55 3 6.2 3 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 3 L12 6.62" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.74 10 L13.03 10 C13.5 10 13.63 10.04 14.02 10.29 L14.08 10.33 C14.34 10.49 14.6 10.64 14.87 10.78 L14.87 10.78 C15.14 10.92 15.39 11.1 15.6 11.31 L15.6 11.31 C15.82 11.52 15.99 11.77 16.13 12.04 L16.13 12.04 C16.27 12.31 16.36 12.6 16.41 12.89 L16.41 12.89 C16.46 13.19 16.46 13.5 16.41 13.79 L16.41 13.79 C16.36 14.09 16.27 14.38 16.13 14.65 L16.13 14.65 C15.99 14.92 15.82 15.16 15.6 15.38 L15.6 15.38 C15.39 15.59 15.14 15.77 14.87 15.91 L14.87 15.91 C14.61 16.04 14.31 16.09 14.02 16.06 L13.77 16.03 C13.59 16 13.54 16 13.37 16 L7.74 16" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M9.98 14.02 L9.98 14.02 C8.13 15.66 8.09 16.38 9.74 18.23 L9.98 18.5" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/></>,
    "1.5": () => <><path d="M5.95 2.75 L18.05 2.75 C20.7 2.75 21.25 3.3 21.25 5.95 L21.25 18.05 C21.25 20.7 20.7 21.25 18.05 21.25 L5.95 21.25 C3.3 21.25 2.75 20.7 2.75 18.05 L2.75 5.95 C2.75 3.3 3.3 2.75 5.95 2.75 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 2.75 L12 6.62" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.74 10.75 L13.26 10.75 C13.53 10.75 13.61 10.74 13.87 10.69 L14.02 10.66 C14.31 10.61 14.61 10.65 14.87 10.78 L14.87 10.78 C15.14 10.92 15.39 11.1 15.6 11.31 L15.6 11.31 C15.82 11.52 15.99 11.77 16.13 12.04 L16.13 12.04 C16.27 12.31 16.36 12.6 16.41 12.89 L16.41 12.89 C16.46 13.19 16.46 13.5 16.41 13.79 L16.41 13.79 C16.36 14.09 16.27 14.38 16.13 14.65 L16.13 14.65 C15.99 14.92 15.82 15.16 15.6 15.38 L15.6 15.38 C15.39 15.59 15.14 15.77 14.87 15.91 L14.87 15.91 C14.6 16.04 14.32 16.14 14.02 16.18 L13.81 16.21 C13.6 16.25 13.54 16.25 13.33 16.25 L7.74 16.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M9.98 14.02 L9.98 14.02 C8.13 15.87 8.13 16.63 9.98 18.49 L9.98 18.5" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/></>,
  };
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      {...(title ? { role: 'img' } : { 'aria-hidden': true })}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {(drawings[`${weight}`] ?? drawings["2"])()}
    </svg>
  );
});
