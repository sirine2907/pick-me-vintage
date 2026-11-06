import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { EmailConfig } from "next-auth/providers/email";
import Google from "next-auth/providers/google";
import type { Provider } from "next-auth/providers";
import { z } from "zod";
import { MagicLinkEmail } from "@/emails/magic-link-email";
import type { Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { verifyPassword } from "@/lib/password";
import { site } from "@/lib/site";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
  }
  interface User {
    role?: Role;
  }
}

const magicLink: EmailConfig = {
  id: "email",
  type: "email",
  name: "Email",
  maxAge: 24 * 60 * 60,
  normalizeIdentifier: (identifier) => identifier.trim().toLowerCase(),
  async sendVerificationRequest({ identifier, url }) {
    await sendEmail({
      to: identifier,
      subject: `Votre lien de connexion ${site.name}`,
      react: MagicLinkEmail({ url }),
    });
  },
};

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().min(1).max(200),
});

/** Email + password, only for admins (customers never get a password). */
const password = Credentials({
  id: "password",
  credentials: { email: {}, password: {} },
  async authorize(input) {
    const parsed = credentialsSchema.safeParse(input);
    if (!parsed.success) return null;
    const user = await db.user.findUnique({ where: { email: parsed.data.email } });
    if (!user?.passwordHash || user.role !== "ADMIN") return null;
    if (!(await verifyPassword(parsed.data.password, user.passwordHash))) return null;
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  },
});

const providers: Provider[] = [password, magicLink];

// Google sign-in is enabled only when credentials are configured.
export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
if (googleEnabled) providers.push(Google);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  // Password sign-in only works with JWT sessions. The role is copied into the
  // token at sign-in, and requireAdmin() checks it against the database again.
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  providers,
  pages: {
    signIn: "/signin",
    verifyRequest: "/signin/check-email",
    error: "/signin",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "CUSTOMER";
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = (token.role as Role | undefined) ?? "CUSTOMER";
      return session;
    },
  },
  trustHost: true,
});
