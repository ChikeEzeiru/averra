"use client";

import type { ReactNode } from "react";
import {
    OverlayArrow as AriaOverlayArrow,
    Tooltip as AriaTooltip,
    TooltipTrigger as AriaTooltipTrigger,
    type TooltipProps as AriaTooltipProps,
    type TooltipTriggerComponentProps,
} from "react-aria-components";
import { cx } from "@/utils/cx";

/*
 * Averra tooltip (Untitled UI API, restyled to the Averra app shell design):
 * #171717 surface, 2px radius, 12px horizontal / 8px vertical padding,
 * 12/18 caption text, shadow-lg, 6px arrow taken from the Figma asset.
 */

interface TooltipProps extends Omit<TooltipTriggerComponentProps, "children">, Pick<AriaTooltipProps, "placement" | "offset" | "crossOffset"> {
    /** Tooltip text. */
    title: ReactNode;
    /** The focusable trigger (a react-aria Button or Link). */
    children: ReactNode;
    className?: string;
}

export const Tooltip = ({ title, children, placement = "top", offset = 8, crossOffset, delay = 300, closeDelay = 0, className, ...props }: TooltipProps) => {
    return (
        <AriaTooltipTrigger delay={delay} closeDelay={closeDelay} {...props}>
            {children}
            <AriaTooltip
                placement={placement}
                // offset is measured to the arrow tip, so add the 6px arrow length
                offset={offset + 6}
                crossOffset={crossOffset}
                className={({ isEntering, isExiting }) =>
                    cx(
                        "z-50 rounded-xs bg-tooltip px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg will-change-transform",
                        isEntering && "duration-150 ease-out animate-in fade-in",
                        isExiting && "duration-100 ease-in animate-out fade-out",
                        className,
                    )
                }
            >
                <AriaOverlayArrow className="group">
                    <span
                        className={cx(
                            "relative block",
                            "group-placement-left:h-4 group-placement-left:w-1.5 group-placement-right:h-4 group-placement-right:w-1.5",
                            "group-placement-top:h-1.5 group-placement-top:w-4 group-placement-bottom:h-1.5 group-placement-bottom:w-4",
                        )}
                    >
                        {/* Asset points down; it is 16 × 8.51 with ~2.5px of base that tucks under the surface. */}
                        <img
                            src="/brand/tooltip-arrow.svg"
                            alt=""
                            width={16}
                            height={8.51471}
                            className={cx(
                                "absolute max-w-none",
                                "group-placement-top:top-[-2.51px] group-placement-top:left-0",
                                "group-placement-bottom:top-0 group-placement-bottom:left-0 group-placement-bottom:rotate-180",
                                "group-placement-right:top-[3.745px] group-placement-right:left-[-3.745px] group-placement-right:rotate-90",
                                "group-placement-left:top-[3.745px] group-placement-left:left-[-6.255px] group-placement-left:-rotate-90",
                            )}
                        />
                    </span>
                </AriaOverlayArrow>
                {title}
            </AriaTooltip>
        </AriaTooltipTrigger>
    );
};
