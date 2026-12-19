import { forwardRef } from 'react';
import type { ReactElement } from 'react';
import type { IconProps } from '../types';

export const Movements2Icon = forwardRef<SVGSVGElement, IconProps>(function Movements2Icon(
  { size = 24, color = 'currentColor', title, weight = 2, ...props },
  ref
) {
  const drawings: Record<string, () => ReactElement> = {
    "2": () => <><path d="M14.71 20.85 L13.53 21.48 C12.22 22.19 11.78 22.18 10.48 21.47 L4.66 18.29 C3.24 17.51 3 17.1 3 15.48 L3 8.52 C3 6.9 3.24 6.49 4.66 5.71 L10.46 2.54 C11.78 1.82 12.22 1.82 13.54 2.54 L19.34 5.71 C20.76 6.49 21 6.9 21 8.52 L21 13.62" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M3 6.62 L10.46 10.71 C11.78 11.43 12.22 11.43 13.54 10.71 L21 6.62" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 11.55 L12 22.3" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.41 4.16 L16.59 9.09" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M14.91 18 L21.63 18" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M18.38 14.8 L19.35 15.75 C21.24 17.62 21.25 18.39 19.39 20.28 L18.38 21.3" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/></>,
    "1.5": () => <><path d="M14.71 20.85 L13.51 21.49 C12.22 22.19 11.78 22.19 10.49 21.5 L4.45 18.28 C3 17.51 2.75 17.09 2.75 15.46 L2.75 8.54 C2.75 6.91 3 6.49 4.45 5.72 L10.5 2.5 C11.78 1.81 12.22 1.81 13.5 2.5 L19.55 5.72 C21 6.49 21.25 6.91 21.25 8.54 L21.25 13.62" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M2.75 6.62 L10.5 10.75 C11.78 11.44 12.22 11.44 13.5 10.75 L21.25 6.62" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 11.55 L12 22.3" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.41 4.16 L16.59 9.09" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M14.91 18.25 L21.63 18.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M18.38 14.8 L19.43 15.92 C21.26 17.85 21.23 18.62 19.29 20.44 L18.38 21.3" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/></>,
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
