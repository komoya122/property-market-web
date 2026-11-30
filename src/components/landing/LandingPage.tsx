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

const MARKET_BARS = [
  { height: 90, color: "var(--color-primary-300)" },
  { height: 130, color: "var(--color-primary-500)" },
  { height: 70, color: "var(--color-primary-300)" },
  { height: 150, color: "var(--color-primary-600)" },
  { height: 110, color: "var(--color-primary-500)" },
  { height: 180, color: "var(--color-primary-700)" },
  { height: 140, color: "var(--color-primary-800)" },
  { height: 210, color: "var(--color-primary-900)" },
];

const FEATURE_SCORECARDS = [
  { suburb: "Bahrs Scrub", region: "Brisbane, QLD", score: 87 },
  { suburb: "Acacia Ridge", region: "Brisbane, QLD", score: 86 },
  { suburb: "Coopers Plains", region: "Brisbane, QLD", score: 86 },
];

const ADVANTAGE_ROWS = [
  {
    num: "01",
    title: "Suburb-level pricing",
    desc: "Median house and unit prices for every suburb, not just city averages.",
    href: "/market",
  },
  {
    num: "02",
    title: "Year-on-year trends",
    desc: "See how each suburb has moved against the previous year, with sales volume alongside.",
    href: "/market",
  },
  {
    num: "03",
    title: "Houses and Units",
    desc: "Switch property type in one click; each market keeps its own benchmarks and rankings.",
    href: "/market?type=units",
  },
  {
    num: "04",
    title: "Honest data coverage",
    desc: 'Suburbs without enough sales are marked "No published data" instead of being guessed.',
    href: "/market",
  },
  {
    num: "05",
    title: "Built for Australia",
    desc: "State, region and suburb hierarchy designed around Australian geography and IRSAD scores.",
    href: "/market",
  },
];

