import { Section, Text } from "@react-email/components";
import { EmailButton, EmailLayout, emailText } from "./layout";

/** Short announcement email: drop reminders and "something similar landed" alerts. */
export function NoticeEmail({
  preview,
  heading,
  body,
  ctaLabel,
  ctaUrl,
}: {
  preview: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
}) {
  return (
    <EmailLayout preview={preview}>
      <Text style={{ ...emailText, fontSize: "20px", fontFamily: "Georgia, serif" }}>
        {heading}
      </Text>
      <Text style={emailText}>{body}</Text>
      <Section style={{ margin: "8px 0 4px" }}>
        <EmailButton href={ctaUrl}>{ctaLabel}</EmailButton>
      </Section>
    </EmailLayout>
  );
}
