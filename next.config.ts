import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  devIndicators: false,
  experimental: { cpus: 3 },
};

export default config;
