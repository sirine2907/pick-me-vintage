"use client";

import { createDropReminder, createStockAlert } from "./actions";
import { EmailSignupForm } from "./email-signup-form";

export function StockAlertForm({
  productId,
  defaultEmail,
}: {
  productId: string;
  defaultEmail?: string;
}) {
  return (
    <EmailSignupForm
      action={(email) => createStockAlert({ productId, email })}
      defaultEmail={defaultEmail}
      buttonLabel="Notify me"
      inputLabel="Email for similar-item alerts"
    />
  );
}

export function DropReminderForm({
  dropId,
  defaultEmail,
}: {
  dropId: string;
  defaultEmail?: string;
}) {
  return (
    <EmailSignupForm
      action={(email) => createDropReminder({ dropId, email })}
      defaultEmail={defaultEmail}
      buttonLabel="Remind me"
      inputLabel="Email for a drop reminder"
    />
  );
}
