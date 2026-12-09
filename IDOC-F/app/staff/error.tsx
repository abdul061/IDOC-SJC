"use client";

import { RouteErrorView } from "../components/RouteBoundary";

export default function StaffError({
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
      title="Staff portal error"
      backHref="/staff"
      backLabel="Back to dashboard"
    />
  );
}
