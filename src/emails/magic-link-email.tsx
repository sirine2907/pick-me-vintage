import { Section, Text } from "@react-email/components";
import { EmailButton, EmailLayout, emailText } from "./layout";

export function MagicLinkEmail({ url }: { url: string }) {
  return (
    <EmailLayout preview="Votre lien de connexion Pick Me Vintage">
      <Text style={emailText}>Bonjour,</Text>
      <Text style={emailText}>
        Appuyez sur le bouton pour vous connecter. Le lien ne marche qu&apos;une fois et expire dans
        24 heures.
      </Text>
      <Section style={{ margin: "8px 0 20px" }}>
        <EmailButton href={url}>Me connecter</EmailButton>
      </Section>
      <Text style={{ ...emailText, fontSize: "13px" }}>
        Vous n&apos;avez rien demandé ? Ignorez simplement cet email.
      </Text>
    </EmailLayout>
  );
}
