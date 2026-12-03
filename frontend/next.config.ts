import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Menghasilkan server mandiri di .next/standalone agar image Docker kecil dan hemat RAM.
  output: "standalone",
};

export default nextConfig;
