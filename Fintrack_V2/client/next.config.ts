import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Swagger is served by the API, not this app.
  redirects: async () => [{ source: '/docs/api', destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/docs`, permanent: false }],
};

export default nextConfig;
