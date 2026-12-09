"use client";

import { RouteErrorView } from "../components/RouteBoundary";

export default function HODError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorView
      error={error}
      reset={reset}
      title="HOD portal error"
      backHref="/hod"
      backLabel="Back to dashboard"
    />
  );
}
