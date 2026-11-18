"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
}

export interface SearchableDropdownProps {
  value?: string;
  values?: string[];
  multiSelect?: boolean;
  options: DropdownOption[];
  onChange?: (value: string) => void;
  onValuesChange?: (values: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  icon?: React.ReactNode;
  width?: number | string;
  minMenuWidth?: number | string;
  maxMenuHeight?: number;
  dataNodeId?: string;
  dataName?: string;
  id?: string;
}

export function getInitialOrderedOptions(
  options: DropdownOption[],
  selectedValues: string[],
): DropdownOption[] {
  const selectedSet = new Set(selectedValues.filter(Boolean));
  if (selectedSet.size === 0) return options;

  const allOption = options.find((opt) => opt.value === "");
  const otherOptions = options.filter((opt) => opt.value !== "");

  const selectedList: DropdownOption[] = [];
  const unselectedList: DropdownOption[] = [];

  for (const opt of otherOptions) {
    if (selectedSet.has(opt.value)) {
      selectedList.push(opt);
    } else {
      unselectedList.push(opt);
    }
  }

  return [
    ...(allOption ? [allOption] : []),
    ...selectedList,
    ...unselectedList,
  ];
}

export function SearchableDropdown({
  value,
  values,
  multiSelect = false,
  options,
  onChange,
  onValuesChange,
  disabled = false,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  emptyMessage = "No results found",
  icon,
  width = "100%",
  minMenuWidth = 260,
  maxMenuHeight = 260,
  dataNodeId,
  dataName,
  id,
}: SearchableDropdownProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [hoveredOpt, setHoveredOpt] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentValues = useMemo(() => {
    if (multiSelect) {
      if (values !== undefined) return values;
      return value ? [value] : [];
    }
    return value ? [value] : [];
  }, [multiSelect, value, values]);

  const [orderedOptions, setOrderedOptions] = useState<DropdownOption[]>(() =>
    getInitialOrderedOptions(options, currentValues),
  );

  // Close on outside click or Escape key
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // When dropdown opens, freeze/snapshot the option order with selected items at top
  const prevOpenRef = useRef(open);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setSearchTerm("");
      setHoveredOpt(null);
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });

      const currentlySelected = multiSelect
        ? values ?? (value ? [value] : [])
        : value ? [value] : [];
      setOrderedOptions(getInitialOrderedOptions(options, currentlySelected));
    }
    prevOpenRef.current = open;
  }, [open, options, multiSelect, value, values]);

  // When closed, keep orderedOptions updated with options and current selections
  useEffect(() => {
    if (!open) {
      const currentlySelected = multiSelect
        ? values ?? (value ? [value] : [])
        : value ? [value] : [];
      setOrderedOptions(getInitialOrderedOptions(options, currentlySelected));
    }
  }, [options, open, multiSelect, value, values]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const displayLabel = useMemo(() => {
    if (multiSelect) {
      if (currentValues.length === 0) return placeholder;
      if (currentValues.length === 1) {
        const found = options.find((opt) => opt.value === currentValues[0]);
        return found?.label || currentValues[0];
      }
      return `${currentValues.length} suburbs selected`;
    }
    if (value === "All Australia" && placeholder === "All States") {
      return "All States";
    }
    return selectedOption?.label || placeholder;
  }, [multiSelect, currentValues, options, placeholder, selectedOption, value]);

  const hasSelection = multiSelect ? currentValues.length > 0 : Boolean(value);

  const filteredOptions = useMemo(() => {
    const trimmed = searchTerm.trim().toLowerCase();
    if (!trimmed) return orderedOptions;
    return orderedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        opt.value.toLowerCase().includes(trimmed),
    );
  }, [orderedOptions, searchTerm]);

  const handleOptionClick = (optValue: string) => {
    if (!multiSelect) {
      onChange?.(optValue);
      setOpen(false);
      return;
    }

    // In multi-select mode:
    if (optValue === "") {
      // "All Suburb" option clears specific suburbs
      onValuesChange?.([]);
      return;
    }

    const isAlreadySelected = currentValues.includes(optValue);
    const nextValues = isAlreadySelected
      ? currentValues.filter((v) => v !== optValue)
      : [...currentValues, optValue];

    onValuesChange?.(nextValues);
  };

  const isOptionSelected = (optValue: string) => {
    if (multiSelect) {
      if (optValue === "") return currentValues.length === 0;
      return currentValues.includes(optValue);
    }
    return optValue === value;
  };

  return (
    <div
      ref={containerRef}
      id={id}
      style={{
        position: "relative",
        zIndex: open ? 10 : undefined,
        width,
        boxSizing: "border-box",
      }}
      data-node-id={dataNodeId}
      data-name={dataName}
    >
      {/* Trigger Button (Figma 375:36379 & 596:25717) */}
      <button
        type="button"
        disabled={disabled}
        style={{
          display: "flex",
          width: "100%",
          height: 32,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "0 12px",
          border: "1px solid var(--color-border, #E9E9E9)",
          borderRadius: 8,
          background: disabled ? "var(--color-neutral-50, #F4F5FA)" : "var(--color-bg, #FFFFFF)",
          color: disabled ? "var(--color-text-muted, #909090)" : "var(--color-text, #212121)",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.7 : 1,
          fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
          fontSize: 14,
          fontWeight: 500,
          outline: "none",
          boxSizing: "border-box",
          transition: "border-color var(--transition-fast), background-color var(--transition-fast)",
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
            overflow: "hidden",
          }}
        >
          {icon && (
            <span
              style={{
                display: "flex",
                alignItems: "center",
                flexShrink: 0,
                color: "var(--color-text-muted)",
              }}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              fontSize: 14,
              fontWeight: 500,
              color: hasSelection && !disabled ? "var(--color-text, #212121)" : "var(--color-text-muted, #909090)",
            }}
          >
            {displayLabel}
          </span>
          {multiSelect && currentValues.length > 1 && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "1px 6px",
                borderRadius: 10,
                background: "var(--color-primary-50, #FEF0E9)",
                color: "var(--color-primary-900, #F46523)",
                fontSize: 11,
                fontWeight: 700,
                lineHeight: "14px",
                flexShrink: 0,
              }}
            >
              {currentValues.length}
            </span>
          )}
        </div>

        <div
          style={{
            width: 16,
            height: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--transition-fast)",
            color: "var(--color-text-muted, #909090)",
          }}
          data-name="icon/chevron-down"
          aria-hidden="true"
        >
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path
              d="M1 1L5 5L9 1"
              stroke="#212121"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </button>

      {/* Dropdown Menu (Figma 599:31145 & 599:41722) */}
      {open && !disabled && (
        <div
          style={{
            position: "absolute",
            zIndex: "var(--z-tooltip, 700)",
            top: "calc(100% + 4px)",
            left: 0,
            width: "100%",
            minWidth: minMenuWidth,
            padding: 4,
            border: "1px solid #E9E9E9",
            borderRadius: 8,
            background: "#FFFFFF",
            boxShadow: "0px 4px 6.1px 0px rgba(0, 0, 0, 0.09)",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            gap: 0,
          }}
          role="listbox"
          data-node-id={dataNodeId}
          data-name={dataName}
        >
          {/* Search Bar (Figma 116:94) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              height: 32,
              padding: "0 12px",
              border: "1px solid #E9E9E9",
              borderRadius: 8,
              background: "#FFFFFF",
              boxSizing: "border-box",
              flexShrink: 0,
              marginBottom: 4,
            }}
            data-node-id="116:94"
            data-name="Search Bar"
          >
            {/* Search Icon (Figma 116:95) */}
            <div
              style={{
                width: 16,
                height: 16,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              data-node-id="116:95"
              data-name="icon/search"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="7" cy="7" r="4.5" stroke="#909090" strokeWidth="1.5" />
                <path d="M10.5 10.5L14 14" stroke="#909090" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>

            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={searchPlaceholder}
              style={{
                width: "100%",
                height: "100%",
                border: "none",
                background: "transparent",
                outline: "none",
                fontSize: 14,
                lineHeight: "20px",
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                color: "#212121",
                padding: 0,
              }}
              aria-label={searchPlaceholder}
              data-node-id="116:99"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  searchInputRef.current?.focus();
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#909090",
                  cursor: "pointer",
                  padding: 2,
                  display: "flex",
                  alignItems: "center",
                }}
                aria-label="Clear search"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          {/* Options List */}
          <div
            style={{
              maxHeight: maxMenuHeight,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 0,
            }}
          >
            {filteredOptions.length === 0 ? (
              <div
                style={{
                  padding: "16px 12px",
                  fontSize: 14,
                  lineHeight: "20px",
                  fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                  color: "#909090",
                  textAlign: "center",
                }}
              >
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = isOptionSelected(opt.value);
                const isHovered = hoveredOpt === opt.value;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleOptionClick(opt.value)}
                    onMouseEnter={() => setHoveredOpt(opt.value)}
                    onMouseLeave={() => setHoveredOpt(null)}
                    style={{
                      display: "flex",
                      width: "100%",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "8px 12px",
                      border: "none",
                      borderRadius: 4,
                      background: isHovered ? "var(--color-primary-900, #F46523)" : "transparent",
                      color: isHovered ? "#FFFFFF" : "#212121",
                      fontWeight: isSelected ? 600 : 400,
                      fontSize: 14,
                      lineHeight: "20px",
                      fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                      cursor: "pointer",
                      textAlign: "left",
                      boxSizing: "border-box",
                      transition: "background-color 120ms ease, color 120ms ease",
                    }}
                    data-name="Dropdown / Option"
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        flex: 1,
                      }}
                    >
                      {opt.label}
                    </span>

                    {/* Checkmark icon for selected option matching Figma 599:31145 & 599:41722 */}
                    {isSelected && (
                      <div
                        style={{
                          width: 16,
                          height: 16,
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                        data-name="check"
                        aria-hidden="true"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path
                            d="M3.5 8.5L6.5 11.5L12.5 4.5"
                            stroke={isHovered ? "#FFFFFF" : "var(--color-primary-900, #F46523)"}
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Multi-select Done Toolbar */}
          {multiSelect && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 8px",
                borderTop: "1px solid #E9E9E9",
                marginTop: 4,
                fontSize: 12,
                color: "var(--color-text-muted, #909090)",
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
              }}
            >
              <span>
                {currentValues.length === 0
                  ? "All suburbs"
                  : `${currentValues.length} selected`}
              </span>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                {currentValues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onValuesChange?.([])}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--color-danger-900, #D93333)",
                      fontSize: 12,
                      cursor: "pointer",
                      padding: 0,
                      fontWeight: 600,
                    }}
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  style={{
                    border: "none",
                    background: "var(--color-primary-900, #F46523)",
                    color: "#FFFFFF",
                    fontSize: 12,
                    cursor: "pointer",
                    padding: "3px 10px",
                    borderRadius: 4,
                    fontWeight: 600,
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
