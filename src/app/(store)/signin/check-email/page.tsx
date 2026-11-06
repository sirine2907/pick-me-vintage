import { MailOpenIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Vérifiez vos emails", robots: { index: false } };

export default function CheckEmailPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-16 text-center sm:px-6">
      <MailOpenIcon className="mx-auto size-12 text-terracotta-deep" aria-hidden="true" />
      <h1 className="mt-6 text-4xl">Regardez vos emails</h1>
      <p className="mt-3 text-muted-foreground">
        On vous a envoyé un lien de connexion. Il marche une fois et expire dans 24 heures. Vous ne
        le trouvez pas ? Regardez dans les spams ou l&apos;onglet Promotions.
      </p>
      <Link href="/signin" className="link-hand mt-8 inline-block text-sm">
        Utiliser un autre email
      </Link>
    </div>
  );
}
