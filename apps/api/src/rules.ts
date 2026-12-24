/**
 * Account rules shared by the API (which enforces them) and the web app (which checks them as
 * people type). Plain module: no Worker or React imports, so both sides can load it.
 */

/** Free, personal email providers (lowercase domains). A workspace belongs to a company. */
export const PERSONAL_EMAIL_DOMAINS = new Set([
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

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** True for a personal address that isn't on the comma-separated testing allowlist. */
export function isPersonalEmail(email: string, allowlist = "") {
    const address = normalizeEmail(email);
    const domain = address.slice(address.lastIndexOf("@") + 1);
    const allowed = allowlist
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
    return PERSONAL_EMAIL_DOMAINS.has(domain) && !allowed.includes(address);
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

// ---------------------------------------------------------------------------
// Usernames: the person's full name with no spaces, unique within their workspace (ignoring case).
// ---------------------------------------------------------------------------

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 32;
const USERNAME_PATTERN = /^[\p{L}\p{N}._-]+$/u;

/** "Ada  Okafor-Bello" → "AdaOkafor-Bello". Keeps letters (accents included), digits, . _ - */
export function usernameFromName(name: string) {
    return name
        .normalize("NFC")
        .replace(/[^\p{L}\p{N}._-]/gu, "")
        .slice(0, USERNAME_MAX);
}

/** Returns an error message, or null when the username is acceptable. Uniqueness is checked separately. */
export function usernameProblem(username: string): string | null {
    if (!username) return "You've not entered a username";
    if (/\s/.test(username)) return "Usernames can't contain spaces";
    if (!USERNAME_PATTERN.test(username)) return "Use letters, numbers, dots, dashes or underscores";
    if (username.length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters`;
    if (username.length > USERNAME_MAX) return `Use at most ${USERNAME_MAX} characters`;
    return null;
}

export const USERNAME_TAKEN = "This username is already taken in your workspace";

// ---------------------------------------------------------------------------
// Workspace handles: typed alongside a username to sign in, e.g. "lafarge".
// ---------------------------------------------------------------------------

/** "Lafarge Africa Plc." → "lafarge-africa-plc" */
export function slugFromCompany(company: string) {
    const slug = company
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40)
        .replace(/-+$/g, "");
    return slug || "workspace";
}

export const normalizeSlug = (slug: string) => slug.trim().toLowerCase();

// ---------------------------------------------------------------------------
// Roles and invitations
// ---------------------------------------------------------------------------

export const ROLES = ["admin", "manager", "sales_rep", "distributor"] as const;
export type Role = (typeof ROLES)[number];

/** The roles a workspace can give: Distributor only when it sells through distributors. */
export const rolesFor = (distributorsEnabled: boolean): readonly Role[] => (distributorsEnabled ? ROLES : ROLES.filter((role) => role !== "distributor"));

export const ROLE_LABELS: Record<Role, string> = {
    admin: "Admin",
    manager: "Manager",
    sales_rep: "Sales rep",
    distributor: "Distributor",
};

/** Reps often have no company address, so they can be invited on a personal one. Everyone else needs a work email. */
export const allowsPersonalEmail = (role: Role) => role === "sales_rep";

/**
 * Before the Averra team approves a workspace, only its first admin and one other admin they
 * invite can use it. Everyone else is invited once the workspace is live.
 */
export const SANDBOX_MEMBER_LIMIT = 2;
export const SANDBOX_ROLES: readonly Role[] = ["admin"];

/** Roles on Averra's own team. Only admins can invite people, help companies with setup or reset a teammate's two-step sign-in. */
export const STAFF_ROLES: readonly Role[] = ["admin", "manager"];

/** How long an invite link works. */
export const INVITE_DAYS = 7;

// ---------------------------------------------------------------------------
// Full access: a sandbox workspace asks the Averra team to approve it
// ---------------------------------------------------------------------------

export const INDUSTRIES = [
    "FMCG",
    "Food and beverages",
    "Pharmaceuticals",
    "Manufacturing",
    "Agriculture",
    "Building materials",
    "Personal care",
    "Electronics",
    "Other",
] as const;

/**
 * CAC numbers: RC (companies), BN (business names) or IT (incorporated trustees), then digits.
 * Returns the tidy form ("rc 123456" → "RC123456"; plain digits are taken as RC), or null.
 */
export function normalizeRcNumber(input: string) {
    const match = /^(RC|BN|IT)?[\s-]*(\d{4,8})$/i.exec(input.trim());
    if (!match) return null;
    return `${(match[1] ?? "RC").toUpperCase()}${match[2]}`;
}

/** "cedarvale.com" or "https://www.cedarvale.com/" → "cedarvale.com"; null when it isn't a web address. */
export function normalizeWebsite(input: string) {
    const value = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
    if (!value) return "";
    if (value.length > 200) return null;
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/.test(value) ? value : null;
}

/** What the Averra team checks before approving. All must be ticked to approve. */
export const REVIEW_CHECKLIST = [
    { key: "identity", label: "Company identity confirmed" },
    { key: "registration", label: "Registration details checked on the CAC portal" },
    { key: "presence", label: "Business presence reviewed (website, address, social pages)" },
    { key: "authority", label: "Administrator's authority established" },
] as const;

export type AccessRequestStatus = "submitted" | "needs_info" | "approved" | "rejected";

/** "VR-000124" */
export const requestReference = (number: number) => `VR-${String(number).padStart(6, "0")}`;
