import { forwardRef } from 'react';
import type { ReactElement } from 'react';
import type { IconProps } from '../types';

export const StockLocation2Icon = forwardRef<SVGSVGElement, IconProps>(function StockLocation2Icon(
  { size = 24, color = 'currentColor', title, weight = 2, ...props },
  ref
) {
  const drawings: Record<string, () => ReactElement> = {
    "2": () => <><path d="M14.32 21.06 L13.53 21.48 C12.22 22.19 11.78 22.18 10.48 21.47 L4.66 18.29 C3.24 17.51 3 17.1 3 15.48 L3 8.52 C3 6.9 3.24 6.49 4.66 5.71 L10.46 2.54 C11.78 1.82 12.22 1.82 13.54 2.54 L19.34 5.71 C20.76 6.49 21 6.9 21 8.52 L21 10.88" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M3 6.62 L10.46 10.71 C11.78 11.43 12.22 11.43 13.54 10.71 L21 6.62" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 11.55 L12 22.3" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.41 4.16 L16.59 9.09" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M15.35 17.13 L15.28 16.96 C15.14 16.64 15.12 16.54 15.07 16.2 L15.07 16.2 C15.03 15.86 15.03 15.76 15.07 15.42 L15.07 15.41 C15.12 15.07 15.14 14.98 15.28 14.66 L15.28 14.66 C15.41 14.34 15.46 14.26 15.67 13.98 L15.67 13.98 C15.88 13.71 15.95 13.64 16.22 13.43 L16.22 13.43 C16.5 13.22 16.58 13.17 16.9 13.04 L16.9 13.04 C17.22 12.9 17.31 12.88 17.65 12.83 L17.66 12.83 C18 12.79 18.1 12.79 18.44 12.83 L18.44 12.83 C18.78 12.88 18.88 12.9 19.2 13.04 L19.2 13.04 C19.51 13.17 19.6 13.22 19.87 13.43 L19.87 13.43 C20.15 13.64 20.22 13.71 20.43 13.98 L20.43 13.98 C20.64 14.26 20.69 14.34 20.82 14.66 L20.82 14.66 C20.95 14.98 20.98 15.07 21.02 15.41 L21.02 15.42 C21.07 15.76 21.07 15.86 21.02 16.2 L21.02 16.2 C20.98 16.54 20.95 16.64 20.82 16.96 L20.75 17.13 C20.68 17.3 20.66 17.34 20.56 17.5 L19.36 19.59 C18.33 21.38 17.77 21.38 16.74 19.59 L15.53 17.5 C15.44 17.34 15.42 17.3 15.35 17.13 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/></>,
    "1.5": () => <><path d="M14.32 21.06 L13.51 21.5 C12.22 22.19 11.78 22.19 10.49 21.5 L4.45 18.28 C3 17.51 2.75 17.09 2.75 15.46 L2.75 8.54 C2.75 6.91 3 6.49 4.45 5.72 L10.5 2.5 C11.78 1.81 12.22 1.81 13.5 2.5 L19.55 5.72 C21 6.49 21.25 6.91 21.25 8.54 L21.25 10.88" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M2.75 6.62 L10.5 10.75 C11.78 11.44 12.22 11.44 13.5 10.75 L21.25 6.62" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 11.55 L12 22.3" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.41 4.16 L16.59 9.09" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M15.35 17.13 L15.28 16.96 C15.14 16.64 15.12 16.54 15.07 16.2 L15.07 16.2 C15.03 15.86 15.03 15.76 15.07 15.42 L15.07 15.41 C15.12 15.07 15.14 14.98 15.28 14.66 L15.28 14.66 C15.41 14.34 15.46 14.26 15.67 13.98 L15.67 13.98 C15.88 13.71 15.95 13.64 16.22 13.43 L16.22 13.43 C16.5 13.22 16.58 13.17 16.9 13.04 L16.9 13.04 C17.22 12.9 17.31 12.88 17.65 12.83 L17.66 12.83 C18 12.79 18.1 12.79 18.44 12.83 L18.44 12.83 C18.78 12.88 18.88 12.9 19.2 13.04 L19.2 13.04 C19.51 13.17 19.6 13.22 19.87 13.43 L19.87 13.43 C20.15 13.64 20.22 13.71 20.43 13.98 L20.43 13.98 C20.64 14.26 20.69 14.34 20.82 14.66 L20.82 14.66 C20.95 14.98 20.98 15.07 21.02 15.41 L21.02 15.42 C21.07 15.76 21.07 15.86 21.02 16.2 L21.02 16.2 C20.98 16.54 20.95 16.64 20.82 16.96 L20.75 17.13 C20.68 17.3 20.66 17.34 20.56 17.5 L19.36 19.59 C18.33 21.38 17.77 21.38 16.74 19.59 L15.53 17.5 C15.44 17.34 15.42 17.3 15.35 17.13 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/></>,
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
