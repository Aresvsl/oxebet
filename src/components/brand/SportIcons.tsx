import React from "react";

interface SportIconProps {
  slug: string;
  className?: string;
}

export function SportIcon({ slug, className = "w-5 h-5" }: SportIconProps) {
  switch (slug) {
    case "futebol":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 7L15.8 9.8L14.3 14.3H9.7L8.2 9.8L12 7Z"
            stroke="#F5C542"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M12 2.5V7M15.8 9.8L20.8 8.5M14.3 14.3L17.5 19.5M9.7 14.3L6.5 19.5M8.2 9.8L3.2 8.5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "basquete":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M2.8 12H21.2M12 2.5V21.5" stroke="#F5C542" strokeWidth="1.5" />
          <path d="M5.5 5.2C8.5 8 8.5 16 5.5 18.8M18.5 5.2C15.5 8 15.5 16 18.5 18.8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "tenis":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5.5 5.5C9.5 9.5 9.5 14.5 5.5 18.5M18.5 5.5C14.5 9.5 14.5 14.5 18.5 18.5" stroke="#20C997" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "volei":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 12C12 7.5 15 4 18.5 5.2M12 12C8 14.2 5 13 3.2 10M12 12C14.2 16 13.5 19.5 11 21.2" stroke="#F5C542" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "esports":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="6.5" width="19" height="11" rx="4.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 10V14M5 12H9" stroke="#F5C542" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="15.5" cy="10.5" r="1" fill="#20C997" />
          <circle cx="18" cy="13" r="1" fill="#F5C542" />
        </svg>
      );
    case "mma":
    case "boxe":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 9C7 6.5 9 5 12 5C15 5 17 6.5 17 9V13.5C17 16 15 18 12 18C9 18 7 16 7 13.5V9Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.5 18V20.5H14.5V18" stroke="#F5C542" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "nfl":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.5 14.5L14.5 9.5M11 11L13 13" stroke="#F5C542" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "hoquei":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 5L14 17H19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="17" cy="13" r="2" fill="#F5C542" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 4H18V10C18 13.3 15.3 16 12 16C8.7 16 6 13.3 6 10V4Z" stroke="#F5C542" strokeWidth="1.8" />
          <path d="M12 16V20M8 20H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}
