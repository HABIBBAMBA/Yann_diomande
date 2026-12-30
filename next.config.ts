import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // Garantit qu'aucune variable secrète serveur n'est exposée au client
  env: {},
};

export default nextConfig;
