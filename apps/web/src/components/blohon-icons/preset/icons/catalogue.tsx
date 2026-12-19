import { forwardRef } from 'react';
import type { ReactElement } from 'react';
import type { IconProps } from '../types';

export const CatalogueIcon = forwardRef<SVGSVGElement, IconProps>(function CatalogueIcon(
  { size = 24, color = 'currentColor', title, weight = 2, ...props },
  ref
) {
  const drawings: Record<string, () => ReactElement> = {
    "2": () => <><path d="M5 18.19 L5 5.2 C5 2.55 5.55 2 8.2 2 L12.87 2 C14.05 2 14.37 2.14 15.19 2.99 L18.12 6.07 C18.88 6.87 19 7.17 19 8.28 L19 18.8 C19 21.45 18.45 22 15.8 22 L4 22" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M14.24 2 L14.24 3.8 C14.24 6.45 14.79 7 17.44 7 L19 7" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M11.2 11 L12.8 11 C15.45 11 16 11.55 16 14.2 L16 14.8 C16 17.45 15.45 18 12.8 18 L11.2 18 C8.55 18 8 17.45 8 14.8 L8 14.2 C8 11.55 8.55 11 11.2 11 Z" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 11 L12 18" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/><path d="M8 14 L16 14" fill="none" stroke={color} strokeWidth="2" strokeLinecap="butt" strokeLinejoin="round"/></>,
    "1.5": () => <><path d="M4.75 17.44 L4.75 5.95 C4.75 3.3 5.3 2.75 7.95 2.75 L12.92 2.75 C14.07 2.75 14.38 2.88 15.19 3.69 L18.31 6.81 C19.12 7.62 19.25 7.93 19.25 9.08 L19.25 18.05 C19.25 20.7 18.7 21.25 16.05 21.25 L4 21.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M14.25 2.75 L14.25 4.55 C14.25 7.2 14.8 7.75 17.45 7.75 L19.25 7.75" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M10.95 10.75 L13.05 10.75 C15.7 10.75 16.25 11.3 16.25 13.95 L16.25 15.05 C16.25 17.7 15.7 18.25 13.05 18.25 L10.95 18.25 C8.3 18.25 7.75 17.7 7.75 15.05 L7.75 13.95 C7.75 11.3 8.3 10.75 10.95 10.75 Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M12 10.75 L12 18.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/><path d="M7.75 14.25 L16.25 14.25" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="butt" strokeLinejoin="round"/></>,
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
