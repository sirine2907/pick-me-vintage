import "server-only";
import { render, toPlainText } from "@react-email/render";
import type { ReactElement } from "react";

export type EmailMessage = {
  to: string;
  subject: string;
  react: ReactElement;
};

/**
 * Sends transactional email. In development (EMAIL_PROVIDER=console) the
 * message is logged to the terminal instead, including any links, so magic
 * links and order confirmations can be followed locally.
 */
export async function sendEmail({ to, subject, react }: EmailMessage): Promise<void> {
  const html = await render(react);
  const text = toPlainText(html);
  const from = process.env.EMAIL_FROM ?? "Pick Me Vintage <onboarding@resend.dev>";

  if ((process.env.EMAIL_PROVIDER ?? "console") === "console") {
    console.info(
      [
        "",
        "──────────────── email (console transport) ────────────────",
        `From:    ${from}`,
        `To:      ${to}`,
        `Subject: ${subject}`,
        "",
        text,
        "───────────────────────────────────────────────────────────",
        "",
      ].join("\n"),
    );
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("EMAIL_PROVIDER=resend requires RESEND_API_KEY");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html, text }),
  });
  if (!res.ok) {
    throw new Error(`Email provider responded ${res.status}: ${await res.text()}`);
  }
}
