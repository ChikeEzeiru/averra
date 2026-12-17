/**
 * Password hashing with PBKDF2-SHA256 through Web Crypto.
 *
 * Better Auth's default (scrypt in JavaScript) uses far more CPU than a Worker on the free plan
 * allows per request. Web Crypto runs natively, so it stays fast. 100,000 iterations is the most
 * Cloudflare Workers accept. Stored as `pbkdf2$<iterations>$<salt b64>$<hash b64>`.
 */

const ITERATIONS = 100_000;
const KEY_BITS = 256;
const encoder = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iterations: number) {
    const key = await crypto.subtle.importKey("raw", encoder.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, KEY_BITS);
    return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derive(password, salt, ITERATIONS);
    return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword({ hash, password }: { hash: string; password: string }) {
    const [scheme, iterations, salt, expected] = hash.split("$");
    if (scheme !== "pbkdf2" || !iterations || !salt || !expected) return false;
    const actual = await derive(password, fromBase64(salt), Number(iterations));
    const wanted = fromBase64(expected);
    if (actual.length !== wanted.length) return false;
    // Constant-time comparison
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= actual[i]! ^ wanted[i]!;
    return diff === 0;
}
