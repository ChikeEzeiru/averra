/**
 * Sign-in / sign-up field rules. Each returns an error message, or null when the value is fine.
 *
 * Emails on a personal provider (gmail.com, yahoo.com, …) are refused on sign-up, since a workspace
 * belongs to a company. Addresses listed in NEXT_PUBLIC_PERSONAL_EMAIL_ALLOWLIST (comma-separated,
 * set in .env.local, which git ignores) are let through for testing. NEXT_PUBLIC values end up in
 * the browser, so leave it unset in production.
 */

import { allowsPersonalEmail, isPersonalEmail, PASSWORD_MIN } from "@averra/api/rules";
import type { Role } from "@averra/api/rules";

export const MESSAGES = {
    companyRequired: "You've not entered your company name",
    emailRequired: "You've not entered your work email",
    emailInvalid: "Enter a valid email, like elsa@company.com",
    emailPersonal: "Use your work email, not a personal one",
    inviteEmailRequired: "You've not entered their email",
    inviteEmailPersonal: "Use their work email. Only sales reps can use a personal one.",
    nameRequired: "You've not entered your full name",
    passwordRequired: "You've not created a password",
    passwordShort: `Use at least ${PASSWORD_MIN} characters`,
    identifierRequired: "You've not entered your email or username",
    workspaceRequired: "You've not entered your workspace",
    passwordMissing: "You've not entered your password",
    codeRequired: "You've not entered the code",
    codeInvalid: "Enter the 6-digit code from the email",
} as const;

export { PASSWORD_MIN };

// Same rule the API enforces (shared from @averra/api/rules).
const ALLOWLIST = process.env.NEXT_PUBLIC_PERSONAL_EMAIL_ALLOWLIST ?? "";

// Deliberately simple: something@something.tld, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const required = (message: string) => (value: string) => (value.trim() ? null : message);

export const validateCompany = required(MESSAGES.companyRequired);
export const validateIdentifier = required(MESSAGES.identifierRequired);
export const validateWorkspace = required(MESSAGES.workspaceRequired);
export const validateSignInPassword = (value: string) => (value ? null : MESSAGES.passwordMissing);
export const validateCode = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (!digits) return MESSAGES.codeRequired;
    return digits.length === 6 ? null : MESSAGES.codeInvalid;
};
export const validateName = required(MESSAGES.nameRequired);

export const validateEmail = (value: string) => {
    const email = value.trim().toLowerCase();
    if (!email) return MESSAGES.emailRequired;
    if (!EMAIL_PATTERN.test(email)) return MESSAGES.emailInvalid;
    return null;
};

/** Email rules plus the personal-provider check, for sign-up. */
export const validateWorkEmail = (value: string) => {
    const base = validateEmail(value);
    if (base) return base;
    if (isPersonalEmail(value, ALLOWLIST)) return MESSAGES.emailPersonal;
    return null;
};

/** The email of someone being invited, whose role decides whether a personal address is fine. */
export const validateInviteEmail = (value: string, role: Role) => {
    if (!value.trim()) return MESSAGES.inviteEmailRequired;
    const base = validateEmail(value);
    if (base) return base;
    if (!allowsPersonalEmail(role) && isPersonalEmail(value, ALLOWLIST)) return MESSAGES.inviteEmailPersonal;
    return null;
};

export const validatePassword = (value: string) => {
    if (!value) return MESSAGES.passwordRequired;
    if (value.length < PASSWORD_MIN) return MESSAGES.passwordShort;
    return null;
};

/** The "you haven't filled this in" messages. While one shows, typing anything clears it. */
const REQUIRED_MESSAGES = new Set<string>([
    MESSAGES.companyRequired,
    MESSAGES.emailRequired,
    MESSAGES.inviteEmailRequired,
    MESSAGES.nameRequired,
    MESSAGES.passwordRequired,
    MESSAGES.identifierRequired,
    MESSAGES.workspaceRequired,
    MESSAGES.passwordMissing,
    MESSAGES.codeRequired,
]);
export const isRequiredMessage = (message: string | null) => !!message && REQUIRED_MESSAGES.has(message);