function ArrowRightIcon({ size = 16 }: { size?: number }) {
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

export const LandingPage: React.FC = () => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuggestion, setSelectedSuggestion] = useState<AutocompleteSuggestion | null>(null);
  const [propertyType, setPropertyType] = useState<"houses" | "units">("houses");
  const [isPropertyDropdownOpen, setIsPropertyDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTabletCard, setActiveTabletCard] = useState<number>(0);
  const [isSliderPaused, setIsSliderPaused] = useState<boolean>(false);
  const cardsGridRef = useRef<HTMLDivElement>(null);
  const propertyDropdownRef = useRef<HTMLDivElement>(null);

  const activeSlideRef = useRef<number>(0);

  // Auto-slider for the 3 feature cards in mobile viewport (<= 639px)
  useEffect(() => {
    if (typeof window === "undefined" || isSliderPaused) return;
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    if (!mediaQuery.matches) return;

    const timer = window.setInterval(() => {
      const nextIdx = (activeSlideRef.current + 1) % 3;
      activeSlideRef.current = nextIdx;
      const el = cardsGridRef.current;
      if (el && el.scrollWidth > el.clientWidth) {
        const cardWidth = el.scrollWidth / 3;
        el.scrollTo({ left: nextIdx * cardWidth, behavior: "smooth" });
      }
    }, 3500);

    return () => window.clearInterval(timer);
  }, [isSliderPaused]);

  const handleCardsScroll = () => {
    const el = cardsGridRef.current;
    if (!el || el.clientWidth === 0) return;
    const cardWidth = el.scrollWidth / 3;
    const idx = Math.round(el.scrollLeft / cardWidth);
    activeSlideRef.current = Math.max(0, Math.min(2, idx));
  };

  // Dashboard-aligned suburb autocomplete state
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);
  const searchWrapRef = useRef<HTMLFormElement>(null);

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
      if (
        isPropertyDropdownOpen &&
        !propertyDropdownRef.current?.contains(e.target as Node)
      ) {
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

  const navigateToMarket = (queryText: string, suggestionOverride?: AutocompleteSuggestion | null) => {
    const params = new URLSearchParams();
    params.set("type", propertyType);
    const trimmed = queryText.trim();
    if (trimmed) {
      params.set("q", trimmed);
    }
    const activeSuggestion =
      suggestionOverride !== undefined ? suggestionOverride : selectedSuggestion;
    if (
      activeSuggestion &&
      activeSuggestion.suburbName.toLowerCase() === trimmed.toLowerCase()
    ) {
      params.set("sal", activeSuggestion.salCode2021);
      params.set("state", activeSuggestion.stateCode);
    }
    router.push(`/market?${params.toString()}`);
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
    <div className={styles.pageRoot} data-node-id="983:18086" data-name="Landing">
      {/* 1) Hero Banner with Background Image & Veil */}
      <div className={styles.heroOuter}>
        <section className={styles.heroBox} aria-label="Hero">
          <div className={styles.heroBgClip} aria-hidden="true">
            <img
              src="/images/landing-hero-bg.png"
              alt=""
              className={styles.heroBgImg}
            />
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
              <Link href="/market" className={styles.signInLink}>
                Sign in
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
                href="/market?type=houses"
                className={styles.navLink}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Houses
              </Link>
              <Link
                href="/market?type=units"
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
                href="/market"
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
                <div className={styles.autocompleteDropdown} role="listbox">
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

      {/* 2) Intro Section */}
      <section className={styles.introSection} data-node-id="995:18182">
        <div className={styles.container}>
          <div className={styles.introRow}>
            <h2 className={styles.introHeadline}>
              Property intelligence,
              <br />
              made simple and precise.
            </h2>
            <p className={styles.introCopy}>
              PropMark turns Australian property data into one clear map. Compare suburbs, track
              year-on-year movement and decide with confidence.
            </p>
          </div>
        </div>
      </section>

      {/* 3) Advantages Cards */}
      <section className={styles.cardsSection} data-node-id="995:18192">
        <div className={styles.container}>
          <div
            ref={cardsGridRef}
            className={styles.cardsGrid}
            onScroll={handleCardsScroll}
            onTouchStart={() => setIsSliderPaused(true)}
            onTouchEnd={() => setIsSliderPaused(false)}
            onMouseEnter={() => setIsSliderPaused(true)}
            onMouseLeave={() => setIsSliderPaused(false)}
          >
            {/* Card 1: Interactive Map */}
            <article
              onClick={() => setActiveTabletCard(0)}
              className={`${styles.featureCard} ${styles.cardMap} ${
                activeTabletCard === 0
                  ? styles.featureCardExpanded
                  : styles.featureCardCollapsed
              }`}
              data-node-id="995:18195"
              aria-expanded={activeTabletCard === 0}
            >
              <span className={styles.tabletCollapsedLabel}>01</span>
              <p className={styles.cardEyebrow}>01 · Interactive map</p>
              <div className={styles.cardVisual}>
                <img
                  src="/images/landing-australia-states.svg"
                  alt="Australia States Map"
                  width={253}
                  height={235}
                />
              </div>
              <div className={styles.cardTextBlock}>
                <h3 className={styles.cardTitle}>Every suburb, one map</h3>
                <p className={styles.cardDesc}>
                  Move from state to suburb level and read median prices at a glance.
                </p>
              </div>
            </article>

            {/* Card 2: Market Movement */}
            <article
              onClick={() => setActiveTabletCard(1)}
              className={`${styles.featureCard} ${styles.cardMovement} ${
                activeTabletCard === 1
                  ? styles.featureCardExpanded
                  : styles.featureCardCollapsed
              }`}
              data-node-id="995:18223"
              aria-expanded={activeTabletCard === 1}
            >
              <span className={styles.tabletCollapsedLabel}>02</span>
              <p className={styles.cardEyebrow}>02 · Market movement</p>
              <div className={styles.barsVisual} aria-hidden="true">
                {MARKET_BARS.map((bar, idx) => (
                  <div
                    key={idx}
                    className={styles.barItem}
                    style={{ height: bar.height, backgroundColor: bar.color }}
                  />
                ))}
              </div>
              <div className={styles.cardTextBlock}>
                <h3 className={styles.cardTitle}>Year-on-year, not guesswork</h3>
                <p className={styles.cardDesc}>
                  Track price and sales volume against last year before you commit.
                </p>
              </div>
            </article>

            {/* Card 3: Scorecards */}
            <article
              onClick={() => setActiveTabletCard(2)}
              className={`${styles.featureCard} ${styles.cardScorecards} ${
                activeTabletCard === 2
                  ? styles.featureCardExpanded
                  : styles.featureCardCollapsed
              }`}
              data-node-id="995:18237"
              aria-expanded={activeTabletCard === 2}
            >
              <span className={styles.tabletCollapsedLabel}>03</span>
              <p className={styles.cardEyebrow}>03 · Suburb scorecards</p>
              <div className={styles.scoreListVisual}>
                {FEATURE_SCORECARDS.map((item) => (
                  <div key={item.suburb} className={styles.scoreRow}>
                    <div>
                      <div style={{ fontSize: "var(--font-size-14)", fontWeight: 600 }}>
                        {item.suburb}
                      </div>
                      <div style={{ fontSize: "var(--font-size-12)", opacity: 0.75 }}>
                        {item.region}
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: "var(--font-size-24)",
                        fontWeight: "var(--font-weight-medium)",
                      }}
                    >
                      {item.score}
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.cardTextBlock}>
                <h3 className={styles.cardTitle}>Scorecards that compare</h3>
                <p className={styles.cardDesc}>
                  Median, growth, yield and IRSAD side by side for any suburb.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 4) About & Stats */}
      <section id="about" className={styles.aboutSection} data-node-id="995:18258">
        <div className={styles.container}>
          <div className={styles.aboutRow}>
            <div>
              <span className={styles.aboutTag}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "var(--radius-full)",
                    backgroundColor: "var(--color-primary-900)",
                  }}
                  aria-hidden="true"
                />
                About PropMark
              </span>
            </div>

            <div className={styles.aboutRight}>
              <h2 className={styles.aboutStatement}>
                Guiding every property decision with precision, insight and market expertise.
              </h2>
              <p className={styles.aboutCopy}>
                PropMark brings suburb-level pricing, growth and demographic signals into a single,
                readable view, so buyers, investors and agents can compare markets without wading
                through spreadsheets.
              </p>
              <Link href="/market" className={styles.darkPillBtn}>
                <span>Learn more about us</span>
                <span className={styles.btnArrowCircleLight}>
                  <ArrowRightIcon size={14} />
                </span>
              </Link>
            </div>
          </div>

          <div className={styles.statsGrid} data-node-id="995:18274">
            <div className={styles.statItem}>
              <p className={styles.statValue}>1,300+</p>
              <p className={styles.statLabel}>Suburbs covered</p>
            </div>
            <div className={styles.statItem}>
              <p className={styles.statValue}>8</p>
              <p className={styles.statLabel}>States &amp; territories</p>
            </div>
            <div className={styles.statItem}>
              <p className={styles.statValue}>2</p>
              <p className={styles.statLabel}>Property types</p>
            </div>
            <div className={styles.statItem}>
              <p className={styles.statValue}>2026</p>
              <p className={styles.statLabel}>Latest data year</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5) Advantages List */}
      <section className={styles.listSection} data-node-id="996:18181">
        <div className={styles.container}>
          <div className={styles.listHeader}>
            <h2 className={styles.listHeadline}>
              Everything you need to
              <br />
              read the market.
            </h2>
            <p className={styles.listSubcopy}>
              Built around how Australian property is actually bought, sold and compared.
            </p>
          </div>

          <div>
            {ADVANTAGE_ROWS.map((row) => (
              <Link key={row.num} href={row.href} className={styles.listRow}>
                <span className={styles.listNum}>{row.num}</span>
                <h3 className={styles.listTitle}>{row.title}</h3>
                <p className={styles.listDesc}>{row.desc}</p>
                <span className={styles.listRowArrow} aria-hidden="true">
                  <ArrowRightIcon size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6) CTA Banner */}
      <section className={styles.ctaSection} data-node-id="996:18226">
        <div className={styles.container}>
          <div className={styles.ctaBanner}>
            <div className={styles.ctaLeft}>
              <h2 className={styles.ctaHeadline}>
                Start exploring the
                <br />
                Australian market.
              </h2>
              <p className={styles.ctaCopy}>
                Search any suburb and see prices, growth and scores in seconds.
              </p>
              <Link href="/market" className={styles.whitePillBtn}>
                <span>Explore the map</span>
                <span className={styles.btnArrowCircleOrange}>
                  <ArrowRightIcon size={14} />
                </span>
              </Link>
            </div>

            <img
              src="/images/landing-pixel-map.svg"
              alt="Australian market pixel map"
              width={360}
              height={342}
              className={styles.ctaPixelMap}
            />
          </div>
        </div>
      </section>

      {/* 7) Footer */}
      <footer id="footer" className={styles.footer} data-node-id="996:18238">
        <div className={styles.container}>
          <div className={styles.footerTop}>
            <div className={styles.footerBrand}>
              <Link href="/" className={styles.logo}>
                Prop<span className={styles.logoAccent}>Mark</span>
              </Link>
              <p style={{ margin: 0, fontSize: "var(--font-size-14)", color: "var(--color-neutral-600)", lineHeight: "20px" }}>
                Australian property market intelligence, one clear map.
              </p>
            </div>

            <div className={styles.footerLinksWrap}>
              <div className={styles.footerCol}>
                <p className={styles.footerColTitle}>Product</p>
                <Link href="/market?type=houses" className={styles.footerLink}>
                  Houses
                </Link>
                <Link href="/market?type=units" className={styles.footerLink}>
                  Units
                </Link>
                <Link href="/market" className={styles.footerLink}>
                  Suburb profile
                </Link>
                <a href="#about" className={styles.footerLink}>
                  Methodology
                </a>
              </div>

              <div className={styles.footerCol}>
                <p className={styles.footerColTitle}>Company</p>
                <a href="#about" className={styles.footerLink}>
                  About
                </a>
                <a href="#footer" className={styles.footerLink}>
                  Contact
                </a>
                <a href="#footer" className={styles.footerLink}>
                  Careers
                </a>
              </div>

              <div className={styles.footerCol}>
                <p className={styles.footerColTitle}>Legal</p>
                <a href="#footer" className={styles.footerLink}>
                  Privacy
                </a>
                <a href="#footer" className={styles.footerLink}>
                  Terms
                </a>
                <a href="#footer" className={styles.footerLink}>
                  Data sources
                </a>
              </div>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <p style={{ margin: 0 }}>© 2026 PropMark. All rights reserved.</p>
            <p style={{ margin: 0 }}>Data is indicative only and is not financial advice.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
