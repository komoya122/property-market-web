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
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  // Focus search input when opened
  useEffect(() => {
    if (open) {
      setSearchTerm("");
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [open]);

  const currentValues = useMemo(() => {
    if (multiSelect) {
      if (values !== undefined) return values;
      return value ? [value] : [];
    }
    return value ? [value] : [];
  }, [multiSelect, value, values]);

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
    return selectedOption?.label || placeholder;
  }, [multiSelect, currentValues, options, placeholder, selectedOption]);

  const hasSelection = multiSelect ? currentValues.length > 0 : Boolean(value);

  const filteredOptions = useMemo(() => {
    const trimmed = searchTerm.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        opt.value.toLowerCase().includes(trimmed),
    );
  }, [options, searchTerm]);

  const handleOptionClick = (optValue: string) => {
    if (!multiSelect) {
      onChange?.(optValue);
      setOpen(false);
      return;
    }

    // In multi-select mode:
    if (optValue === "") {
      // "All Suburbs" option clears specific suburbs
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
        width,
        boxSizing: "border-box",
      }}
      data-node-id={dataNodeId}
      data-name={dataName}
    >
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        style={{
          display: "flex",
          width: "100%",
          height: 36,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "0 10px",
          border: "1px solid var(--color-border)",
          borderRadius: 8,
          background: disabled ? "var(--color-neutral-50, #F4F5FA)" : "var(--color-bg)",
          color: disabled ? "var(--color-text-muted)" : "var(--color-text)",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
          fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
          fontSize: 13,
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
              fontSize: 13,
              fontWeight: 500,
              color: hasSelection ? "var(--color-text)" : "var(--color-text-muted)",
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

        <span
          style={{
            display: "flex",
            alignItems: "center",
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--transition-fast)",
            color: "var(--color-text-muted)",
          }}
          aria-hidden="true"
        >
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path
              d="M1 1L5 5L9 1"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {/* Dropdown Menu (Figma 599:31145 & 599:41722) */}
      {open && !disabled && (
        <div
          style={{
            position: "absolute",
            zIndex: 150,
            top: "calc(100% + 4px)",
            left: 0,
            width: "100%",
            minWidth: minMenuWidth,
            padding: 4,
            border: "1px solid #E9E9E9",
            borderRadius: 8,
            background: "var(--color-bg, #FFFFFF)",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
          role="listbox"
        >
          {/* Search Bar (Figma 116:94) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              height: 32,
              padding: "0 10px",
              border: "1px solid #E9E9E9",
              borderRadius: 8,
              background: "var(--color-bg, #FFFFFF)",
              boxSizing: "border-box",
              flexShrink: 0,
            }}
          >
            {/* Search Icon */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#909090"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ flexShrink: 0 }}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>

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
                fontSize: 13,
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                color: "var(--color-text, #212121)",
                padding: 0,
              }}
              aria-label={searchPlaceholder}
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

          {/* Multi-select Header Toolbar */}
          {multiSelect && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "4px 8px",
                borderBottom: "1px solid var(--color-border, #E9E9E9)",
                fontSize: 11,
                color: "var(--color-text-muted)",
              }}
            >
              <span>
                {currentValues.length === 0
                  ? "All suburbs included"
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
                      fontSize: 11,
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
                    background: "transparent",
                    color: "var(--color-primary-900, #F46523)",
                    fontSize: 11,
                    cursor: "pointer",
                    padding: 0,
                    fontWeight: 600,
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Options List */}
          <div
            style={{
              maxHeight: maxMenuHeight,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 1,
            }}
          >
            {filteredOptions.length === 0 ? (
              <div
                style={{
                  padding: "16px 12px",
                  fontSize: 13,
                  color: "var(--color-text-muted, #909090)",
                  textAlign: "center",
                }}
              >
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = isOptionSelected(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleOptionClick(opt.value)}
                    style={{
                      display: "flex",
                      width: "100%",
                      minHeight: 34,
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "7px 10px",
                      border: "none",
                      borderRadius: 4,
                      background: isSelected ? "var(--color-primary-50, #FEF0E9)" : "transparent",
                      color: isSelected ? "var(--color-primary-900, #F46523)" : "var(--color-text, #212121)",
                      fontWeight: isSelected ? 600 : 400,
                      fontSize: 13,
                      fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                      cursor: "pointer",
                      textAlign: "left",
                      boxSizing: "border-box",
                      transition: "background-color var(--transition-fast)",
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.04)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      {/* Checkbox indicator for multi-select */}
                      {multiSelect && opt.value !== "" && (
                        <div
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: 3,
                            border: isSelected
                              ? "1.5px solid var(--color-primary-900, #F46523)"
                              : "1.5px solid #D1D5DB",
                            background: isSelected ? "var(--color-primary-900, #F46523)" : "transparent",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            boxSizing: "border-box",
                          }}
                        >
                          {isSelected && (
                            <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                              <path
                                d="M1 3.5L3.2 5.5L8 1"
                                stroke="#FFFFFF"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                      )}
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {opt.label}
                      </span>
                    </div>

                    {/* Checkmark icon for single-select (Figma 116:65) */}
                    {!multiSelect && isSelected && (
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          color: "var(--color-primary-900, #F46523)",
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                        data-name="check"
                      >
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                          <path
                            d="M3.5 8.5L6.5 11.5L12.5 4.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
