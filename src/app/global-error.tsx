"use client";

import React, { useEffect } from "react";
import { ErrorStatePage } from "@/components/errors/ErrorStatePage";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <ErrorStatePage
          code="500"
          title="Internal server error"
          description="Something unexpected happened on our end. Please reload or return to the home page."
          onRetry={() => reset()}
          secondaryHref="/"
          secondaryLabel="Back to Home"
        />
      </body>
    </html>
  );
}
