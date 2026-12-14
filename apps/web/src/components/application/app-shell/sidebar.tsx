"use client";

import { usePathname } from "next/navigation";
import { Link } from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import type { AppIcon } from "@/components/icons";
import {
    CreditCardIcon,
    FileIcon,
    HomeIcon,
    MapIcon,
    PackageIcon,
    ReceiptCheckIcon,
    SettingsIcon,
    ToolIcon,
    UsersIcon,
} from "@/components/icons";
import { AverraLogomark } from "@/components/foundations/averra-logomark";
import { cx } from "@/utils/cx";

type NavItem = { label: string; href: string; icon: AppIcon };

// Labels other than "Customers" are not named in the design yet — adjust as routes land.
const primaryNav: NavItem[] = [
    { label: "Home", href: "/", icon: HomeIcon },
    { label: "Customers", href: "/customers", icon: UsersIcon },
    { label: "Map", href: "/map", icon: MapIcon },
    { label: "Orders", href: "/orders", icon: ReceiptCheckIcon },
    { label: "Inventory", href: "/inventory", icon: PackageIcon },
    { label: "Payments", href: "/payments", icon: CreditCardIcon },
    { label: "Reports", href: "/reports", icon: FileIcon },
];

const secondaryNav: NavItem[] = [
    { label: "Settings", href: "/settings", icon: SettingsIcon },
    { label: "Tools", href: "/tools", icon: ToolIcon },
];

// Zero-height in the layout (as in Figma); the 1px line draws just above its slot.
const Divider = () => (
    <div className="relative h-0 w-9 shrink-0" aria-hidden>
        <img src="/brand/sidebar-divider.svg" alt="" width={36} height={1} className="absolute inset-[-1px_0_0_0] block h-px w-9 max-w-none" />
    </div>
);

const NavLink = ({ item, size, isCurrent }: { item: NavItem; size: "sm" | "md"; isCurrent: boolean }) => {
    const Icon = item.icon;
    return (
        <Tooltip title={item.label} placement="right">
            <Link
                href={item.href}
                aria-label={item.label}
                aria-current={isCurrent ? "page" : undefined}
                className={cx(
                    "flex shrink-0 items-center justify-center rounded-xs p-2 text-fg-tertiary outline-focus-ring transition duration-100 ease-linear",
                    "hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2",
                    // Active tab: fill neutral-100 with a 1px border one step darker (neutral-200), drawn inside so the size never changes
                    "current:bg-neutral-100 current:text-fg-primary current:ring-1 current:ring-neutral-200 current:ring-inset",
                    size === "sm" ? "size-8" : "size-10",
                )}
            >
                <Icon size={18} className="shrink-0" />
            </Link>
        </Tooltip>
    );
};

export const Sidebar = () => {
    const pathname = usePathname();
    const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

    return (
        <aside className="fixed inset-y-0 left-0 flex w-16 flex-col justify-between overflow-clip px-3 py-2">
            <div className="flex w-full flex-col items-center gap-3">
                <div className="flex w-full flex-col items-start overflow-clip px-2 py-3">
                    <AverraLogomark />
                </div>
                <Divider />
                <nav aria-label="Primary" className="flex w-full flex-col items-center gap-4 overflow-clip py-1.5">
                    {primaryNav.map((item) => (
                        <NavLink key={item.href} item={item} size="sm" isCurrent={isCurrent(item.href)} />
                    ))}
                </nav>
                <Divider />
            </div>
            <nav aria-label="Secondary" className="flex w-full flex-col items-start gap-2 overflow-clip pb-2">
                {secondaryNav.map((item) => (
                    <NavLink key={item.href} item={item} size="md" isCurrent={isCurrent(item.href)} />
                ))}
            </nav>
        </aside>
    );
};
