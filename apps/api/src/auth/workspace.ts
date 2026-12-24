import { and, eq, invitations, isNull, notExists, users, workspaces } from "@averra/db";
import { Hono } from "hono";
import { signedIn } from "./access";
import { fail, readBody } from "./http";
import type { AccountEnv } from "./http";

export const workspaceRoutes = new Hono<AccountEnv>()
    /**
     * Turn distributors on or off for the workspace. Admins only. Nothing is deleted when it goes off, but it
     * can't go off while someone has (or is invited to) the Distributor role, or they'd keep a role that no longer exists.
     */
    .post("/api/workspace/settings", async (c) => {
        const me = await signedIn(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (me.user.role !== "admin") return fail(c, 403, "not_admin", "Only workspace admins can change this");

        const { distributorsEnabled } = await readBody(c);
        if (typeof distributorsEnabled !== "boolean") return fail(c, 400, "setting_invalid", "Choose on or off");

        const distributors = me.db
            .select({ id: users.id })
            .from(users)
            .where(and(eq(users.workspaceId, workspaces.id), eq(users.role, "distributor")));
        // Expired invites count too: they can still be resent
        const invited = me.db
            .select({ id: invitations.id })
            .from(invitations)
            .where(
                and(
                    eq(invitations.workspaceId, workspaces.id),
                    eq(invitations.role, "distributor"),
                    isNull(invitations.acceptedAt),
                    isNull(invitations.revokedAt),
                ),
            );
        // Checked in the same statement as the change, so someone invited a moment ago isn't missed
        const saved = await me.db
            .update(workspaces)
            .set({ distributorsEnabled })
            .where(and(eq(workspaces.id, me.workspace.id), distributorsEnabled ? undefined : and(notExists(distributors), notExists(invited))))
            .returning({ id: workspaces.id });
        if (saved.length === 0) {
            const [member] = await me.db
                .select({ id: users.id })
                .from(users)
                .where(and(eq(users.workspaceId, me.workspace.id), eq(users.role, "distributor")))
                .limit(1);
            return member
                ? fail(c, 409, "distributors_in_use", "You can't turn this off while someone in your workspace has the Distributor role")
                : fail(c, 409, "distributors_invited", "Cancel your open distributor invites in Users first, then turn this off");
        }
        return c.json({ ok: true, distributorsEnabled });
    });
