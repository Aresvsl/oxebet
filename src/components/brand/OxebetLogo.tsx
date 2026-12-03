import React from "react";

interface OxebetLogoProps {
  compact?: boolean;
  className?: string;
}

export function OxebetLogo({ compact = false, className = "" }: OxebetLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="OXEBET Emblem"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#111722" />
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9"
          stroke="#F5C542"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        {/* Stylized OXE Hex / Shield */}
        <path
          d="M20 6L31 12.5V27.5L20 34L9 27.5V12.5L20 6Z"
          stroke="#F5C542"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 15L25.5 25M25.5 15L14.5 25"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="20" cy="20" r="2.6" fill="#F5C542" />
      </svg>

      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline tracking-tight font-extrabold text-lg sm:text-xl">
            <span className="text-white">OXE</span>
            <span className="text-[#F5C542]">BET</span>
          </div>
          <span className="hidden sm:block text-[9px] font-semibold tracking-[0.18em] text-[#929BAA] uppercase mt-0.5">
            SUA JOGADA. SUA EMOÇÃO.
          </span>
        </div>
      )}
    </div>
  );
}
