import { primaryButton, secondaryButton } from "@/components/application/auth/auth-ui";
import { cx } from "@/utils/cx";

/**
 * Buttons inside the app (Linear's in-app size): 28px tall, 12px medium text, 14px icons.
 * The sign-in and sign-up pages keep the larger buttons from auth-ui.
 */
const APP_SIZE = "h-7 gap-1 px-2.5 py-0 text-xs font-medium *:[svg]:size-3.5";

export const appPrimaryButton = cx(primaryButton, APP_SIZE);
export const appSecondaryButton = cx(secondaryButton, APP_SIZE);

/**
 * Flat button with no border or fill until hovered. Use it for Cancel or Close beside the
 * primary action in a dialog with two buttons.
 */
export const appGhostButton = cx(
    "flex cursor-pointer items-center justify-center rounded-xs text-neutral-700 outline-focus-ring",
    "transition-[background-color,transform] duration-150 ease-out hover:bg-neutral-100 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
    APP_SIZE,
);

/** Red button for confirming a destructive or final action (e.g. rejecting a request). */
export const appDangerButton = cx(
    "flex cursor-pointer items-center justify-center rounded-xs bg-danger-600 text-white outline-focus-ring",
    "transition-[background-color,transform] duration-150 ease-out hover:bg-danger-700 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
    APP_SIZE,
);

/** Red text button, for a destructive action beside the main ones. */
export const appDangerTextButton = cx(
    "flex cursor-pointer items-center justify-center rounded-xs text-danger-600 outline-focus-ring",
    "transition-[background-color,transform] duration-150 ease-out hover:bg-danger-50 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none",
    "focus-visible:outline-2",
    APP_SIZE,
);
