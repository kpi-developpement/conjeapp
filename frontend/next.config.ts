import type { NextConfig } from "next";

const API = process.env.API_URL ?? "http://localhost:8090";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  // Proxy /api/* vers Spring Boot (pas de souci CORS côté navigateur)
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/api/:path*` }];
  },
};

export default nextConfig;
