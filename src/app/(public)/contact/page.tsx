import type { Metadata } from "next";
import { Clock, Mail, MapPin } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the Bechedaw.com support team about listings, orders, or your account.",
};

const CONTACT_DETAILS = [
  {
    icon: Mail,
    label: "Email",
    value: "support@bechedaw.com",
    href: "mailto:support@bechedaw.com",
  },
  {
    icon: MapPin,
    label: "Location",
    value: "Dhaka, Bangladesh",
  },
  {
    icon: Clock,
    label: "Response time",
    value: "Usually within 1–2 business days",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Contact Us
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              We&apos;d love to hear from you.
            </h1>
            <p className="text-base leading-relaxed text-stone-600">
              Questions about a listing, an order, or your account? Send us a
              message and our support team will get back to you by email.
            </p>
          </div>

          <ul className="space-y-4">
            {CONTACT_DETAILS.map((detail) => (
              <li
                key={detail.label}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <detail.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {detail.label}
                  </p>
                  {detail.href ? (
                    <a
                      href={detail.href}
                      className="text-sm font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {detail.value}
                    </a>
                  ) : (
                    <p className="text-sm font-semibold text-foreground">{detail.value}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <p className="text-xs leading-relaxed text-muted">
            For urgent safety or fraud concerns, please include the listing or
            order reference in your message so we can investigate quickly.
          </p>
        </div>

        <ContactForm />
      </div>
    </div>
  );
}
