"use client";

import { useRef, useState } from "react";
import { isRequiredMessage } from "./validation";

type Rule = (value: string) => string | null;

/**
 * Field state for the auth forms. Errors appear:
 *   - on submit, for every field (empty or not), with focus moved to the first one
 *   - on leaving a field that has text in it (e.g. a mistyped email), never while typing
 * and disappear as soon as the field is fixed (or, for "you've not entered…", as soon as anything is typed).
 */
export function useValidatedFields<K extends string>(rules: Record<K, Rule>, initial: Partial<Record<K, string>> = {}) {
    const keys = Object.keys(rules) as K[];
    const [values, setValues] = useState(() => Object.fromEntries(keys.map((k) => [k, initial[k] ?? ""])) as Record<K, string>);
    const [errors, setErrors] = useState(() => Object.fromEntries(keys.map((k) => [k, null])) as Record<K, string | null>);
    const inputs = useRef({} as Record<K, HTMLInputElement | null>);
    // Fields showing an error from the server: leaving the field mustn't clear it (the value can pass the local
    // check, e.g. an already-registered email), and it may hold a link the person is about to click.
    const fromServer = useRef(new Set<K>());

    const setError = (key: K, error: string | null) => setErrors((prev) => (prev[key] === error ? prev : { ...prev, [key]: error }));

    const field = (key: K) => ({
        value: values[key],
        error: errors[key],
        inputRef: (el: HTMLInputElement | null) => {
            inputs.current[key] = el;
        },
        onChange: (value: string) => {
            setValues((prev) => ({ ...prev, [key]: value }));
            const current = errors[key];
            if (fromServer.current.delete(key)) return setError(key, null);
            if (!current) return;
            // Clear once fixed; a "you've not entered…" message clears as soon as anything is typed.
            if (rules[key](value) === null || (isRequiredMessage(current) && value.trim())) setError(key, null);
        },
        onBlur: () => {
            if (values[key].trim() && !fromServer.current.has(key)) setError(key, rules[key](values[key]));
        },
    });

    /** Checks every field; returns true when all are valid, otherwise focuses the first invalid one. */
    const validateAll = () => {
        const next = Object.fromEntries(keys.map((k) => [k, rules[k](values[k])])) as Record<K, string | null>;
        fromServer.current.clear();
        setErrors(next);
        const first = keys.find((k) => next[k]);
        if (first) inputs.current[first]?.focus();
        return !first;
    };

    /** Show an error from the server under a field, and move focus there. */
    const showError = (key: K, message: string) => {
        fromServer.current.add(key);
        setError(key, message);
        inputs.current[key]?.focus();
    };

    return { values, field, validateAll, showError, setError };
}
