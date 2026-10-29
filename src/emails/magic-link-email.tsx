import { Section, Text } from "@react-email/components";
import { EmailButton, EmailLayout, emailText } from "./layout";

export function MagicLinkEmail({ url }: { url: string }) {
  return (
    <EmailLayout preview="Your sign-in link for Second Bloom">
      <Text style={emailText}>Hello again,</Text>
      <Text style={emailText}>
        Tap the button below to sign in. The link works once and expires in 24 hours.
      </Text>
      <Section style={{ margin: "8px 0 20px" }}>
        <EmailButton href={url}>Sign in to Second Bloom</EmailButton>
      </Section>
      <Text style={{ ...emailText, fontSize: "13px" }}>
        Didn&apos;t ask for this? You can safely ignore this email.
      </Text>
    </EmailLayout>
  );
}
