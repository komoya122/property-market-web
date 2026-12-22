"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import type { PropertyType } from "@/types/market";
import { useAuthSessionUser } from "@/components/auth/AuthSessionContext";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: "dashboard" | "map" | "sparkles" | "house" | "database";
  isActive?: boolean;
}

export interface SidebarProps {
  activeItemId?: string;
  propertyType?: PropertyType;
  onNavigate?: (id: string) => void;
  defaultExpanded?: boolean;
  userName?: string;
  userRole?: string;
  userInitials?: string;
  className?: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  {
    id: "market-explorer",
    label: "Market Explorer",
    href: "/market",
    icon: "map",
    isActive: true,
  },
  {
    id: "price-prediction",
    label: "Price Prediction",
    href: "/prediction",
    icon: "sparkles",
    isActive: false,
  },
  {
    id: "suburb-profile",
    label: "Suburb Profile",
    href: "#",
    icon: "house",
    isActive: false,
  },
  {
    id: "data-map",
    label: "Data Map",
    href: "#",
    icon: "database",
    isActive: false,
  },
];

// SVG Icon Components matching Figma Node 779:23478
function DashboardIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M7.70833 3.33333C7.70833 3.21827 7.61506 3.125 7.5 3.125H3.33333C3.21827 3.125 3.125 3.21827 3.125 3.33333V9.16667C3.125 9.28173 3.21827 9.375 3.33333 9.375H7.5C7.61506 9.375 7.70833 9.28173 7.70833 9.16667V3.33333ZM8.95833 9.16667C8.95833 9.97208 8.30542 10.625 7.5 10.625H3.33333C2.52792 10.625 1.875 9.97208 1.875 9.16667V3.33333C1.875 2.52792 2.52792 1.875 3.33333 1.875H7.5C8.30542 1.875 8.95833 2.52792 8.95833 3.33333V9.16667Z" fill="currentColor"/>
      <path d="M16.875 3.33333C16.875 3.21827 16.7817 3.125 16.6667 3.125H12.5C12.3849 3.125 12.2917 3.21827 12.2917 3.33333V5.83333C12.2917 5.94839 12.3849 6.04167 12.5 6.04167H16.6667C16.7817 6.04167 16.875 5.94839 16.875 5.83333V3.33333ZM18.125 5.83333C18.125 6.63875 17.4721 7.29167 16.6667 7.29167H12.5C11.6946 7.29167 11.0417 6.63875 11.0417 5.83333V3.33333C11.0417 2.52792 11.6946 1.875 12.5 1.875H16.6667C17.4721 1.875 18.125 2.52792 18.125 3.33333V5.83333Z" fill="currentColor"/>
      <path d="M16.875 10.8333C16.875 10.7183 16.7817 10.625 16.6667 10.625H12.5C12.3849 10.625 12.2917 10.7183 12.2917 10.8333V16.6667C12.2917 16.7817 12.3849 16.875 12.5 16.875H16.6667C16.7817 16.875 16.875 16.7817 16.875 16.6667V10.8333ZM18.125 16.6667C18.125 17.4721 17.4721 18.125 16.6667 18.125H12.5C11.6946 18.125 11.0417 17.4721 11.0417 16.6667V10.8333C11.0417 10.0279 11.6946 9.375 12.5 9.375H16.6667C17.4721 9.375 18.125 10.0279 18.125 10.8333V16.6667Z" fill="currentColor"/>
      <path d="M7.70833 14.1667C7.70833 14.0516 7.61506 13.9583 7.5 13.9583H3.33333C3.21827 13.9583 3.125 14.0516 3.125 14.1667V16.6667C3.125 16.7817 3.21827 16.875 3.33333 16.875H7.5C7.61506 16.875 7.70833 16.7817 7.70833 16.6667V14.1667ZM8.95833 16.6667C8.95833 17.4721 8.30542 18.125 7.5 18.125H3.33333C2.52792 18.125 1.875 17.4721 1.875 16.6667V14.1667C1.875 13.3613 2.52792 12.7083 3.33333 12.7083H7.5C8.30542 12.7083 8.95833 13.3613 8.95833 14.1667V16.6667Z" fill="currentColor"/>
    </svg>
  );
}

function MapIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M16.875 3.84825C16.8751 3.81272 16.8662 3.77758 16.849 3.74653C16.8317 3.71554 16.8067 3.68954 16.7765 3.67084C16.7464 3.65219 16.7118 3.64158 16.6764 3.63992C16.641 3.63831 16.6056 3.64606 16.5739 3.66189L13.5246 5.18614C13.2065 5.34509 12.8556 5.42866 12.5 5.42866C12.1444 5.42866 11.7935 5.3459 11.4754 5.18696L7.96549 3.43159C7.82094 3.35937 7.66159 3.32172 7.5 3.32172C7.37875 3.32172 7.25861 3.3425 7.14518 3.38357L7.0345 3.43159L3.24056 5.32937C3.20596 5.34666 3.17627 5.37298 3.15592 5.40587C3.13562 5.43874 3.12502 5.4771 3.125 5.51573V16.1521C3.12491 16.1876 3.13385 16.2228 3.15104 16.2539C3.16829 16.2849 3.19325 16.3116 3.22347 16.3303C3.25359 16.349 3.28817 16.3596 3.32357 16.3613C3.35896 16.3629 3.39438 16.3551 3.4261 16.3393L6.47542 14.8142C6.7935 14.6553 7.14441 14.5725 7.5 14.5725C7.85558 14.5725 8.20649 14.6553 8.52457 14.8142L12.0345 16.5696L12.1452 16.6168C12.2587 16.6579 12.3787 16.6795 12.5 16.6795C12.6615 16.6795 12.821 16.6418 12.9655 16.5696L16.7594 14.6718L16.8075 14.6393C16.8215 14.6264 16.8339 14.6117 16.8441 14.5953C16.8644 14.5624 16.875 14.5241 16.875 14.4855V3.84825ZM18.125 14.4863C18.1248 14.757 18.0493 15.0226 17.9069 15.2529C17.7645 15.483 17.5606 15.669 17.3185 15.79L13.5246 17.687C13.2065 17.8459 12.8556 17.9295 12.5 17.9295C12.1444 17.9295 11.7935 17.8467 11.4754 17.6878L7.96549 15.9324C7.82094 15.8602 7.66159 15.8225 7.5 15.8225C7.37875 15.8225 7.25861 15.8433 7.14518 15.8844L7.0345 15.9324L3.98519 17.4575C3.76259 17.5687 3.51518 17.621 3.2666 17.6096C3.01805 17.5983 2.77659 17.5234 2.5651 17.3924C2.35365 17.2613 2.17887 17.0784 2.0581 16.8609C1.9374 16.6435 1.87445 16.3984 1.875 16.1497V5.51492L1.87825 5.41319C1.89478 5.17796 1.96852 4.94973 2.0931 4.74832C2.23551 4.51809 2.43932 4.33224 2.68148 4.21121L6.47542 2.31342L6.59668 2.25727C6.88167 2.13503 7.18897 2.07172 7.5 2.07172C7.85558 2.07172 8.20649 2.15448 8.52457 2.31342L12.0345 4.06879L12.1452 4.11599C12.2586 4.1571 12.3787 4.17866 12.5 4.17866C12.6615 4.17866 12.821 4.14096 12.9655 4.06879L16.0148 2.54373C16.2373 2.43254 16.4849 2.37942 16.7334 2.39073C16.9816 2.4021 17.2228 2.47724 17.4341 2.60802C17.6456 2.73897 17.8202 2.92204 17.9411 3.13943C18.0618 3.35651 18.1252 3.60071 18.125 3.84907V14.4863Z" fill="currentColor"/>
      <path d="M11.875 17.3033V4.80333C11.875 4.45816 12.1548 4.17866 12.5 4.17866C12.8452 4.17866 13.125 4.45816 13.125 4.80333V17.3033C13.125 17.6485 12.8452 17.9283 12.5 17.9283C12.1548 17.9283 11.875 17.6485 11.875 17.3033Z" fill="currentColor"/>
      <path d="M6.875 15.1967V2.69667C6.875 2.35149 7.15482 2.07172 7.5 2.07172C7.84518 2.07172 8.125 2.35149 8.125 2.69667V15.1967C8.125 15.5418 7.84518 15.8217 7.5 15.8217C7.15482 15.8217 6.875 15.5418 6.875 15.1967Z" fill="currentColor"/>
    </svg>
  );
}

function SparklesNavIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M10.5 2.5L11.8 6.4L15.7 7.7L11.8 9L10.5 12.9L9.2 9L5.3 7.7L9.2 6.4L10.5 2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M4.2 12.8L4.8 14.6L6.6 15.2L4.8 15.8L4.2 17.6L3.6 15.8L1.8 15.2L3.6 14.6L4.2 12.8Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M15.8 12.5L16.2 13.8L17.5 14.2L16.2 14.6L15.8 15.9L15.4 14.6L14.1 14.2L15.4 13.8L15.8 12.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function HouseIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M10 2.5L2.5 8.75V17.5C2.5 17.8452 2.77982 18.125 3.125 18.125H7.5V12.5H12.5V18.125H16.875C17.2202 18.125 17.5 17.8452 17.5 17.5V8.75L10 2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function DatabaseIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <ellipse cx="10" cy="5" rx="7.5" ry="2.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M17.5 10C17.5 11.3807 14.1421 12.5 10 12.5C5.85786 12.5 2.5 11.3807 2.5 10" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2.5 5V15C2.5 16.3807 5.85786 17.5 10 17.5C14.1421 17.5 17.5 16.3807 17.5 15V5" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  );
}

function BrandGlyphIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M17.8125 26.25V16.25C17.8125 16.1671 17.7796 16.0877 17.7209 16.0291C17.6623 15.9704 17.5829 15.9375 17.5 15.9375H12.5C12.4171 15.9375 12.3377 15.9704 12.2791 16.0291C12.2204 16.0877 12.1875 16.1671 12.1875 16.25V26.25C12.1875 26.7678 11.7678 27.1875 11.25 27.1875C10.7322 27.1875 10.3125 26.7678 10.3125 26.25V16.25C10.3125 15.6698 10.5431 15.1136 10.9534 14.7034C11.3636 14.2931 11.9198 14.0625 12.5 14.0625H17.5C18.0802 14.0625 18.6364 14.2931 19.0466 14.7034C19.4569 15.1136 19.6875 15.6698 19.6875 16.25V26.25C19.6875 26.7678 19.2678 27.1875 18.75 27.1875C18.2322 27.1875 17.8125 26.7678 17.8125 26.25Z" fill="currentColor"/>
      <path d="M25.3125 12.4994C25.3125 12.2723 25.2629 12.0475 25.1672 11.8415C25.0716 11.6354 24.9318 11.4522 24.7583 11.3056L24.7534 11.3019L16.0034 3.80314C15.7223 3.56781 15.3668 3.43815 15 3.43815C14.6329 3.43815 14.2766 3.56621 13.9954 3.80192L5.24658 11.3019L5.2417 11.3056C5.06818 11.4522 4.92843 11.6354 4.83276 11.8415C4.73714 12.0475 4.6875 12.2723 4.6875 12.4994V23.7494C4.6875 24.1638 4.85224 24.5624 5.14526 24.8554C5.43826 25.1482 5.83575 25.3119 6.25 25.3119H23.75C24.1642 25.3119 24.5617 25.1482 24.8547 24.8554C25.1478 24.5624 25.3125 24.1638 25.3125 23.7494V12.4994ZM27.1875 23.7494C27.1875 24.6611 26.8251 25.5364 26.1804 26.1811C25.5358 26.8255 24.6615 27.1869 23.75 27.1869H6.25C5.33847 27.1869 4.4642 26.8255 3.81958 26.1811C3.17492 25.5364 2.8125 24.6611 2.8125 23.7494V12.4994C2.8125 11.9997 2.922 11.5062 3.13232 11.0529C3.34278 10.5993 3.64888 10.1965 4.03076 9.8737L12.7759 2.3798L12.7808 2.37492C13.4012 1.85054 14.1876 1.56315 15 1.56315C15.7107 1.56315 16.4016 1.7831 16.9788 2.18937L17.2192 2.37492L17.2241 2.3798L25.968 9.8737C26.3499 10.1965 26.6572 10.5993 26.8677 11.0529C27.078 11.5062 27.1875 11.9997 27.1875 12.4994V23.7494Z" fill="currentColor"/>
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M7.5 15L12.5 10L7.5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M7.5 17.5H4.16667C3.72464 17.5 3.30072 17.3244 2.98816 17.0118C2.67559 16.6993 2.5 16.2754 2.5 15.8333V4.16667C2.5 3.72464 2.67559 3.30072 2.98816 2.98816C3.30072 2.67559 3.72464 2.5 4.16667 2.5H7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M13.3333 14.1667L17.5 10L13.3333 5.83333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M17.5 10H7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function computeInitials(usernameOrName: string): string {
  const cleaned = usernameOrName.trim();
  if (!cleaned) return "U";
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeItemId = "market-explorer",
  propertyType = "houses",
  onNavigate,
  defaultExpanded = false,
  userName,
  userRole,
  userInitials,
  className = "",
}) => {
  const accentColor =
    propertyType === "units"
      ? "var(--color-secondary-900)"
      : "var(--color-primary-900, #F46523)";
  const accentSoftBg =
    propertyType === "units"
      ? "var(--color-secondary-50)"
      : "var(--color-primary-50)";
  const accentContrast =
    propertyType === "units"
      ? "var(--color-secondary-contrast, #FFFFFF)"
      : "var(--color-primary-contrast, #FFFFFF)";
  const sessionUser = useAuthSessionUser();
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [fetchedUser, setFetchedUser] = useState<{
    username: string;
    name: string;
    role: string;
  } | null>(null);
  const sidebarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (sessionUser) return;
    const controller = new AbortController();
    fetch("/api/auth/me", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            user?: { username?: string; name?: string; role?: string };
          } | null,
        ) => {
          const u = payload?.user;
          if (u?.username) {
            setFetchedUser({
              username: u.username,
              name: u.name || u.username,
              role: u.role === "admin" ? "Admin" : "User",
            });
          }
        },
      )
      .catch(() => {
        // Ignore abort / unauthenticated
      });
    return () => controller.abort();
  }, [sessionUser]);

  const activeUser = sessionUser
    ? {
        username: sessionUser.username,
        role: sessionUser.role === "admin" ? "Admin" : "User",
      }
    : fetchedUser;

  const displayName = activeUser ? activeUser.username : (userName ?? "");
  const displayRole = activeUser ? activeUser.role : (userRole ?? "");
  const displayInitials = activeUser
    ? computeInitials(activeUser.username)
    : (userInitials ?? "");

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to landing page even if request fails
    } finally {
      window.location.assign("/");
    }
  }, [isLoggingOut]);

  // Close expanded mode on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isExpanded) {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded]);

  const toggleExpand = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const handleItemClick = (item: NavItem) => {
    if (onNavigate) {
      onNavigate(item.id);
    }
  };

  const renderIcon = (iconType: NavItem["icon"]) => {
    switch (iconType) {
      case "dashboard":
        return <DashboardIcon />;
      case "map":
        return <MapIcon />;
      case "sparkles":
        return <SparklesNavIcon />;
      case "house":
        return <HouseIcon />;
      case "database":
        return <DatabaseIcon />;
    }
  };

  return (
    <div
      style={{
        position: "relative",
        width: "var(--sidebar-collapsed-width, 60px)",
        flexShrink: 0,
      }}
    >
      {/* Backdrop overlay when expanded to dim background & close on click (Figma node 779:24067) */}
      {isExpanded && (
        <div
          onClick={() => setIsExpanded(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.35)",
            zIndex: "var(--z-modal-backdrop, 900)",
            backdropFilter: "blur(2px)",
            transition: "opacity var(--transition-base)",
          }}
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        ref={sidebarRef}
        data-node-id={isExpanded ? "779:23474" : "779:23475"}
        data-name="Sidebar"
        data-state={isExpanded ? "expanded" : "collapsed"}
        className={className}
        style={{
          position: isExpanded ? "fixed" : "sticky",
          left: isExpanded ? 24 : "auto",
          top: 24,
          zIndex: isExpanded ? "var(--z-modal, 1000)" : "var(--z-sticky, 200)",
          width: isExpanded ? "var(--sidebar-expanded-width, 248px)" : "var(--sidebar-collapsed-width, 60px)",
          height: "calc(100vh - 48px)",
          minHeight: 640,
          background: "var(--color-bg, #FFFFFF)",
          border: "1px solid var(--color-neutral-50, #E9E9E9)",
          borderRadius: "var(--radius-card, 10px)",
          boxShadow: isExpanded ? "var(--shadow-floating)" : "var(--shadow-xs)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: isExpanded ? "16px 14px 16px" : "16px 10px 14px",
          boxSizing: "border-box",
          transition: "width var(--transition-base), box-shadow var(--transition-base), padding var(--transition-base)",
          overflow: "visible",
          fontFamily: "var(--font-sans)",
        }}
        aria-label="Global Navigation Sidebar"
      >
        {/* Top Section: Brand + Menu items */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Brand Area */}
          {isExpanded ? (
            <Link
              href="/"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                textDecoration: "none",
                padding: "2px 4px 6px",
              }}
              data-node-id="115:47"
              data-name="Brand Lockup"
              aria-label="Aussie Property Home"
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "var(--radius-input, 6px)",
                  background: accentColor,
                  color: accentContrast,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
                data-node-id="115:48"
                data-name="Brand Mark"
              >
                <BrandGlyphIcon />
              </div>
              <div style={{ display: "flex", flexDirection: "column" }} data-node-id="115:53" data-name="Brand Text">
                <span
                  style={{
                    fontSize: "var(--font-size-18, 1.125rem)",
                    fontWeight: "var(--font-weight-bold, 700)",
                    lineHeight: "22px",
                    color: "var(--color-text)",
                  }}
                  data-node-id="115:54"
                >
                  Aussie Property
                </span>
                <span
                  style={{
                    fontSize: "var(--font-size-12, 0.75rem)",
                    fontWeight: "var(--font-weight-regular, 400)",
                    lineHeight: "16px",
                    color: "var(--color-text-muted)",
                    letterSpacing: "0.2px",
                  }}
                  data-node-id="115:55"
                >
                  Market Intelligence Platform
                </span>
              </div>
            </Link>
          ) : (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                width: "100%",
              }}
            >
              <Link
                href="/"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "var(--radius-input, 8px)",
                  background: accentColor,
                  color: accentContrast,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textDecoration: "none",
                  transition: "transform var(--transition-fast)",
                }}
                data-node-id="779:23351"
                data-name="Brand Mark"
                aria-label="Aussie Property Home"
              >
                <BrandGlyphIcon />
              </Link>
            </div>
          )}

          {/* Navigation Items List */}
          <nav
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              width: "100%",
            }}
            data-node-id={isExpanded ? "843:17636" : "843:17637"}
            data-name="List Menu Sidebar"
          >
            {DEFAULT_NAV_ITEMS.map((item) => {
              const isActive = activeItemId === item.id;
              const isHovered = hoveredItemId === item.id;

              return (
                <div
                  key={item.id}
                  style={{ position: "relative", width: "100%" }}
                  onMouseEnter={() => setHoveredItemId(item.id)}
                  onMouseLeave={() => setHoveredItemId(null)}
                >
                  <Link
                    href={item.href}
                    onClick={() => handleItemClick(item)}
                    aria-label={item.label}
                    title={!isExpanded ? item.label : undefined}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: isExpanded ? 8 : 0,
                      justifyContent: isExpanded ? "flex-start" : "center",
                      width: "100%",
                      height: 38,
                      padding: isExpanded ? "0 8px" : 0,
                      borderRadius: "var(--radius-card, 10px)",
                      textDecoration: "none",
                      boxSizing: "border-box",
                      background: isActive
                        ? accentSoftBg
                        : isHovered
                          ? "var(--color-surface)"
                          : "transparent",
                      color: isActive
                        ? accentColor
                        : isHovered
                          ? "var(--color-text)"
                          : "var(--color-neutral-500)",
                      transition: "background var(--transition-fast), color var(--transition-fast)",
                      cursor: "pointer",
                    }}
                    data-node-id={isActive ? "779:18029" : "779:17354"}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {/* Icon container (38x38 inside) */}
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                      data-name="Icon Sidebar"
                    >
                      {renderIcon(item.icon)}
                    </div>

                    {/* Label (only visible when expanded) */}
                    {isExpanded && (
                      <span
                        style={{
                          fontSize: "var(--font-size-14, 0.875rem)",
                          fontWeight: isActive ? 600 : 500,
                          lineHeight: "20px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          letterSpacing: "0.2px",
                        }}
                      >
                        {item.label}
                      </span>
                    )}
                  </Link>

                  {/* Tooltip on Hover when Collapsed */}
                  {!isExpanded && isHovered && (
                    <div
                      style={{
                        position: "absolute",
                        left: 48,
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "var(--color-neutral-900, #212121)",
                        color: "var(--color-primary-contrast, #FFFFFF)",
                        padding: "6px 12px",
                        borderRadius: "var(--radius-input, 6px)",
                        fontSize: "var(--font-size-12, 0.75rem)",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        pointerEvents: "none",
                        boxShadow: "var(--shadow-floating)",
                        zIndex: "var(--z-tooltip, 700)",
                        animation: "mapPanelFadeIn var(--transition-fast) forwards",
                      }}
                    >
                      {item.label}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Logout + User profile + Expand/Collapse button */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            borderTop: "1px solid var(--color-neutral-100, #D3D3D3)",
            paddingTop: 12,
            gap: 10,
            width: "100%",
            boxSizing: "border-box",
          }}
          data-node-id={isExpanded ? "779:23367" : "779:23357"}
        >
          {/* Logout Button above User Icon */}
          <div
            style={{ position: "relative", width: "100%" }}
            onMouseEnter={() => setHoveredItemId("logout")}
            onMouseLeave={() => setHoveredItemId(null)}
          >
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              aria-label="Logout"
              title={!isExpanded ? "Logout" : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                gap: isExpanded ? 8 : 0,
                justifyContent: isExpanded ? "flex-start" : "center",
                width: "100%",
                height: 38,
                padding: isExpanded ? "0 8px" : 0,
                borderRadius: "var(--radius-card, 10px)",
                border: "none",
                background:
                  hoveredItemId === "logout"
                    ? "var(--color-danger-50, #F8E8E8)"
                    : "transparent",
                color:
                  hoveredItemId === "logout"
                    ? "var(--color-danger-900, #B91C1C)"
                    : "var(--color-neutral-500)",
                cursor: isLoggingOut ? "wait" : "pointer",
                transition: "background var(--transition-fast), color var(--transition-fast)",
                fontFamily: "var(--font-sans)",
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <LogoutIcon />
              </div>
              {isExpanded && (
                <span
                  style={{
                    fontSize: "var(--font-size-14, 0.875rem)",
                    fontWeight: 500,
                    lineHeight: "20px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {isLoggingOut ? "Logging out..." : "Logout"}
                </span>
              )}
            </button>

            {!isExpanded && hoveredItemId === "logout" && (
              <div
                style={{
                  position: "absolute",
                  left: 48,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "var(--color-neutral-900, #212121)",
                  color: "var(--color-primary-contrast, #FFFFFF)",
                  padding: "6px 12px",
                  borderRadius: "var(--radius-input, 6px)",
                  fontSize: "var(--font-size-12, 0.75rem)",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                  boxShadow: "var(--shadow-floating)",
                  zIndex: "var(--z-tooltip, 700)",
                }}
              >
                Logout
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: isExpanded ? "row" : "column",
              alignItems: "center",
              justifyContent: isExpanded ? "space-between" : "center",
              gap: isExpanded ? 8 : 10,
              width: "100%",
            }}
          >
            {/* User Profile (Avatar + Name) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                minWidth: 0,
              }}
              data-node-id="779:23368"
            >
              {/* Avatar Circle */}
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "var(--radius-full, 9999px)",
                  background: accentColor,
                  color: accentContrast,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "var(--font-size-14, 0.875rem)",
                  fontWeight: "var(--font-weight-bold, 700)",
                  flexShrink: 0,
                  userSelect: "none",
                }}
                data-node-id="779:23369"
                title={displayName}
              >
                {displayInitials}
              </div>

              {/* Name + Role (only in expanded mode) */}
              {isExpanded && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    minWidth: 0,
                    overflow: "hidden",
                  }}
                  data-node-id="779:23371"
                >
                  <span
                    style={{
                      fontSize: "var(--font-size-14, 0.875rem)",
                      fontWeight: 600,
                      lineHeight: "20px",
                      color: "var(--color-text)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    data-node-id="779:23372"
                  >
                    {displayName}
                  </span>
                  <span
                    style={{
                      fontSize: "var(--font-size-12, 0.75rem)",
                      fontWeight: 500,
                      lineHeight: "18px",
                      color: "var(--color-text-muted)",
                      whiteSpace: "nowrap",
                    }}
                    data-node-id="779:23373"
                  >
                    {displayRole}
                  </span>
                </div>
              )}
            </div>

            {/* Toggle Expand/Collapse Button */}
            <button
              type="button"
              onClick={toggleExpand}
              style={{
                width: 38,
                height: 38,
                borderRadius: "var(--radius-input, 8px)",
                border: "1px solid var(--color-neutral-100, #D3D3D3)",
                background: "var(--color-bg, #FFFFFF)",
                color: "var(--color-neutral-600, #646464)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
                transition: "all var(--transition-fast)",
              }}
              data-node-id={isExpanded ? "779:23374" : "779:23360"}
              data-name="Icon Sidebar"
              aria-label={isExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
            >
              {isExpanded ? <ChevronLeftIcon /> : <ChevronRightIcon />}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
