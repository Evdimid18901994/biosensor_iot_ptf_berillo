import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained .next/standalone folder for the Docker runner stage
  output: 'standalone',
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
