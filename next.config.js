/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3', 'pdfkit'],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : []),
        { 'better-sqlite3': 'commonjs better-sqlite3', pdfkit: 'commonjs pdfkit' },
      ];
    }
    return config;
  },
};

module.exports = nextConfig;
