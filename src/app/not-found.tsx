import React from "react";
import { ErrorStatePage } from "@/components/errors/ErrorStatePage";

export default function NotFoundPage() {
  return (
    <ErrorStatePage
      code="404"
      title="Page not found"
      description="The page you're looking for doesn't exist or has been moved."
      primaryHref="/"
      primaryLabel="Back to Home"
      secondaryHref="/market"
      secondaryLabel="Explore Market"
    />
  );
}
