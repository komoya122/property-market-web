"use client";

import React, { useEffect } from "react";
import { ErrorStatePage } from "@/components/errors/ErrorStatePage";

export default function RootErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error:", error);
  }, [error]);

  return (
    <ErrorStatePage
      code="500"
      title="Something went wrong"
      description="We encountered an unexpected server or database error. Please try again in a moment."
      onRetry={() => reset()}
      secondaryHref="/"
      secondaryLabel="Back to Home"
    />
  );
}
