"use client";

import { RouteErrorView } from "../../../components/RouteBoundary";

export default function StudentSubjectError({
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
      title="Unable to load subject"
      backHref="/student/subjects"
      backLabel="Back to subjects"
    />
  );
}
