import { Column, Row, Section, Text } from "@react-email/components";
import { EmailButton, EmailLayout, emailColors, emailText } from "./layout";

export type OrderEmailProps = {
  number: string;
  items: { title: string; priceCents: number }[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  address?: {
    name: string;
    line1: string;
    line2?: string | null;
    city: string;
    postalCode: string;
    country: string;
  } | null;
  orderUrl: string;
};

const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export function OrderConfirmationEmail(props: OrderEmailProps) {
  return (
    <EmailLayout preview={`Order ${props.number} is confirmed. Your pieces are being wrapped.`}>
      <Text style={{ ...emailText, fontSize: "20px", fontFamily: "Georgia, serif" }}>
        Thank you, it&apos;s all yours.
      </Text>
      <Text style={emailText}>
        Order <strong>{props.number}</strong> is confirmed. We&apos;ll wrap your pieces in tissue
        and send tracking within 2–3 days.
      </Text>
      <Section style={{ borderTop: `1px solid ${emailColors.sand}`, padding: "12px 0" }}>
        {props.items.map((item) => (
          <Row key={item.title} style={{ padding: "6px 0" }}>
            <Column style={{ ...emailText, margin: 0 }}>{item.title}</Column>
            <Column align="right" style={{ ...emailText, margin: 0 }}>
              {money(item.priceCents)}
            </Column>
          </Row>
        ))}
      </Section>
      <Section style={{ borderTop: `1px solid ${emailColors.sand}`, padding: "12px 0" }}>
        <Row>
          <Column style={{ ...emailText, margin: 0, color: emailColors.muted }}>Subtotal</Column>
          <Column align="right" style={{ ...emailText, margin: 0 }}>
            {money(props.subtotalCents)}
          </Column>
        </Row>
        <Row>
          <Column style={{ ...emailText, margin: 0, color: emailColors.muted }}>Shipping</Column>
          <Column align="right" style={{ ...emailText, margin: 0 }}>
            {props.shippingCents === 0 ? "Free" : money(props.shippingCents)}
          </Column>
        </Row>
        <Row>
          <Column style={{ ...emailText, margin: 0, fontWeight: 700 }}>Total</Column>
          <Column align="right" style={{ ...emailText, margin: 0, fontWeight: 700 }}>
            {money(props.totalCents)}
          </Column>
        </Row>
      </Section>
      {props.address && (
        <Text style={{ ...emailText, color: emailColors.muted }}>
          Shipping to {props.address.name}, {props.address.line1}
          {props.address.line2 ? `, ${props.address.line2}` : ""}, {props.address.city}{" "}
          {props.address.postalCode}, {props.address.country}
        </Text>
      )}
      <Section style={{ margin: "8px 0 4px" }}>
        <EmailButton href={props.orderUrl}>View your order</EmailButton>
      </Section>
    </EmailLayout>
  );
}
