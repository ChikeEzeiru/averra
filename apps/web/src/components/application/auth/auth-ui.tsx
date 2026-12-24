"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode, Ref } from "react";
import { FieldError as AriaFieldError, Input as AriaInput, Label as AriaLabel, Text as AriaText, TextField as AriaTextField } from "react-aria-components";
import type { TextFieldProps as AriaTextFieldProps } from "react-aria-components";
import type { AppIcon } from "@/components/icons";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { cx } from "@/utils/cx";

/**
 * Figma "Buttons/Button" (dark): neutral-800 → neutral-950 gradient, 1px neutral-900 ring,
 * soft drop shadow, and an inner bevel (dark bottom edge, faint white top edge).
 */
export const primaryButton = cx(
    "relative flex cursor-pointer items-center justify-center gap-1 overflow-clip rounded-xs px-3 py-2 text-sm font-semibold text-white",
    "bg-linear-to-b from-neutral-800 to-neutral-950",
    "shadow-[0_0_0_1px_var(--color-neutral-900),0_2px_4px_-1px_rgb(28_35_34/0.5)]",
    "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_-1px_1.2px_0.35px_var(--color-neutral-950),inset_0_0.5px_1px_0_rgb(255_255_255/0.15)]",
    "transition-[--tw-gradient-from,--tw-gradient-to,transform] duration-150 ease-out hover:from-neutral-700 hover:to-neutral-900 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none",
    "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
);

/** White button with a neutral ring, for secondary actions next to a primary one. */
export const secondaryButton = cx(
    "relative flex cursor-pointer items-center justify-center gap-1 rounded-xs bg-white px-3 py-2 text-sm font-semibold text-neutral-800",
    "shadow-[0_1px_1px_rgb(0_0_0/0.05)] ring-1 ring-neutral-200 ring-inset transition-[background-color,transform] duration-150 ease-out hover:bg-neutral-50 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none",
    "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
);

type AuthFieldProps = Omit<AriaTextFieldProps, "children"> & {
    label: string;
    placeholder?: string;
    /** Icon from `@/components/icons`, rendered at 16px with weight 1.5 (a 1px line, as the Untitled icons here had). */
    icon: AppIcon;
    /** Optional element inside the input on the right (e.g. a submit button). */
    trailing?: ReactNode;
    /** Error shown under the input (red border + message); can hold a link. Null or omitted means valid. */
    error?: ReactNode;
    /** Short guidance shown at the right of the label row while the input is focused. */
    hint?: string;
    inputRef?: Ref<HTMLInputElement>;
};

/**
 * Figma "Input field": 12px label, 4px gap, white input with 16px leading icon.
 * Validation is driven by the form (`error`); the browser's own required-field bubbles are off.
 */
export const AuthField = ({ label, placeholder, icon: Icon, trailing, className, error, hint, inputRef, ...props }: AuthFieldProps) => (
    <AriaTextField {...props} isInvalid={!!error} validationBehavior="aria" className={cx("group flex w-full flex-col gap-1", className as string)}>
        <div className="flex items-center justify-between gap-2">
            <AriaLabel className="text-xs text-neutral-800">{label}</AriaLabel>
            {hint && (
                <AriaText slot="description" className="hidden text-xs text-neutral-500 group-has-[input:focus]:block">
                    {hint}
                </AriaText>
            )}
        </div>
        <div
            className={cx(
                "flex h-9 w-full items-center gap-2 rounded-xs bg-white pl-3 shadow-[0_1px_1px_rgb(0_0_0/0.05)] ring-1 transition duration-100 ease-linear ring-inset",
                error
                    ? "ring-danger-500 focus-within:ring-2 focus-within:ring-danger-500"
                    : "ring-neutral-200 focus-within:ring-2 focus-within:ring-graphite-500",
                trailing ? "pr-1" : "pr-3",
            )}
        >
            <Icon size={16} weight={1.5} className="shrink-0 text-neutral-500" />
            <AriaInput
                ref={inputRef}
                placeholder={placeholder}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-500"
            />
            {trailing}
        </div>
        <AriaFieldError className="text-xs text-danger-600">{error}</AriaFieldError>
    </AriaTextField>
);

/** Heading + supporting copy at the top of each auth form. */
export const AuthIntro = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="flex flex-col gap-3">
        <h1 className="text-lg/[26px] font-semibold tracking-[-0.32px] text-black">{title}</h1>
        <div className="flex flex-col gap-5 text-sm text-neutral-700">{children}</div>
    </div>
);

/** A message about the whole form (e.g. no connection), announced to screen readers. */
export const FormError = ({ message }: { message: string | null }) => (
    <p role="alert" className={cx("text-sm text-danger-600", !message && "sr-only")}>
        {message}
    </p>
);

/** Eye button inside a password field. A plain button: preventing mousedown keeps focus (and the cursor) in the input; Tab still reaches it. */
export const PasswordToggle = ({ shown, onToggle }: { shown: boolean; onToggle: () => void }) => {
    const Icon = shown ? EyeOffIcon : EyeIcon;
    return (
        <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onToggle}
            aria-label="Show password"
            aria-pressed={shown}
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-xs text-neutral-500 outline-focus-ring transition duration-100 ease-linear hover:text-neutral-800 focus-visible:outline-2"
        >
            <Icon size={16} weight={1.5} />
        </button>
    );
};

/** Quiet text button used for secondary actions ("Change", "Resend code"). */
export const textButton =
    "cursor-pointer rounded-xs font-medium text-neutral-900 underline-offset-2 outline-focus-ring hover:underline focus-visible:outline-2 disabled:cursor-default disabled:text-neutral-500 disabled:no-underline";

/** A link that looks like textButton. A component because server pages can't read the class string from this client file. */
export const TextLink = ({ className, ...props }: ComponentProps<typeof Link>) => <Link {...props} className={cx(textButton, className)} />;
