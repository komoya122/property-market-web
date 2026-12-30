"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./landing.module.css";

interface AutocompleteSuggestion {
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  stateName: string;
  postcode: string | null;
}

function getHighlightParts(label: string, query: string) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return [{ value: label, match: false }];
  const index = label.toLowerCase().indexOf(normalizedQuery.toLowerCase());
  if (index === -1) return [{ value: label, match: false }];
  return [
    { value: label.slice(0, index), match: false },
    { value: label.slice(index, index + normalizedQuery.length), match: true },
    { value: label.slice(index + normalizedQuery.length), match: false },
  ];
}

export function ArrowRightIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.33337 8H12.6667M12.6667 8L8.00004 3.33333M12.6667 8L8.00004 12.6667"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface LandingHeroProps {
  isAuthenticated?: boolean;
}

export const LandingHero: React.FC<LandingHeroProps> = ({ isAuthenticated = false }) => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuggestion, setSelectedSuggestion] = useState<AutocompleteSuggestion | null>(null);
  const [propertyType, setPropertyType] = useState<"houses" | "units">("houses");
  const [isPropertyDropdownOpen, setIsPropertyDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);

  const searchWrapRef = useRef<HTMLFormElement>(null);
  const propertyDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      setIsAutocompleteOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await fetch(
          `/api/suburbs/autocomplete?q=${encodeURIComponent(searchQuery.trim())}&limit=6`,
        );
        if (!res.ok) throw new Error("Autocomplete unavailable");
        const payload = (await res.json()) as { data?: AutocompleteSuggestion[] };
        const next = payload.data ?? [];
        setSuggestions(next);
        setIsAutocompleteOpen(next.length > 0);
        setHighlightedIndex(next.length > 0 ? 0 : -1);
      } catch {
        setSuggestions([]);
        setIsAutocompleteOpen(false);
        setHighlightedIndex(-1);
      } finally {
        setIsSearching(false);
      }
    }, 180);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  useEffect(() => {
    if (!isAutocompleteOpen && !isPropertyDropdownOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (isAutocompleteOpen && !searchWrapRef.current?.contains(e.target as Node)) {
        setIsAutocompleteOpen(false);
      }
      if (isPropertyDropdownOpen && !propertyDropdownRef.current?.contains(e.target as Node)) {
        setIsPropertyDropdownOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAutocompleteOpen(false);
        setHighlightedIndex(-1);
        setIsPropertyDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isAutocompleteOpen, isPropertyDropdownOpen]);

  const navigateToMarket = (queryText: string) => {
    const params = new URLSearchParams();
    params.set("type", propertyType);
    const trimmed = queryText.trim();
    if (trimmed) {
      params.set("q", trimmed);
    }
    if (
      selectedSuggestion &&
      selectedSuggestion.suburbName.toLowerCase() === trimmed.toLowerCase()
    ) {
      params.set("sal", selectedSuggestion.salCode2021);
      params.set("state", selectedSuggestion.stateCode);
    }
    const targetUrl = `/market?${params.toString()}`;
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(targetUrl)}`);
      return;
    }
    router.push(targetUrl);
  };

  const handleSelectSuggestion = (item: AutocompleteSuggestion) => {
    setSearchQuery(item.suburbName);
    setSelectedSuggestion(item);
    setIsAutocompleteOpen(false);
    setHighlightedIndex(-1);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isAutocompleteOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && highlightedIndex >= 0 && suggestions[highlightedIndex]) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[highlightedIndex]!);
    }
  };

  const handleExploreSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    navigateToMarket(searchQuery);
  };

  return (
    <div className={styles.heroOuter}>
      <section className={styles.heroBox} aria-label="Hero">
        <div className={styles.heroBgClip} aria-hidden="true">
          <img src="/images/landing-hero-bg.png" alt="" className={styles.heroBgImg} />
          <div className={styles.heroBgVeil} />
        </div>

        {/* Navbar */}
        <header className={styles.navbar} data-node-id="983:18089">
          <Link href="/" className={styles.logo} aria-label="PropMark Home">
            Prop<span className={styles.logoAccent}>Mark</span>
          </Link>

          <nav className={styles.navLinks} aria-label="Primary Navigation">
            <a href="#about" className={styles.navLink}>
              About
            </a>
            <a href="#footer" className={styles.navLink}>
              Contact
            </a>
            <Link href={isAuthenticated ? "/market" : "/login"} className={styles.signInLink}>
              {isAuthenticated ? "Explore map" : "Sign in"}
            </Link>
          </nav>

          <div className={styles.navRightSlot}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 6H20M4 12H20M4 18H20"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </header>

        {/* Mobile / Tablet Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className={styles.mobileDrawer} role="dialog" aria-label="Mobile menu">
            <Link
              href={
                isAuthenticated
                  ? "/market?type=houses"
                  : `/login?next=${encodeURIComponent("/market?type=houses")}`
              }
              className={styles.navLink}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Houses
            </Link>
            <Link
              href={
                isAuthenticated
                  ? "/market?type=units"
                  : `/login?next=${encodeURIComponent("/market?type=units")}`
              }
              className={styles.navLink}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Units
            </Link>
            <a
              href="#about"
              className={styles.navLink}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              About
            </a>
            <a
              href="#footer"
              className={styles.navLink}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Contact
            </a>
            <Link
              href={isAuthenticated ? "/market" : "/login?next=%2Fmarket"}
              className={styles.exploreBtnMobile}
              style={{ display: "inline-flex", marginTop: 4 }}
            >
              Explore map
            </Link>
          </div>
        )}

        {/* Hero Center Content */}
        <div className={styles.heroContent} data-node-id="983:18102">
          <div className={styles.heroBadge}>
            <span className={styles.heroBadgeDot} aria-hidden="true" />
            <span>Australian Property Market Intelligence</span>
          </div>

          <h1 className={styles.heroHeadline}>
            Know the market before
            <br />
            you <span className={styles.heroHeadlineAccent}>make your move.</span>
          </h1>

          <p className={styles.heroSubheadline}>
            Explore median house and unit prices, year-on-year growth and suburb-level insights
            across every Australian state, all on one interactive map.
          </p>

          {/* Interactive Search Bar with Live Autocomplete */}
          <form
            ref={searchWrapRef}
            className={styles.searchBarWrap}
            onSubmit={handleExploreSubmit}
            role="combobox"
            aria-controls="landing-suburb-listbox"
            aria-expanded={isAutocompleteOpen}
            aria-haspopup="listbox"
          >
            <div className={styles.searchBar} data-node-id="983:18109">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                style={{ color: "var(--color-neutral-500)", flexShrink: 0 }}
                aria-hidden="true"
              >
                <path
                  d="M17.5 17.5L13.875 13.875M15.8333 9.16667C15.8333 12.8486 12.8486 15.8333 9.16667 15.8333C5.48477 15.8333 2.5 12.8486 2.5 9.16667C2.5 5.48477 5.48477 2.5 9.16667 2.5C12.8486 2.5 15.8333 5.48477 15.8333 9.16667Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <input
                id="landing-suburb-search"
                name="q"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedSuggestion(null);
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setIsAutocompleteOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search suburb, postcode or state"
                className={styles.searchInput}
                aria-label="Search suburb, postcode or state"
                aria-autocomplete="list"
              />

              <div className={styles.searchDivider} aria-hidden="true" />

              <div ref={propertyDropdownRef} className={styles.propertyTypeWrap}>
                <button
                  type="button"
                  className={styles.propertyTypeBtn}
                  onClick={() => setIsPropertyDropdownOpen((prev) => !prev)}
                  aria-label="Select property type"
                  aria-haspopup="listbox"
                  aria-expanded={isPropertyDropdownOpen}
                >
                  <span>{propertyType === "houses" ? "Houses" : "Units"}</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    style={{
                      transform: isPropertyDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform var(--transition-fast)",
                    }}
                  >
                    <path
                      d="M4 6L8 10L12 6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {isPropertyDropdownOpen && (
                  <div
                    className={styles.propertyTypeDropdown}
                    role="listbox"
                    aria-label="Property type options"
                  >
                    {(
                      [
                        { value: "houses", label: "Houses" },
                        { value: "units", label: "Units" },
                      ] as const
                    ).map((opt) => {
                      const isSelected = propertyType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setPropertyType(opt.value);
                            setIsPropertyDropdownOpen(false);
                          }}
                          className={`${styles.propertyTypeOption} ${
                            isSelected ? styles.propertyTypeOptionActive : ""
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && (
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                              <path
                                d="M11.6667 3.5L5.25004 9.91667L2.33337 7"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button type="submit" className={styles.exploreBtnDesktop}>
                <span>Explore map</span>
                <ArrowRightIcon size={18} />
              </button>
            </div>

            {isAutocompleteOpen && (
              <div
                id="landing-suburb-listbox"
                className={styles.autocompleteDropdown}
                role="listbox"
              >
                {isSearching && suggestions.length === 0 ? (
                  <div style={{ padding: "12px 20px", fontSize: "var(--font-size-14)", color: "var(--color-text-muted)" }}>
                    Searching suburbs…
                  </div>
                ) : (
                  suggestions.map((item, idx) => {
                    const parts = getHighlightParts(item.suburbName, searchQuery);
                    const isActive = idx === highlightedIndex;
                    return (
                      <button
                        key={item.salCode2021}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleSelectSuggestion(item)}
                        className={`${styles.autocompleteOption} ${
                          isActive ? styles.autocompleteOptionActive : ""
                        }`}
                      >
                        <span style={{ fontSize: "var(--font-size-14)", fontWeight: 500, color: "var(--color-text)" }}>
                          {parts.map((part, pIdx) =>
                            part.match ? (
                              <strong key={pIdx} style={{ color: "var(--color-primary-900)", fontWeight: 700 }}>
                                {part.value}
                              </strong>
                            ) : (
                              <span key={pIdx}>{part.value}</span>
                            ),
                          )}
                        </span>
                        <span style={{ fontSize: "var(--font-size-12)", color: "var(--color-text-muted)" }}>
                          {item.stateCode}
                          {item.postcode ? ` · ${item.postcode}` : ""}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            <button type="submit" className={styles.exploreBtnMobile}>
              <span>Explore map</span>
              <ArrowRightIcon size={18} />
            </button>
          </form>
        </div>

        <div />
      </section>
    </div>
  );
};
