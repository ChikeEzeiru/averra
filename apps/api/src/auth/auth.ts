import { accounts, createDb, sessions, twoFactors, users, verifications } from "@averra/db";
import type { UserRole } from "@averra/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins/email-otp";
import { twoFactor } from "better-auth/plugins/two-factor";
import { PASSWORD_MAX, PASSWORD_MIN } from "../rules";
import { passwordResetCodeEmail, sendEmail, verificationCodeEmail } from "./email";
import type { MailEnv } from "./email";
import { hashPassword, verifyPassword } from "./password";

export type AuthEnv = MailEnv & {
    DATABASE_URL: string;
    BETTER_AUTH_SECRET: string;
    /** The origin people use (the web app), e.g. http://localhost:3000. Auth routes are proxied through it. */
    BETTER_AUTH_URL: string;
    CORS_ORIGINS: string;
};

/** Ten codes like "K7QMX-2BTRA": capitals and digits, without I, O, 0 and 1, which are easy to misread. */
const BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newBackupCodes = () =>
    Array.from({ length: 10 }, () => {
        const code = [...crypto.getRandomValues(new Uint8Array(10))].map((byte) => BACKUP_ALPHABET[byte % 32]).join("");
        return `${code.slice(0, 5)}-${code.slice(5)}`;
    });

/** Workspace details for the account being created. Only our own sign-up and invite routes pass these. */
export type NewMember = { workspaceId: string; username: string; role: UserRole };

/**
 * Better Auth, built per request (a Worker's env arrives with the request).
 *
 * People can't create accounts through Better Auth's own routes: every account belongs to a
 * workspace, so accounts are only made by POST /api/signup and (later) by accepting an invite.
 * Those pass `newMember`; any other attempt to create a user is refused by the hook below.
 */
export function createAuth(env: AuthEnv, newMember?: NewMember) {
    return betterAuth({
        appName: "Averra",
        baseURL: env.BETTER_AUTH_URL,
        basePath: "/api/auth",
        secret: env.BETTER_AUTH_SECRET,
        trustedOrigins: env.CORS_ORIGINS.split(",").map((o) => o.trim()),
        database: drizzleAdapter(createDb(env.DATABASE_URL), {
            provider: "pg",
            schema: { user: users, session: sessions, account: accounts, verification: verifications, twoFactor: twoFactors },
            // Neon's HTTP driver can't hold a transaction open across calls
            transaction: false,
        }),
        user: {
            additionalFields: {
                // Set by the server only (input: false), never from a request body
                workspaceId: { type: "string", input: false, required: false },
                username: { type: "string", input: false, required: false },
                role: { type: "string", input: false, required: false },
            },
        },
        databaseHooks: {
            user: {
                create: {
                    before: async (user) => {
                        if (!newMember) throw new Error("Accounts are created through workspace sign-up or an invite");
                        return { data: { ...user, ...newMember } };
                    },
                },
            },
        },
        emailAndPassword: {
            enabled: true,
            requireEmailVerification: true,
            minPasswordLength: PASSWORD_MIN,
            maxPasswordLength: PASSWORD_MAX,
            password: { hash: hashPassword, verify: verifyPassword },
            revokeSessionsOnPasswordReset: true,
        },
        emailVerification: {
            autoSignInAfterVerification: true,
            // Signing in before verifying sends a fresh code
            sendOnSignIn: true,
        },
        session: {
            expiresIn: 60 * 60 * 24 * 30, // 30 days
            updateAge: 60 * 60 * 24, // refreshed at most daily
        },
        advanced: {
            cookiePrefix: "averra",
        },
        plugins: [
            // The Averra team's second step (see two-step.ts). Defaults: 5 tries per sign-in, 15-minute lock after 10 wrong codes.
            twoFactor({ issuer: "Averra", backupCodeOptions: { customBackupCodesGenerate: newBackupCodes } }),
            emailOTP({
                otpLength: 6,
                expiresIn: 60 * 10,
                allowedAttempts: 5,
                sendVerificationOnSignUp: true,
                // Email verification uses a typed code rather than a link
                overrideDefaultEmailVerification: true,
                // No accounts from "sign in with a code"
                disableSignUp: true,
                async sendVerificationOTP({ email, otp, type }) {
                    if (type === "email-verification") await sendEmail(env, { to: email, ...verificationCodeEmail(otp) });
                    else if (type === "forget-password") await sendEmail(env, { to: email, ...passwordResetCodeEmail(otp) });
                },
            }),
        ],
    });
}

export type Auth = ReturnType<typeof createAuth>;
