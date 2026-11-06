import { Column, Row, Section, Text } from "@react-email/components";
import { formatPrice } from "@/lib/money";
import { type ShippingAddress, formatAddress } from "@/features/checkout/types";
import { EmailButton, EmailLayout, emailColors, emailText } from "./layout";

export type OrderEmailProps = {
  number: string;
  customerName: string;
  phone: string;
  items: { title: string; priceMillimes: number }[];
  subtotalMillimes: number;
  shippingMillimes: number;
  totalMillimes: number;
  address: ShippingAddress;
  note?: string | null;
  orderUrl: string;
  /** "customer" thanks the shopper, "shop" alerts the owner about a new order. */
  audience: "customer" | "shop";
};

export function OrderConfirmationEmail(props: OrderEmailProps) {
  const forShop = props.audience === "shop";
  return (
    <EmailLayout
      preview={
        forShop
          ? `Nouvelle commande ${props.number} : ${formatPrice(props.totalMillimes)}`
          : `Commande ${props.number} reçue. Nous vous appelons pour confirmer.`
      }
    >
      <Text style={{ ...emailText, fontSize: "20px", fontFamily: "Georgia, serif" }}>
        {forShop ? "Nouvelle commande !" : "Merci, votre commande est bien reçue."}
      </Text>
      <Text style={emailText}>
        {forShop ? (
          <>
            Commande <strong>{props.number}</strong> de {props.customerName}, tél.{" "}
            <strong>{props.phone}</strong>. Pensez à appeler pour confirmer.
          </>
        ) : (
          <>
            Commande <strong>{props.number}</strong>. Nous allons vous appeler au {props.phone} pour
            confirmer, puis la confier au livreur. Vous payez en espèces à la livraison.
          </>
        )}
      </Text>
      <Section style={{ borderTop: `1px solid ${emailColors.sand}`, padding: "12px 0" }}>
        {props.items.map((item) => (
          <Row key={item.title} style={{ padding: "6px 0" }}>
            <Column style={{ ...emailText, margin: 0 }}>{item.title}</Column>
            <Column align="right" style={{ ...emailText, margin: 0 }}>
              {formatPrice(item.priceMillimes)}
            </Column>
          </Row>
        ))}
      </Section>
      <Section style={{ borderTop: `1px solid ${emailColors.sand}`, padding: "12px 0" }}>
        <Row>
          <Column style={{ ...emailText, margin: 0, color: emailColors.muted }}>Sous-total</Column>
          <Column align="right" style={{ ...emailText, margin: 0 }}>
            {formatPrice(props.subtotalMillimes)}
          </Column>
        </Row>
        <Row>
          <Column style={{ ...emailText, margin: 0, color: emailColors.muted }}>Livraison</Column>
          <Column align="right" style={{ ...emailText, margin: 0 }}>
            {props.shippingMillimes === 0 ? "Offerte" : formatPrice(props.shippingMillimes)}
          </Column>
        </Row>
        <Row>
          <Column style={{ ...emailText, margin: 0, fontWeight: 700 }}>
            À payer à la livraison
          </Column>
          <Column align="right" style={{ ...emailText, margin: 0, fontWeight: 700 }}>
            {formatPrice(props.totalMillimes)}
          </Column>
        </Row>
      </Section>
      <Text style={{ ...emailText, color: emailColors.muted }}>
        Livraison à {props.address.name}, {formatAddress(props.address)}
      </Text>
      {props.note && (
        <Text style={{ ...emailText, color: emailColors.muted }}>Note : {props.note}</Text>
      )}
      <Section style={{ margin: "8px 0 4px" }}>
        <EmailButton href={props.orderUrl}>
          {forShop ? "Ouvrir les commandes" : "Suivre ma commande"}
        </EmailButton>
      </Section>
    </EmailLayout>
  );
}
