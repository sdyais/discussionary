import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel 部署需要
  output: undefined,
  serverExternalPackages: ["bcryptjs"],
};

export default nextConfig;
