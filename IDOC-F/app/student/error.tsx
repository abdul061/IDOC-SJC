"use client";

import { RouteErrorView } from "../components/RouteBoundary";

export default function StudentError({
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
      title="Student portal error"
      backHref="/student"
      backLabel="Back to dashboard"
    />
  );
}
