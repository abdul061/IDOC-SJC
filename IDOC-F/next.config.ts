import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: 'export' removed to support dynamic routes with useParams
  // For static export, dynamic routes require generateStaticParams()
  // which is incompatible with client-side data fetching
};

export default nextConfig;