"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SLIDES = [
  {
    id: "marketplace",
    image: "/images/hero/hero-marketplace.svg",
    label: "Pre-loved finds, locally loved",
  },
  {
    id: "sellers",
    image: "/images/hero/hero-seller.svg",
    label: "Trusted sellers, safe handovers",
  },
  {
    id: "home",
    image: "/images/hero/hero-home.svg",
    label: "Refresh your space for less",
  },
] as const;

const SLIDE_INTERVAL_MS = 7000;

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

export function Hero() {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const activeSlide = SLIDES[activeIndex] ?? SLIDES[0];

  useEffect(() => {
    SLIDES.forEach((slide) => {
      const image = new window.Image();
      image.src = slide.image;
    });
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setActiveIndex((current) => (current + 1) % SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [cycleKey, reduceMotion]);

  function handleSelectSlide(index: number): void {
    setActiveIndex(index);
    setCycleKey((key) => key + 1);
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-border bg-[#042f2e] text-white"
    >
      <div aria-hidden="true" className="absolute inset-0">
        {reduceMotion ? (
          <div
            className="absolute inset-0 bg-cover bg-[position:78%_center] lg:bg-center"
            style={{ backgroundImage: `url("${SLIDES[0].image}")` }}
          />
        ) : (
          <AnimatePresence mode="sync">
            <motion.div
              key={activeSlide.id}
              className="absolute inset-0 bg-cover bg-[position:78%_center] will-change-transform lg:bg-center"
              style={{ backgroundImage: `url("${activeSlide.image}")` }}
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1.15 }}
              exit={{ opacity: 0, transition: { duration: 1.2, ease: "easeInOut" } }}
              transition={{
                opacity: { duration: 1.2, ease: "easeInOut" },
                scale: { duration: 8, ease: "linear" },
              }}
            />
          </AnimatePresence>
        )}
        <div className="absolute inset-0 bg-[#042f2e]/15" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#042f2e]/85 via-[#042f2e]/60 to-[#042f2e]/90 lg:bg-gradient-to-r lg:from-[#042f2e]/95 lg:via-[#042f2e]/64 lg:to-[#042f2e]/5" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#021f1d]/75 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-center px-4 py-10 sm:px-6 sm:py-14 lg:min-h-[680px] lg:px-8 lg:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
          <div>
            <motion.p
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-teal-50 backdrop-blur"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.5, ease: "easeOut" }}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Bangladesh&apos;s community marketplace
            </motion.p>

            <motion.h1
              id="hero-heading"
              className="mt-5 max-w-2xl text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
              initial={reduceMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.65, delay: 0.08, ease: "easeOut" }
              }
            >
              Give pre-loved items a{" "}
              <span className="text-amber-300">second story.</span>
            </motion.h1>

            <motion.p
              className="mt-5 max-w-xl text-base leading-relaxed text-teal-50/85 sm:text-lg"
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.65, delay: 0.16, ease: "easeOut" }
              }
            >
              Bechedaw.com connects neighbors across Bangladesh to buy and sell
              quality pre-owned goods — simply, safely, and in BDT.
            </motion.p>

            <motion.div
              className="mt-8 flex flex-col gap-3 sm:flex-row"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.6, delay: 0.24, ease: "easeOut" }
              }
            >
              <Link
                href="/register?role=seller"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-base font-semibold text-stone-950 shadow-lg shadow-amber-950/25 transition duration-200 hover:-translate-y-0.5 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                <Store className="h-5 w-5" aria-hidden="true" />
                Start Selling
              </Link>
              <Link
                href="/browse"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 text-base font-semibold text-white backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
                Explore Listings
              </Link>
            </motion.div>

            <motion.div
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-teal-50/80 sm:mt-7"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.6, delay: 0.32, ease: "easeOut" }
              }
            >
              <span>
                Buying is free. Selling is free too —{" "}
                <span className="font-semibold text-white">
                  0% platform commission
                </span>{" "}
                during our launch.
              </span>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-1 font-semibold text-amber-200 underline-offset-4 hover:text-amber-100 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
              >
                See how it works
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </motion.div>
          </div>

          <motion.div
            className="relative"
            initial={reduceMotion ? false : { opacity: 0, x: 34 }}
            animate={{ opacity: 1, x: 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.7, delay: 0.3, ease: "easeOut" }
            }
          >
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-amber-300/10 blur-2xl"
              animate={
                reduceMotion ? undefined : { opacity: [0.35, 0.75, 0.35] }
              }
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            />
            <div className="relative rounded-3xl border border-white/15 bg-[#032825]/75 p-5 shadow-2xl shadow-black/35 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white/25 sm:p-7">
              <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-100/70">
                    Marketplace snapshot
                  </p>
                  <p className="mt-1 text-lg font-bold text-white">
                    Built for safe local trades
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-300/15 text-amber-200 ring-1 ring-amber-200/25">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <dl className="mt-2 divide-y divide-white/10">
                {SNAPSHOT_POINTS.map((point) => (
                  <div key={point.title} className="flex gap-3.5 py-3 sm:gap-4 sm:py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-200 sm:h-10 sm:w-10">
                      <point.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-sm font-semibold text-white">
                        {point.title}
                      </dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-teal-50/70">
                        {point.text}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>
              <Link
                href="/register"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-200 underline-offset-4 hover:text-amber-100 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
              >
                Create your free account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-white/15 pt-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-teal-50/75">
            <span className="font-semibold text-white">
              0{activeIndex + 1}
            </span>
            <span>/ 0{SLIDES.length}</span>
            <span aria-hidden="true">·</span>
            <span>{activeSlide.label}</span>
          </p>
          <div
            role="group"
            aria-label="Hero background slides"
            className="flex items-center gap-1"
          >
            {SLIDES.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => handleSelectSlide(index)}
                  aria-label={`Show background: ${slide.label}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group inline-flex h-8 items-center justify-center rounded-full px-1.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                >
                  <span
                    className={cn(
                      "h-2.5 rounded-full transition-all duration-300",
                      isActive
                        ? "w-8 bg-amber-300"
                        : "w-2.5 bg-white/40 group-hover:bg-white/70"
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
