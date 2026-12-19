import { forwardRef } from 'react';
import type { ReactElement } from 'react';
import type { IconProps } from '../types';

export const HierarchyIcon = forwardRef<SVGSVGElement, IconProps>(function HierarchyIcon(
  { size = 24, color = 'currentColor', title, weight = 2, ...props },
  ref
) {
  const drawings: Record<string, () => ReactElement> = {
    "2": () => <><path d="M12 2 L12 2 C14.41 2 14.91 2.5 14.91 4.91 L14.91 5.09 C14.91 7.5 14.41 8 12 8 L12 8 C9.59 8 9.09 7.5 9.09 5.09 L9.09 4.91 C9.09 2.5 9.59 2 12 2 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M4.37 16 L4.37 16 C6.33 16 6.74 16.4 6.74 18.37 L6.74 19.63 C6.74 21.6 6.33 22 4.37 22 L4.37 22 C2.4 22 2 21.6 2 19.63 L2 18.37 C2 16.4 2.4 16 4.37 16 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 16 L12 16 C13.81 16 14.18 16.37 14.18 18.18 L14.18 19.82 C14.18 21.63 13.81 22 12 22 L12 22 C10.19 22 9.82 21.63 9.82 19.82 L9.82 18.18 C9.82 16.37 10.19 16 12 16 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M19.63 16 L19.63 16 C21.6 16 22 16.4 22 18.37 L22 19.63 C22 21.6 21.6 22 19.63 22 L19.63 22 C17.67 22 17.26 21.6 17.26 19.63 L17.26 18.37 C17.26 16.4 17.67 16 19.63 16 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 8 L12 16" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M4.55 16 L4.55 15.2 C4.55 12.55 5.1 12 7.75 12 L16.25 12 C18.9 12 19.45 12.55 19.45 15.2 L19.45 16" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/></>,
    "1.5": () => <><path d="M11.59 2.75 L12.41 2.75 C14.49 2.75 14.91 3.18 14.91 5.25 L14.91 5.25 C14.91 7.32 14.49 7.75 12.41 7.75 L11.59 7.75 C9.51 7.75 9.09 7.32 9.09 5.25 L9.09 5.25 C9.09 3.18 9.51 2.75 11.59 2.75 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M4.55 16.25 L4.55 16.25 C6.36 16.25 6.74 16.62 6.74 18.43 L6.74 19.07 C6.74 20.88 6.36 21.25 4.55 21.25 L4.55 21.25 C2.74 21.25 2.37 20.88 2.37 19.07 L2.37 18.43 C2.37 16.62 2.74 16.25 4.55 16.25 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 16.25 L12 16.25 C13.87 16.25 14.25 16.63 14.25 18.5 L14.25 19 C14.25 20.87 13.87 21.25 12 21.25 L12 21.25 C10.13 21.25 9.75 20.87 9.75 19 L9.75 18.5 C9.75 16.63 10.13 16.25 12 16.25 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M19.45 16.25 L19.45 16.25 C21.26 16.25 21.63 16.62 21.63 18.43 L21.63 19.07 C21.63 20.88 21.26 21.25 19.45 21.25 L19.45 21.25 C17.64 21.25 17.26 20.88 17.26 19.07 L17.26 18.43 C17.26 16.62 17.64 16.25 19.45 16.25 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 7.75 L12 16.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M4.55 16.25 L4.55 15.2 C4.55 12.55 5.1 12 7.75 12 L16.25 12 C18.9 12 19.45 12.55 19.45 15.2 L19.45 16.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/></>,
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
