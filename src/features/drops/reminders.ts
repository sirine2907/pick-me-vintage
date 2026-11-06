import "server-only";
import { NoticeEmail } from "@/emails/notice-email";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { absoluteUrl } from "@/lib/site";

const LEAD_TIME_MS = 60 * 60 * 1000;

/** Emails everyone who asked to be reminded about a drop opening within the hour. */
export async function sendDueDropReminders(now = new Date()): Promise<number> {
  const due = await db.dropReminder.findMany({
    where: {
      sentAt: null,
      drop: { startsAt: { gt: now, lte: new Date(now.getTime() + LEAD_TIME_MS) } },
    },
    include: { drop: true },
    take: 200,
  });

  let sent = 0;
  for (const reminder of due) {
    // Claim first so overlapping cron runs never double-send.
    const { count } = await db.dropReminder.updateMany({
      where: { id: reminder.id, sentAt: null },
      data: { sentAt: now },
    });
    if (count === 0) continue;
    await sendEmail({
      to: reminder.email,
      subject: `${reminder.drop.title} ouvre dans moins d'une heure`,
      react: NoticeEmail({
        preview: `${reminder.drop.title} ouvre bientôt`,
        heading: `${reminder.drop.title} ouvre bientôt.`,
        body: `${reminder.drop.description} Chaque pièce est unique, mettez une alarme.`,
        ctaLabel: "Voir le drop",
        ctaUrl: absoluteUrl("/drops"),
      }),
    });
    sent++;
  }
  return sent;
}
