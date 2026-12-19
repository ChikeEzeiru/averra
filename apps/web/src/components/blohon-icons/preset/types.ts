import type { SVGProps } from 'react';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & {
  /** Width and height. Default 24. */
  size?: number | string;
  /** Line and fill colour. Default 'currentColor', so icons follow the text colour. */
  color?: string;
  /** Accessible label. Without it the icon is hidden from screen readers. */
  title?: string;
  /** Line weight on the 24px grid. Default 2. */
  weight?: 2 | 1.5;
};
