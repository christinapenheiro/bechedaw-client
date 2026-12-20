import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Bechedaw.com, a community marketplace for buying and selling pre-owned goods across Bangladesh.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <header className="max-w-3xl space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          About Bechedaw.com
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          A community marketplace built for trust.
        </h1>
        <p className="text-base leading-relaxed text-stone-600 sm:text-lg">
          Bechedaw.com makes it easy for people across Bangladesh to buy and
          sell quality pre-owned goods. We bring discovery, communication, and
          secure BDT payments into one simple, community-first platform.
        </p>
      </header>

      <section className="mt-12 grid gap-5 md:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "Safety by design",
            text: "Sellers are reviewed before they can publish listings. Payments are verified on the server before an order is created, and every order has a clear, documented lifecycle.",
          },
          {
            icon: HeartHandshake,
            title: "Community first",
            text: "We believe great things deserve more than one owner. Buying pre-owned reduces waste and keeps value circulating within local communities.",
          },
          {
            icon: Sparkles,
            title: "Simple and honest",
            text: "No hidden fees or confusing rules. Prices are always shown in Bangladeshi Taka (BDT), and our launch commission for sellers is 0%.",
          },
        ].map((value) => (
          <article
            key={value.title}
            className="rounded-3xl border border-border bg-card p-6 shadow-sm"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <value.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-bold text-foreground">{value.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{value.text}</p>
          </article>
        ))}
      </section>

      <section className="mt-12 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          How buying works on Bechedaw.com
        </h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Find it",
              text: "Browse listings by category, condition, location, or price to discover something you love.",
            },
            {
              title: "Reserve it",
              text: "Start checkout and the item is locked for you for 15 minutes while payment is completed.",
            },
            {
              title: "Pay securely",
              text: "Pay in BDT through our payment partner. An order is created only after the payment is verified.",
            },
            {
              title: "Receive & confirm",
              text: "The seller ships the item, you confirm delivery, and the order is marked completed once both sides confirm.",
            },
          ].map((item, index) => (
            <li key={item.title}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-card-muted text-sm font-bold text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-foreground">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-3xl bg-stone-950 p-8 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold">Ready to join the community?</h2>
          <p className="mt-1 text-sm text-stone-400">
            Create a free buyer account, or apply as a seller to start listing.
          </p>
        </div>
        <Link
          href="/register"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-teal-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300/40"
        >
          Get started
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
