"use client";

import { useId } from "react";
import type { Ref } from "react";
import { cx } from "@/utils/cx";

type Props = {
    label: string;
    value: string;
    onChange: (value: string) => void;
    /** Wrong or missing code: red boxes, and the row shakes once each time `shakeKey` changes. */
    error?: string | null;
    shakeKey?: number;
    disabled?: boolean;
    inputRef?: Ref<HTMLInputElement>;
};

export const CODE_LENGTH = 6;

/**
 * Figma "Verification code input field" (261:15643): six 64px boxes in two groups of three with a dash
 * between. One real input sits on top of the boxes (transparent text), so typing, deleting, pasting and
 * one-time-code autofill all behave like a normal field; the boxes just draw its digits.
 * The box after the last digit shows the focus ring; a new digit pops in (scale 0.9 → 1, 150ms ease-out).
 */
export const CodeInput = ({ label, value, onChange, error, shakeKey = 0, disabled, inputRef }: Props) => {
    const id = useId();
    const digits = value.slice(0, CODE_LENGTH).split("");
    const active = Math.min(digits.length, CODE_LENGTH - 1);

    const box = (index: number) => {
        const digit = digits[index];
        return (
            <div
                key={index}
                className={cx(
                    "flex min-h-16 min-w-0 flex-1 items-center justify-center rounded-xs border bg-white px-2 py-0.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[border-color,box-shadow] duration-100",
                    // Red while the code is wrong; otherwise a focus ring on the box being typed into
                    error
                        ? "border-danger-500 group-has-[input:focus]:data-active:ring-1 group-has-[input:focus]:data-active:ring-danger-500"
                        : "border-neutral-300 group-has-[input:focus]:data-active:border-graphite-500 group-has-[input:focus]:data-active:ring-1 group-has-[input:focus]:data-active:ring-graphite-500",
                )}
                data-active={index === active || undefined}
            >
                {digit ? (
                    <span
                        key={`${index}-${digit}`}
                        className="animate-in text-5xl/[60px] font-medium tracking-[-0.02em] text-neutral-900 duration-150 ease-out zoom-in-90 fade-in motion-reduce:animate-none"
                    >
                        {digit}
                    </span>
                ) : (
                    <span aria-hidden className="text-5xl/[60px] font-medium tracking-[-0.02em] text-neutral-500 opacity-40">
                        0
                    </span>
                )}
            </div>
        );
    };

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm font-medium text-neutral-700">
                {label}
            </label>
            <div key={shakeKey} className={cx("group relative flex items-center gap-2", shakeKey > 0 && "animate-shake motion-reduce:animate-none")}>
                {box(0)}
                {box(1)}
                {box(2)}
                <span aria-hidden className="w-7 shrink-0 text-center text-6xl/[72px] font-medium text-neutral-300">
                    -
                </span>
                {box(3)}
                {box(4)}
                {box(5)}
                <input
                    ref={inputRef}
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
                    disabled={disabled}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={CODE_LENGTH}
                    aria-invalid={!!error || undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className="absolute inset-0 cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
                />
            </div>
            {error && (
                <p id={`${id}-error`} className="text-xs text-danger-600">
                    {error}
                </p>
            )}
        </div>
    );
};
