import type { Role } from "@averra/api/rules";

export type TeamMember = {
    id: string;
    name: string;
    email: string;
    username: string;
    role: Role;
    joinedAt: string;
    /** Whether two-step sign-in is set up. Null outside the Averra team, who are the only ones to use it. */
    twoStep: boolean | null;
};

/** GET /api/team */
export type Team = {
    members: TeamMember[];
    invites: { id: string; name: string; email: string; role: Role; expiresAt: string; sentAt: string; expired: boolean }[];
    me: { id: string; isAdmin: boolean };
    sandbox: boolean;
    canInvite: boolean;
    /** Seats left before approval; null once the workspace is live. */
    seatsLeft: number | null;
    roles: Role[];
    distributorsEnabled: boolean;
};
