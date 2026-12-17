/**
 * Outgoing email. With RESEND_API_KEY set, mail goes through Resend; without it (local dev),
 * each message is printed to the API's console instead, so codes can be read from the terminal.
 */

export type MailEnv = { RESEND_API_KEY?: string; EMAIL_FROM?: string };

type Message = { to: string; subject: string; text: string; html: string };

export async function sendEmail(env: MailEnv, message: Message) {
    if (!env.RESEND_API_KEY) {
        console.log(`\n✉️  [dev email] to ${message.to}\n   ${message.subject}\n\n${message.text}\n`);
        return;
    }
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.EMAIL_FROM ?? "Averra <onboarding@resend.dev>", ...message }),
    });
    if (!response.ok) throw new Error(`Email failed (${response.status}): ${await response.text()}`);
}

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A plain, readable layout until the designed templates exist. */
function layout(before: string[], code?: string, after: string[] = []) {
    const paragraphs = (lines: string[]) => lines.map((p) => `<p style="margin:0 0 16px">${escape(p)}</p>`).join("");
    const codeBlock = code
        ? `<p style="margin:0 0 16px;font-size:28px;font-weight:600;letter-spacing:6px;font-family:ui-monospace,Menlo,monospace">${escape(code)}</p>`
        : "";
    return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:22px;color:#1c2322;max-width:480px">${paragraphs(before)}${codeBlock}${paragraphs(after)}<p style="margin:24px 0 0;color:#5f6b6a">— Averra</p></div>`;
}

/** An email built around a one-time code: intro, the code, then a note. */
function codeEmail(subject: string, intro: string, code: string, note: string) {
    return { subject, text: `${intro}\n\n${code}\n\n${note}`, html: layout([intro], code, [note]) };
}

export const verificationCodeEmail = (code: string) =>
    codeEmail(
        `${code} is your Averra verification code`,
        "Use this code to confirm your email address on Averra. It expires in 10 minutes.",
        code,
        "If you didn't try to sign up, you can ignore this email.",
    );

export const passwordResetCodeEmail = (code: string) =>
    codeEmail(
        `${code} is your Averra password reset code`,
        "Use this code to reset your Averra password. It expires in 10 minutes.",
        code,
        "If you didn't ask to reset your password, you can ignore this email.",
    );

/** Sent when someone tries to sign up with an address that already has an account. */
export function alreadyRegisteredEmail(workspaceName: string) {
    const lines = [
        `Someone tried to create an Averra workspace with this email address, but it already belongs to the ${workspaceName} workspace.`,
        "If that was you, log in instead, or reset your password if you've forgotten it. If it wasn't you, you can ignore this email.",
    ];
    return { subject: "You already have an Averra account", text: lines.join("\n\n"), html: layout(lines) };
}

/** An invitation to join a workspace. `link` opens the accept page. */
export function inviteEmail({ inviter, workspace, role, link }: { inviter: string; workspace: string; role: string; link: string }) {
    const intro = `${inviter} has invited you to join the ${workspace} workspace on Averra as ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role}.`;
    const action = "Open this link to choose your username and password. It expires in 7 days.";
    const note = "If you weren't expecting this, you can ignore this email.";
    const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:22px;color:#1c2322;max-width:480px"><p style="margin:0 0 16px">${escape(intro)}</p><p style="margin:0 0 16px">${escape(action)}</p><p style="margin:0 0 24px"><a href="${escape(link)}" style="display:inline-block;background:#1c2322;color:#fff;padding:8px 14px;border-radius:2px;text-decoration:none;font-weight:600">Join ${escape(workspace)}</a></p><p style="margin:0 0 16px;color:#5f6b6a">${escape(note)}</p><p style="margin:24px 0 0;color:#5f6b6a">— Averra</p></div>`;
    return { subject: `Join ${workspace} on Averra`, text: `${intro}\n\n${action}\n\n${link}\n\n${note}`, html };
}
