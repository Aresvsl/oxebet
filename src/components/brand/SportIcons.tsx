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
          <defs>
            <linearGradient id="oxe-fut" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F5C542" />
              <stop offset="1" stopColor="#20C997" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="9.5" fill="url(#oxe-fut)" fillOpacity="0.14" stroke="url(#oxe-fut)" strokeWidth="1.8" />
          <path d="M12 7L15.6 9.6L14.2 13.8H9.8L8.4 9.6L12 7Z" fill="#F5C542" fillOpacity="0.28" stroke="#F5C542" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 2.5V7M15.6 9.6L20.8 8.2M14.2 13.8L17.4 19.3M9.8 13.8L6.6 19.3M8.4 9.6L3.2 8.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "basquete":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#F5C542" fillOpacity="0.14" stroke="#F5C542" strokeWidth="1.8" />
          <path d="M2.8 12H21.2M12 2.5V21.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5.5 5.2C8.8 8.2 8.8 15.8 5.5 18.8M18.5 5.2C15.2 8.2 15.2 15.8 18.5 18.8" stroke="#F5C542" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "tenis":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#20C997" fillOpacity="0.14" stroke="#20C997" strokeWidth="1.8" />
          <path d="M5.5 5.5C9.5 9.5 9.5 14.5 5.5 18.5M18.5 5.5C14.5 9.5 14.5 14.5 18.5 18.5" stroke="#F5C542" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "volei":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#38BDF8" fillOpacity="0.14" stroke="#38BDF8" strokeWidth="1.8" />
          <path d="M12 12C12 7.5 15 4 18.5 5.2M12 12C8 14.2 5 13 3.2 10M12 12C14.2 16 13.5 19.5 11 21.2" stroke="#F5C542" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "esports":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="6.5" width="19" height="11" rx="5" fill="#20C997" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 10V14M5 12H9" stroke="#F5C542" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="15.2" cy="10.5" r="1.1" fill="#20C997" />
          <circle cx="18" cy="13" r="1.1" fill="#F5C542" />
        </svg>
      );
    case "mma":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3L19.5 7.2V16.8L12 21L4.5 16.8V7.2L12 3Z" fill="#EF4444" fillOpacity="0.15" stroke="#EF4444" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M8.5 10.5H15.5V13.5C15.5 15.2 14 16.5 12 16.5C10 16.5 8.5 15.2 8.5 13.5V10.5Z" fill="#F5C542" fillOpacity="0.25" stroke="#F5C542" strokeWidth="1.5" />
        </svg>
      );
    case "boxe":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 8.5C7 6 9.2 4.5 12 4.5C14.8 4.5 17 6 17 8.5V13.5C17 15.8 15 17.5 12 17.5C9 17.5 7 15.8 7 13.5V8.5Z" fill="#F5C542" fillOpacity="0.18" stroke="#F5C542" strokeWidth="1.8" />
          <path d="M9 17.5V20.5H15V17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M9.5 9.5H14.5" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "nfl":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)" fill="#F5C542" fillOpacity="0.15" stroke="#F5C542" strokeWidth="1.8" />
          <path d="M9.5 14.5L14.5 9.5M10.5 11.5L12.5 13.5M11.8 10.2L13.8 12.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "hoquei":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 4.5L14 17.5H19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="17" cy="12.5" rx="2.6" ry="1.6" fill="#20C997" fillOpacity="0.3" stroke="#20C997" strokeWidth="1.5" />
        </svg>
      );
    case "handebol":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" fill="#20C997" fillOpacity="0.14" stroke="#20C997" strokeWidth="1.8" />
          <path d="M12 6.5L16.5 10L14.8 15.5H9.2L7.5 10L12 6.5Z" stroke="#F5C542" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 4H18V10C18 13.3 15.3 16 12 16C8.7 16 6 13.3 6 10V4Z" fill="#F5C542" fillOpacity="0.16" stroke="#F5C542" strokeWidth="1.8" />
          <path d="M12 16V20M8 20H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}
