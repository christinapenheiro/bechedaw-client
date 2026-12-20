import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and conditions for using Bechedaw.com, a community marketplace for buying and selling pre-owned goods.",
};

const SECTIONS = [
  {
    title: "1. Acceptance of these terms",
    body: "By accessing or using Bechedaw.com, you agree to these Terms & Conditions. If you do not agree, please do not use the platform. We may update these terms as the platform evolves and will publish the latest version on this page.",
  },
  {
    title: "2. Accounts and eligibility",
    body: "You must provide accurate registration information and keep your password secure. Accounts may be registered as a Buyer (user) or a Seller. Seller accounts begin in a pending state and cannot publish listings until approved by an administrator. You are responsible for all activity that happens under your account.",
  },
  {
    title: "3. Buying and selling pre-owned goods",
    body: "Listings are created by sellers and must accurately describe the item, its condition, and its price in Bangladeshi Taka (BDT). Sellers may only list items they lawfully own and may sell. Listings are subject to review before they become publicly visible. Prohibited, stolen, counterfeit, hazardous, or illegal items are not permitted.",
  },
  {
    title: "4. Prices, payments, and orders",
    body: "All prices on Bechedaw.com are displayed in BDT. Orders are created only after the platform has verified a successful payment from the buyer. During checkout, a single item may be reserved for a limited period; if payment is not completed, the reservation expires and the listing becomes available again. Platform commission for sellers is set at 0% during the launch period.",
  },
  {
    title: "5. Delivery, completion, and refunds",
    body: "After payment is verified, the seller is responsible for shipping the item as described. An order becomes completed once both the buyer and the seller confirm delivery, at which point the order is final. Refund requests and disputes are reviewed by platform administrators in line with the order and payment records.",
  },
  {
    title: "6. Acceptable use",
    body: "You agree not to misuse the platform, including by attempting to access other users' accounts or data, posting misleading content, manipulating prices or reviews, or interfering with the security or normal operation of the service.",
  },
  {
    title: "7. Account suspension and termination",
    body: "We may suspend, restrict, or ban accounts that violate these terms or applicable law. Where an account is suspended or banned, access to protected platform features may be withdrawn immediately.",
  },
  {
    title: "8. Contact",
    body: "Questions about these terms? Reach us through the Contact page or email support@bechedaw.com.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <header className="space-y-3 border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Legal
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm text-muted">
          These terms govern your use of Bechedaw.com. Please read them carefully before using the platform.
        </p>
      </header>

      <div className="mt-8 space-y-7">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-bold text-foreground">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
