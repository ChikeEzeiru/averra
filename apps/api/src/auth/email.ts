/**
 * Outgoing email. With RESEND_API_KEY set, mail goes through Resend; without it (local dev),
 * each message is printed to the API's console instead, so codes can be read from the terminal.
 */

export type MailEnv = { RESEND_API_KEY?: string; EMAIL_FROM?: string; SUPPORT_EMAIL?: string };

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

/** To a workspace's admins: someone signing up found their company name taken and asked to join instead. */
export function joinRequestEmail({ name, email, workspace }: { name: string; email: string; workspace: string }) {
    const lines = [
        `${name} (${email}) tried to create an Averra workspace for ${workspace}, found that it already exists, and asked to join it.`,
        "If they work with you, invite them from Setup › Users in Averra. If you don't know them, you can ignore this email.",
    ];
    return { subject: `${name} asked to join ${workspace} on Averra`, text: lines.join("\n\n"), html: layout(lines) };
}

/** An invitation to join a workspace. `link` opens the accept page. */
export function inviteEmail({ inviter, workspace, role, link }: { inviter: string; workspace: string; role: string; link: string }) {
    const intro = `${inviter} has invited you to join the ${workspace} workspace on Averra as ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role}.`;
    const action = "Open this link to choose your username and password. It expires in 7 days.";
    const note = "If you weren't expecting this, you can ignore this email.";
    const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:22px;color:#1c2322;max-width:480px"><p style="margin:0 0 16px">${escape(intro)}</p><p style="margin:0 0 16px">${escape(action)}</p><p style="margin:0 0 24px"><a href="${escape(link)}" style="display:inline-block;background:#1c2322;color:#fff;padding:8px 14px;border-radius:2px;text-decoration:none;font-weight:600">Join ${escape(workspace)}</a></p><p style="margin:0 0 16px;color:#5f6b6a">${escape(note)}</p><p style="margin:24px 0 0;color:#5f6b6a">— Averra</p></div>`;
    return { subject: `Join ${workspace} on Averra`, text: `${intro}\n\n${action}\n\n${link}\n\n${note}`, html };
}

/** Plain paragraphs plus an optional button: the layout for access-request emails. */
function noticeEmail(subject: string, lines: string[], button?: { label: string; link: string }) {
    const buttonHtml = button
        ? `<p style="margin:0 0 24px"><a href="${escape(button.link)}" style="display:inline-block;background:#1c2322;color:#fff;padding:8px 14px;border-radius:2px;text-decoration:none;font-weight:600">${escape(button.label)}</a></p>`
        : "";
    const paragraphs = lines.map((p) => `<p style="margin:0 0 16px;white-space:pre-line">${escape(p)}</p>`).join("");
    const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:22px;color:#1c2322;max-width:480px">${paragraphs}${buttonHtml}<p style="margin:24px 0 0;color:#5f6b6a">— Averra</p></div>`;
    const text = [...lines, ...(button ? [button.link] : [])].join("\n\n");
    return { subject, text, html };
}

/** To the admin who asked for full access. */
export const accessReceivedEmail = (workspace: string, reference: string, link: string) =>
    noticeEmail(
        `We've received ${workspace}'s request for full access`,
        [
            `Thanks for asking for full access for ${workspace} (reference ${reference}).`,
            "The Averra team will check your company's details and reply within 24–48 business hours. Until then you can keep exploring with demo data.",
        ],
        { label: "View request", link },
    );

export const accessInfoNeededEmail = (workspace: string, reference: string, message: string, link: string) =>
    noticeEmail(
        `Averra needs a few more details for ${workspace}`,
        [
            `We're reviewing ${workspace}'s request for full access (reference ${reference}) and need a little more from you:`,
            message,
            "Update your request and we'll pick it up again straight away.",
        ],
        { label: "Update request", link },
    );

export const accessApprovedEmail = (workspace: string, link: string) =>
    noticeEmail(
        `${workspace} is approved on Averra`,
        [
            `Good news: the Averra team has approved ${workspace}.`,
            "Your workspace now has full access. You can invite your managers, sales reps and distributors, and start working with your real data.",
        ],
        { label: "Open Averra", link },
    );

export const accessRejectedEmail = (workspace: string, reference: string, message: string, support?: string) =>
    noticeEmail(`About ${workspace}'s request for full access`, [
        `We've reviewed ${workspace}'s request for full access (reference ${reference}) and can't approve it.`,
        message,
        support
            ? `If you can resolve this, email ${support} with your reference number and the details that fix it.`
            : "If you can resolve this, reply to this email with your reference number and the details that fix it.",
    ]);

/** To a company's admins when one of them lets the Averra team into its setup. */
export const setupAccessStartedEmail = (workspace: string, startedBy: string, expiresAt: Date, link: string) =>
    noticeEmail(
        `Averra can now help set up ${workspace}`,
        [
            `${startedBy} gave the Averra team access to ${workspace}'s setup.`,
            "They can see and prepare your setup data: products, prices, outlets, distributors and people. They can't see orders or payments, or manage your users.",
            `Access ends by itself on ${expiresAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" })}. Any admin can end it sooner from Setup.`,
        ],
        { label: "Open setup", link },
    );

export const setupAccessEndedEmail = (workspace: string, endedBy: string) =>
    noticeEmail(`Averra no longer has access to ${workspace}'s setup`, [
        `${endedBy} ended the Averra team's access to ${workspace}'s setup. Nothing that was already added has been removed.`,
    ]);

/** To an Averra team member when another admin has cleared their two-step sign-in, so they can set it up again. */
export const twoStepResetEmail = (resetBy: string, link: string) =>
    noticeEmail(
        "Your two-step sign-in on Averra was reset",
        [
            `${resetBy} reset two-step sign-in on your Averra account. Your old authenticator codes and backup codes no longer work, and you've been logged out everywhere.`,
            "Log in with your password and you'll be asked to set it up again. Do this soon: until then, your password is all that protects your account.",
            "If you didn't ask for this, tell another Averra admin straight away.",
        ],
        { label: "Log in", link },
    );

/** To an Averra team member when an authenticator app is added to their account. */
export const twoStepOnEmail = () =>
    noticeEmail("Two-step sign-in is on for your Averra account", [
        "An authenticator app was just added to your Averra account. From now on you'll enter a code from it each time you log in.",
        "If this wasn't you, someone knows your password. Tell another Averra admin straight away.",
    ]);
