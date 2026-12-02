import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PROTOTYPE (issue #38): lets a phone on the home network load the dev server's assets.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
};

export default nextConfig;
