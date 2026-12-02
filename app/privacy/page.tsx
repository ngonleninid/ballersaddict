import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";
import { INSTAGRAM_DM_URL, WHATSAPP_NUMBER, whatsappUrl } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy policy — Ballers Addict",
  description: "What personal data Ballers Addict handles on its website and in WhatsApp and Instagram orders, and what we do with it.",
  openGraph: {
    title: "Privacy policy — Ballers Addict",
    description: "No cookies, no trackers. Here's what we do with your order details.",
    type: "website",
  },
};

const WHATSAPP = <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">WhatsApp at {WHATSAPP_NUMBER}</a>;
const DM = <a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer">@ballersaddict on Instagram</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "about",
    title: "Who we are",
    body: (
      <p>
        Ballers Addict (&ldquo;we&rdquo;) is an independent basketball apparel label from Indonesia. This policy explains
        what personal data we handle when you visit this website or order from us through WhatsApp or Instagram, and what we do with
        it. We handle it in line with Indonesia&rsquo;s Personal Data Protection Law (Law No. 27 of 2022, the
        &ldquo;PDP Law&rdquo;).
      </p>
    ),
  },
  {
    id: "website",
    title: "What the website collects",
    body: (
      <p>
        Very little. The site has no accounts, sign-up forms, newsletter or checkout. It doesn&rsquo;t use cookies,
        analytics, ad trackers or pixels, and it doesn&rsquo;t save anything in your browser. Fonts and images come from
        the site itself, so loading a page doesn&rsquo;t contact Google, Meta or any other third party.
      </p>
    ),
  },
  {
    id: "orders",
    title: "When you order or message us",
    body: (
      <>
        <p>
          Orders happen in chats with us on WhatsApp ({WHATSAPP_NUMBER}) or Instagram (@ballersaddict). When you message
          us, we see your phone number, WhatsApp name and profile photo, or your Instagram username and profile, and
          whatever you send. To complete an order, we usually ask for:
        </p>
        <ul>
          <li>your name and phone number;</li>
          <li>your delivery address;</li>
          <li>the pieces and sizes you want;</li>
          <li>proof of payment, such as a transfer receipt.</li>
        </ul>
        <p>
          We use these details only to confirm, ship and support your order, answer your questions and keep the records the
          law requires. We don&rsquo;t use them for advertising, and we never sell them.
        </p>
        <p>
          WhatsApp and Instagram are run by Meta, which handles your messages under the{" "}
          <a href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">WhatsApp Privacy Policy</a>{" "}
          and the{" "}
          <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">Meta Privacy Policy</a>.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <p>Only the people who need it to get your order to you:</p>
        <ul>
          <li>couriers, who get your name, phone number and address to deliver your parcel;</li>
          <li>authorities, if the law requires us to share it.</li>
        </ul>
        <p>
          Your bank or payment app handles your payment under its own terms. We only see what we need to confirm it.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>
        We keep order details for as long as we need them to deliver and support your order, and after that only as long
        as tax and accounting rules require. Messages stay in WhatsApp or Instagram until you or we delete them.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Under the PDP Law, you can ask us to:</p>
        <ul>
          <li>tell you what personal data we hold about you, and give you a copy;</li>
          <li>correct or update it;</li>
          <li>delete it, or stop using it, unless the law requires us to keep it;</li>
          <li>stop using it based on consent you gave us earlier.</li>
        </ul>
        <p>
          Send your request to us on {WHATSAPP}, or {DM}. We&rsquo;ll answer within the time the PDP Law sets. If you&rsquo;re not happy with our
          answer, you can complain to the Indonesian authority responsible for personal data protection.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Keeping it safe",
    body: (
      <p>
        Only the people who handle orders at Ballers Addict can see your order details, and we take reasonable care to
        keep our accounts secure. No way of sending or storing data is perfectly safe, so please don&rsquo;t send us more
        than an order needs. We will never ask for your passwords, PINs or one-time codes.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        The site isn&rsquo;t aimed at children. If you&rsquo;re under 18, please ask a parent or guardian to place the
        order with you.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        If what we collect or how we use it changes, for example if we add analytics or an online checkout, we&rsquo;ll
        update this policy first and change the date at the top.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions or requests about your data? Message us on {WHATSAPP}, or {DM}.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      href="/privacy"
      title="Privacy policy."
      updated={["2026-10-31", "31 October 2026"]}
      summary={[
        "The site has no accounts, forms, cookies, analytics or ad trackers.",
        "When you order through WhatsApp or Instagram, we use your details only to sell, ship and support your order.",
        "You can ask us to see, fix or delete your data at any time.",
      ]}
      sections={SECTIONS}
    />
  );
}
