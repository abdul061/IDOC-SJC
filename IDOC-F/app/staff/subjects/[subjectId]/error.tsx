"use client";

import { RouteErrorView } from "../../../components/RouteBoundary";

export default function StaffSubjectError({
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
      title="Unable to load subject workspace"
      backHref="/staff/subjects"
      backLabel="Back to subjects"
    />
  );
}
