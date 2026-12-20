import Link from "next/link";
import { Store } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  href?: string | null;
  showTagline?: boolean;
  inverted?: boolean;
}

export function Logo({
  className,
  href = "/",
  showTagline = false,
  inverted = false,
}: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl",
          inverted ? "bg-white/15 text-white" : "bg-primary text-primary-foreground"
        )}
        aria-hidden="true"
      >
        <Store className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            inverted ? "text-white" : "text-foreground"
          )}
        >
          Bechedaw<span className={inverted ? "text-teal-200" : "text-primary"}>.com</span>
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[11px] font-medium",
              inverted ? "text-stone-300" : "text-muted"
            )}
          >
            Buy & sell pre-owned goods
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
      aria-label="Bechedaw.com home"
    >
      {content}
    </Link>
  );
}
