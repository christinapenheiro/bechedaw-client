import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReviewStarsProps {
  rating: number;
  className?: string;
  starClassName?: string;
}

export function ReviewStars({
  rating,
  className,
  starClassName,
}: ReviewStarsProps) {
  const rounded = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={cn(
            "h-4 w-4",
            index < rounded
              ? "fill-amber-400 text-amber-400"
              : "text-muted/40",
            starClassName
          )}
        />
      ))}
    </span>
  );
}
