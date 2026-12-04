import * as React from 'react';
import { renderIcon } from './core';

export type IconVariant = 'outline' | 'fill' | 'duotone';
export type IconWeight = 1.25 | 1.5 | 1.75 | 2;
export type IconBadge = 'plus' | 'minus' | 'check' | 'x' | 'clock' | 'alert';

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'color' | 'ref' | 'dangerouslySetInnerHTML' | 'children'> {
  /** outline, fill or duotone. Default outline. */
  variant?: IconVariant;
  /** Stroke weight in px on the 24px grid. Default 2. */
  weight?: IconWeight;
  /** Open outlines with the bottom-left break. Default true. */
  open?: boolean;
  /** Corner radius, 0 to 5. Default 0. */
  radius?: number;
  /** Corner smoothing, 0 to 1. Only matters when radius is above 0. Default 0.6. */
  smoothing?: number;
  /** Width and height. Default 24. */
  size?: number | string;
  /** Icon colour. Default currentColor, so it follows the text colour. */
  color?: string;
  /** A small mark at the bottom right: plus, minus, check, x, clock or alert. */
  badge?: IconBadge;
  /** Duotone tint colour. Default #6366F1. */
  tint?: string;
  /** Duotone tint opacity. Default 0.3. */
  tintOpacity?: number;
  /** Accessible label. Without it the icon is hidden from screen readers. */
  title?: string;
}

const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

export function createIcon(name: string, displayName: string, def: unknown) {
  const Icon = React.forwardRef<SVGSVGElement, IconProps>(function Icon(
    { variant = 'outline', weight = 2, open = true, radius = 0, smoothing = 0.6, size = 24, color = 'currentColor',
      tint = '#6366F1', tintOpacity = 0.3, badge, title, ...rest },
    ref
  ) {
    // Mask ids come from the settings, so server and client markup match
    const idBase = ('il-' + name + '-' + variant + '-' + weight + '-' + (open ? 'o' : 'c') + '-' + radius + '-' + (badge || 'n')).replace(/[^a-z0-9-]/gi, '_');
    const inner = renderIcon(def, { style: variant, stroke: weight, open, radius, smooth: smoothing, tone: esc(tint), toneOpacity: tintOpacity, badge },
      { color: esc(color), idBase });
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        role={title ? 'img' : undefined}
        aria-hidden={title ? undefined : true}
        {...rest}
        dangerouslySetInnerHTML={{ __html: (title ? '<title>' + esc(title) + '</title>' : '') + inner }}
      />
    );
  });
  Icon.displayName = displayName;
  return Icon;
}
