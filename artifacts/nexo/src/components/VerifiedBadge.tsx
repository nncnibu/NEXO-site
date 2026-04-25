import { BadgeCheck } from "lucide-react";

export default function VerifiedBadge({
  size = "sm",
  className = "",
}: {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const px =
    size === "xs"
      ? "w-3 h-3"
      : size === "sm"
        ? "w-3.5 h-3.5"
        : size === "md"
          ? "w-4 h-4"
          : "w-5 h-5";
  return (
    <span
      title="Verified"
      data-testid="badge-verified"
      className={`inline-flex shrink-0 ${className}`}
    >
      <BadgeCheck
        className={`${px} text-sky-400 fill-sky-500/20 stroke-[2.25]`}
      />
    </span>
  );
}
