"use client";

import { useEffect } from "react";

export function ViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    // Counting is not essential, so a failure is ignored.
    fetch("/api/views", {
      method: "POST",
      body: JSON.stringify({ propertyId }),
    }).catch(() => {});
  }, [propertyId]);
  return null;
}
