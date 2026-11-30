import "server-only";

export interface SupportEmailPayload {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  ticketId: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendSupportNotificationEmail(
  payload: SupportEmailPayload
): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false };
  }

  const toEmail =
    process.env.SUPPORT_NOTIFICATION_EMAIL?.trim() || "abdigashahun0@gmail.com";
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Boriif Support <onboarding@resend.dev>";

  const safeName = escapeHtml(payload.senderName);
  const safeEmail = escapeHtml(payload.senderEmail);
  const safeSubject = escapeHtml(payload.subject);
  const safeMessage = escapeHtml(payload.message).replace(/\n/g, "<br />");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: payload.senderEmail,
        subject: `[Boriif Support] ${payload.subject}`,
        html: `
          <div style="font-family: sans-serif; line-height: 1.6; color: #1b1917;">
            <h2>New Boriif Support Message</h2>
            <p><strong>Ticket ID:</strong> ${escapeHtml(payload.ticketId)}</p>
            <p><strong>From:</strong> ${safeName} (${safeEmail})</p>
            <p><strong>Subject:</strong> ${safeSubject}</p>
            <hr />
            <p>${safeMessage}</p>
          </div>
        `,
      }),
    });

    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}
