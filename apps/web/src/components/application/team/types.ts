import type { Role } from "@averra/api/rules";

/** GET /api/team */
export type Team = {
    members: { id: string; name: string; email: string; username: string; role: Role; joinedAt: string }[];
    invites: { id: string; name: string; email: string; role: Role; expiresAt: string; sentAt: string; expired: boolean }[];
    me: { id: string; isAdmin: boolean };
    sandbox: boolean;
    canInvite: boolean;
    /** Seats left before approval; null once the workspace is live. */
    seatsLeft: number | null;
    roles: Role[];
};
