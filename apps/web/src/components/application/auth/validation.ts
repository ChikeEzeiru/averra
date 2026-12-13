/**
 * Sign-in / sign-up field rules. Each returns an error message, or null when the value is fine.
 *
 * Emails on a personal provider (gmail.com, yahoo.com, …) are refused on sign-up, since a workspace
 * belongs to a company. Addresses listed in NEXT_PUBLIC_PERSONAL_EMAIL_ALLOWLIST (comma-separated,
 * set in .env.local, which git ignores) are let through for testing. NEXT_PUBLIC values end up in
 * the browser, so leave it unset in production.
 */

export const MESSAGES = {
    companyRequired: "You've not entered your company name",
    emailRequired: "You've not entered your work email",
    emailInvalid: "Enter a valid email, like elsa@company.com",
    emailPersonal: "Use your work email, not a personal one",
    nameRequired: "You've not entered your full name",
    passwordRequired: "You've not created a password",
    passwordShort: "Use at least 8 characters",
} as const;

export const PASSWORD_MIN = 8;

// Free, personal email providers (lowercase domains).
const PERSONAL_DOMAINS = new Set([
    "gmail.com", "googlemail.com",
    "yahoo.com", "yahoo.co.uk", "ymail.com", "rocketmail.com",
    "hotmail.com", "hotmail.co.uk", "outlook.com", "live.com", "msn.com",
    "icloud.com", "me.com", "mac.com",
    "aol.com",
    "proton.me", "protonmail.com", "pm.me",
    "gmx.com", "gmx.net", "mail.com",
    "yandex.com", "yandex.ru",
    "zohomail.com",
    "tutanota.com", "tuta.io",
    "hey.com",
    "fastmail.com",
]);

const ALLOWLIST = new Set(
    (process.env.NEXT_PUBLIC_PERSONAL_EMAIL_ALLOWLIST ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
);

// Deliberately simple: something@something.tld, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const required = (message: string) => (value: string) => (value.trim() ? null : message);

export const validateCompany = required(MESSAGES.companyRequired);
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
    const email = value.trim().toLowerCase();
    const domain = email.slice(email.lastIndexOf("@") + 1);
    if (PERSONAL_DOMAINS.has(domain) && !ALLOWLIST.has(email)) return MESSAGES.emailPersonal;
    return null;
};

export const validatePassword = (value: string) => {
    if (!value) return MESSAGES.passwordRequired;
    if (value.length < PASSWORD_MIN) return MESSAGES.passwordShort;
    return null;
};

/** The "you haven't filled this in" messages. While one shows, typing anything clears it. */
const REQUIRED_MESSAGES = new Set<string>([MESSAGES.companyRequired, MESSAGES.emailRequired, MESSAGES.nameRequired, MESSAGES.passwordRequired]);
export const isRequiredMessage = (message: string | null) => !!message && REQUIRED_MESSAGES.has(message);
