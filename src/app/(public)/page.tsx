import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Heart,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { FeaturedListings } from "@/components/listings/FeaturedListings";

const TRUST_POINTS = [
  {
    icon: ShieldCheck,
    title: "Verified payments",
    text: "Orders are created only after payment is verified on the server — no off-platform surprises.",
  },
  {
    icon: BadgeCheck,
    title: "Approved sellers",
    text: "Every seller is reviewed before they can publish listings, so you know who you're buying from.",
  },
  {
    icon: Heart,
    title: "Community first",
    text: "Give pre-loved items a second story and keep great things in circulation across Bangladesh.",
  },
];

const STEPS = [
  { step: "01", title: "Discover", text: "Browse local listings and find something you love." },
  { step: "02", title: "Reserve", text: "A 15-minute checkout lock keeps the item yours while you pay." },
  { step: "03", title: "Trade safely", text: "Pay in BDT and confirm delivery before the order completes." },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-[radial-gradient(circle_at_top_right,_#ccfbf1_0%,_transparent_45%),radial-gradient(circle_at_bottom_left,_#fef3c7_0%,_transparent_40%)]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-24">
          <div className="space-y-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Bangladesh&apos;s community marketplace
            </p>
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Give pre-loved items a{" "}
              <span className="text-primary">second story.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Bechedaw.com connects neighbors across Bangladesh to buy and sell
              quality pre-owned goods — simply, safely, and in BDT.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register?role=seller"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                <Store className="h-5 w-5" aria-hidden="true" />
                Start Selling
              </Link>
              <Link
                href="/browse"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-base font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
                Explore Listings
              </Link>
            </div>
            <p className="text-sm text-muted">
              Buying is free. Selling is free too —{" "}
              <span className="font-semibold text-stone-700">0% platform commission</span> during
              our launch.
            </p>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-stone-900/5 sm:p-8">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    How Bechedaw works
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">Simple, safe trades</p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <ol className="mt-2 divide-y divide-border">
                {STEPS.map((item) => (
                  <li key={item.step} className="flex gap-4 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card-muted text-sm font-bold text-primary">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href="/register"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Create your free account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FeaturedListings />

      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {TRUST_POINTS.map((point) => (
            <article
              key={point.title}
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <point.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">{point.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{point.text}</p>
            </article>
          ))}
        </div>
        <p className="mt-8 rounded-2xl border border-dashed border-border bg-card/60 px-5 py-4 text-center text-xs text-muted">
          Popular categories and customer testimonials are on their way to the
          home page in the next milestones.
        </p>
      </section>
    </>
  );
}
