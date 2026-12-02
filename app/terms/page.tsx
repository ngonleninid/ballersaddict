import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";
import { INSTAGRAM_DM_URL, WHATSAPP_NUMBER, whatsappUrl } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Terms of use — Ballers Addict",
  description: "The terms for using the Ballers Addict website and ordering from us through WhatsApp or Instagram.",
  openGraph: {
    title: "Terms of use — Ballers Addict",
    description: "How the site works, how orders work, and what's ours.",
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
      <>
        <p>
          Ballers Addict is an independent basketball apparel label from Indonesia. These terms cover this website (the
          &ldquo;site&rdquo;) and any order you place with us after visiting it.
        </p>
        <p>By using the site, you agree to these terms. If you don&rsquo;t agree, please don&rsquo;t use it.</p>
      </>
    ),
  },
  {
    id: "using",
    title: "Using the site",
    body: (
      <>
        <p>You&rsquo;re welcome to browse, share links and screenshot pieces you like for your own use. Please don&rsquo;t:</p>
        <ul>
          <li>try to break or overload the site, or get around its security;</li>
          <li>scrape or bulk-copy the site, its photos or its artwork;</li>
          <li>use our name, logo or prints to sell or promote anything, or to pass yourself off as us.</li>
        </ul>
        <p>We may change, pause or remove any part of the site at any time.</p>
      </>
    ),
  },
  {
    id: "products",
    title: "Products, prices and availability",
    body: (
      <>
        <p>
          Prices are in Indonesian rupiah (Rp). Any shipping cost is confirmed separately when you order.
        </p>
        <p>
          The <Link href="/catalog">catalog</Link> shows illustrated mockups, and the lookbook shows photos. Screens and
          print runs vary, so the colour and placement of a print on the real piece can differ slightly from what you see.
        </p>
        <p>
          A piece being on the site doesn&rsquo;t mean it&rsquo;s in stock. We confirm availability, sizes and the final
          price when you message us. If a price on the site is wrong, we&rsquo;ll tell you the right one before you pay,
          and you can cancel.
        </p>
        <p>
          Size charts are measured with the garment laid flat, in centimetres. Small differences between pieces are normal.
        </p>
      </>
    ),
  },
  {
    id: "orders",
    title: "Ordering and payment",
    body: (
      <>
        <p>
          We don&rsquo;t take orders or payments on the site. <strong>Order on WhatsApp</strong> opens a chat with us
          on {WHATSAPP}, with your order typed in; <strong>Order on Instagram</strong> opens a direct message with {DM}.
          The order happens in that chat.
        </p>
        <p>
          Your order is confirmed once we&rsquo;ve agreed the pieces, sizes, total price and delivery details in that
          conversation and you&rsquo;ve paid the way we agreed. Until then, either of us can cancel.
        </p>
        <p>
          Only pay using the details we send from our official WhatsApp number, {WHATSAPP_NUMBER}, or our Instagram
          account, @ballersaddict. We will never ask you to pay through any other number or account.
        </p>
        <p>
          The delivery method, cost and estimated time are agreed in the chat. We&rsquo;ll pass on tracking details when the
          courier gives them to us.
        </p>
      </>
    ),
  },
  {
    id: "returns",
    title: "Exchanges and returns",
    body: (
      <>
        <p>
          Check the size chart before you order. If something&rsquo;s wrong with what arrives, such as the wrong piece,
          the wrong size or a defect, message us as soon as you receive it, with photos, and we&rsquo;ll work out a fix
          with you.
        </p>
        <p>
          Any exchange or return, and who pays to ship it, is agreed in the chat. Nothing in these terms takes away the
          rights you have under Indonesian consumer protection law.
        </p>
      </>
    ),
  },
  {
    id: "designs",
    title: "Our designs and content",
    body: (
      <p>
        The Ballers Addict name and logo, and the prints, illustrations, mockups, photos and text on the site, belong to
        Ballers Addict or the people who made them for us, and are protected by intellectual property law. You can share
        links and posts, but you can&rsquo;t reproduce, print or sell our designs without our written permission.
      </p>
    ),
  },
  {
    id: "links",
    title: "Other sites",
    body: (
      <p>
        The site links to WhatsApp and Instagram, which Meta runs under their own terms and privacy policies. We
        aren&rsquo;t responsible for other sites or how they handle your data.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Liability",
    body: (
      <>
        <p>
          We work to keep the site accurate and online, but it&rsquo;s provided as it is, with no promise that it will
          always be available or free of errors.
        </p>
        <p>
          As far as the law allows, we aren&rsquo;t liable for losses caused by using the site or by being unable to use
          it. Nothing here limits any liability that Indonesian law doesn&rsquo;t allow us to limit.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We may update these terms when the shop or the law changes. The date at the top shows the latest version. An
        order follows the terms in effect when it was confirmed.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Law and contact",
    body: (
      <>
        <p>
          These terms are governed by the laws of the Republic of Indonesia. If something goes wrong, message us first and
          we&rsquo;ll try to sort it out together.
        </p>
        <p>Questions about these terms? Message us on {WHATSAPP}, or {DM}.</p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      href="/terms"
      title="Terms of use."
      updated={["2026-10-31", "31 October 2026"]}
      summary={[
        "Browse freely, but don't misuse the site or copy our designs.",
        "Every order happens in a chat with us on WhatsApp or Instagram, and it's confirmed once we've agreed the details and you've paid.",
        "Prices are in rupiah. Real pieces can differ slightly in colour from the screen.",
        "Something wrong with your order? Message us with photos and we'll sort it out together.",
      ]}
      sections={SECTIONS}
    />
  );
}
