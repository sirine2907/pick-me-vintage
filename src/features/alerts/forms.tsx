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
      buttonLabel="Me prévenir"
      inputLabel="Email pour être prévenu·e"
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
      buttonLabel="Me le rappeler"
      inputLabel="Email pour le rappel"
    />
  );
}
