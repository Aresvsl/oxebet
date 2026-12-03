import React from "react";

type BadgeVariant = "default" | "live" | "demo" | "success" | "danger" | "warning";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[#111722] text-[#929BAA] border-[#929BAA]/20",
  live: "bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40",
  demo: "bg-[#F5C542]/15 text-[#F5C542] border-[#F5C542]/40",
  success: "bg-[#20C997]/15 text-[#20C997] border-[#20C997]/40",
  danger: "bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40",
  warning: "bg-[#F5C542]/15 text-[#F5C542] border-[#F5C542]/40",
};

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide border ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {variant === "live" && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] animate-pulse" />
      )}
      {children}
    </span>
  );
}
