import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  reactCompiler: true,
  images: { unoptimized: true },
};

export default nextConfig;
