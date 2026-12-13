# Blohon Icons for React and Next.js

322 icons, generated from Blohon Icons. Each icon is its own component, so your bundle only includes the icons you import.

## Setup

1. Copy this `blohon-icons` folder into your project, for example `src/components/blohon-icons`.
2. Import icons from it.

No packages to install. It needs React 18 or 19 and works in Next.js server and client components.

## Use

```tsx
import { HomeIcon, ClockCheckIcon } from '@/components/blohon-icons';

<HomeIcon />
<ClockCheckIcon variant="fill" weight={1.5} size={20} />
<FileIcon badge="plus" />
<HomeIcon className="text-zinc-500" title="Home" />
```

## Props

| Prop | Values | Default |
| --- | --- | --- |
| `variant` | `'outline'`, `'fill'`, `'duotone'` | `'outline'` |
| `weight` | `1.25`, `1.5`, `1.75`, `2` | `2` |
| `open` | open outlines with the bottom-left break | `true` |
| `radius` | corner radius, 0 to 5 | `0` |
| `smoothing` | corner smoothing, 0 to 1 | `0.6` |
| `size` | width and height | `24` |
| `color` | any CSS colour | `currentColor` |
| `badge` | `'plus'`, `'minus'`, `'check'`, `'x'`, `'clock'`, `'alert'` | none |
| `tint`, `tintOpacity` | duotone tint | `#6366F1`, `0.3` |
| `title` | accessible label; without it the icon is hidden from screen readers | none |

Any other SVG prop (`className`, `style`, `onClick` and so on) passes through to the `<svg>`.

## Picking icons by name

If you need to choose an icon from a string, such as icons stored in a database, use the map in `all.ts`. It imports every icon, so only use it where you need it.

```tsx
import { icons, type IconName } from '@/components/blohon-icons/all';

const Icon = icons[name as IconName];
<Icon />
```

## Naming

Icon names in Blohon Icons turn into PascalCase with `Icon` on the end: `chevron-right` is `ChevronRightIcon`, `bell-dot` is `BellDotIcon`.

Don't edit the files by hand. When icons change in Blohon Icons, the folder gets regenerated.
