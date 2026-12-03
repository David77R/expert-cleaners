import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  outputFileTracingIncludes: { "/api/appointments/[id]/receipt/image": ["./src/server/fonts/*.woff"] },
};

export default nextConfig;
