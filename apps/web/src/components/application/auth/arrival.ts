/**
 * Set by the auth shell just before it opens the app, so the app's first paint fades in around the
 * panel the hand-off left in place. Cleared by the app once it's read (a plain module, so the server
 * layout gets the real string; importing it from the "use client" shell would give a client reference).
 */
export const ARRIVE_COOKIE = "averra-arrive";
