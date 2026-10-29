import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export const emailColors = {
  cream: "#F5EFE6",
  sand: "#E8DCCB",
  rose: "#C99A9A",
  terracotta: "#9E4E2B",
  ink: "#2B2522",
  muted: "#6B5F58",
};

export const emailText = {
  color: emailColors.ink,
  fontSize: "15px",
  lineHeight: "24px",
  margin: "0 0 16px",
};

export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: emailColors.cream,
          fontFamily: "'DM Sans', 'Helvetica Neue', Arial, sans-serif",
          padding: "32px 0",
        }}
      >
        <Container
          style={{
            backgroundColor: "#FBF8F3",
            borderRadius: "20px",
            maxWidth: "520px",
            padding: "36px 32px",
          }}
        >
          <Text
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: "26px",
              color: emailColors.ink,
              margin: "0 0 24px",
            }}
          >
            Second Bloom<span style={{ color: emailColors.terracotta }}>.</span>
          </Text>
          {children}
          <Hr style={{ borderColor: emailColors.sand, margin: "28px 0 16px" }} />
          <Section>
            <Text style={{ ...emailText, color: emailColors.muted, fontSize: "12px", margin: 0 }}>
              Second Bloom · Curated vintage, one of a kind. You are receiving this because of
              activity on your account.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      style={{
        backgroundColor: emailColors.ink,
        borderRadius: "999px",
        color: emailColors.cream,
        display: "inline-block",
        fontSize: "15px",
        fontWeight: 600,
        padding: "12px 24px",
        textDecoration: "none",
      }}
    >
      {children}
    </a>
  );
}
