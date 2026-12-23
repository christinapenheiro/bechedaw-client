import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Heart,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";
import { PopularCategories } from "@/components/home/PopularCategories";
import { Reveal } from "@/components/home/Reveal";
import { Testimonials } from "@/components/home/Testimonials";
import { FeaturedListings } from "@/components/listings/FeaturedListings";

const SNAPSHOT_POINTS = [
  {
    icon: Clock,
    title: "15-minute checkout lock",
    text: "Reserve an item while you complete secure payment in BDT.",
  },
  {
    icon: BadgeCheck,
    title: "Approved sellers only",
    text: "Every seller is reviewed before listings can go live.",
  },
  {
    icon: Wallet,
    title: "0% commission at launch",
    text: "Sellers keep the full sale price when an item sells.",
  },
];

const STEPS = [
  {
    icon: Search,
    title: "Discover",
    text: "Search approved listings and filter by category, condition, city, and BDT price.",
  },
  {
    icon: Clock,
    title: "Reserve",
    text: "A 15-minute checkout lock keeps the item yours while you complete payment.",
  },
  {
    icon: Wallet,
    title: "Pay in BDT",
    text: "Checkout securely in Bangladeshi Taka — orders are created only after payment is verified.",
  },
  {
    icon: CheckCircle2,
    title: "Confirm & review",
    text: "Receive your item, complete the order, and leave a review to build seller trust.",
  },
];

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Verified payments",
    text: "Orders are created only after the server verifies your payment — never before.",
  },
  {
    icon: BadgeCheck,
    title: "Trusted sellers",
    text: "Sellers are reviewed and approved before publishing, with ratings from real completed orders.",
  },
  {
    icon: Wallet,
    title: "Transparent BDT pricing",
    text: "Every price is listed and charged in Bangladeshi Taka with no surprise currency conversions.",
  },
  {
    icon: Heart,
    title: "Community first",
    text: "Give pre-loved items a second story and keep quality goods circulating locally.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-[radial-gradient(circle_at_top_right,_#ccfbf1_0%,_transparent_45%),radial-gradient(circle_at_bottom_left,_#fef3c7_0%,_transparent_40%)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-200/40 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-24">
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
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                <Store className="h-5 w-5" aria-hidden="true" />
                Start Selling
              </Link>
              <Link
                href="/browse"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-base font-semibold text-foreground shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
                Explore Listings
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <span>
                Buying is free. Selling is free too —{" "}
                <span className="font-semibold text-stone-700">
                  0% platform commission
                </span>{" "}
                during our launch.
              </span>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              >
                See how it works
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-stone-900/5 transition duration-300 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-stone-900/10 sm:p-8">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Marketplace snapshot
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    Built for safe local trades
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <dl className="mt-2 divide-y divide-border">
                {SNAPSHOT_POINTS.map((point) => (
                  <div key={point.title} className="flex gap-4 py-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <point.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-sm font-semibold text-foreground">
                        {point.title}
                      </dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-muted">
                        {point.text}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>
              <Link
                href="/register"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              >
                Create your free account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Reveal>
        <FeaturedListings />
      </Reveal>

      <Reveal>
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="scroll-mt-20 border-y border-border bg-card-muted/50"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Simple and transparent
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
              >
                How Bechedaw.com works
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
                Four straightforward steps from finding a pre-loved gem to
                completing a safe BDT purchase.
              </p>
            </div>

            <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="group flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <step.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-3xl font-extrabold tracking-tight text-primary/15"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <PopularCategories />
      </Reveal>

      <Reveal>
        <section
          aria-labelledby="why-choose-heading"
          className="border-y border-border bg-card-muted/50"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Built on trust
              </p>
              <h2
                id="why-choose-heading"
                className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
              >
                Why choose Bechedaw.com?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
                Everything we build is focused on safe, transparent trades
                between real members of the community.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HIGHLIGHTS.map((highlight) => (
                <article
                  key={highlight.title}
                  className="rounded-3xl border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <highlight.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-foreground">
                    {highlight.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {highlight.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <Testimonials />
      </Reveal>

      <Reveal>
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(135deg,_#0f766e_0%,_#115e59_55%,_#134e4a_100%)] px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl"
            />
            <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-50 ring-1 ring-white/20">
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Sell with Bechedaw
                </p>
                <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Have pre-loved items ready for a second story?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-teal-50/90 sm:text-base">
                  Create a free account, apply to become an approved seller, and
                  list in minutes. During our launch, sellers pay{" "}
                  <span className="font-semibold text-white">
                    0% platform commission
                  </span>{" "}
                  when an item sells.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Link
                  href="/register?role=seller"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-primary shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                >
                  <Store className="h-5 w-5" aria-hidden="true" />
                  Start Selling
                </Link>
                <Link
                  href="/about"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 text-base font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
                >
                  Learn more
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </>
  );
}
