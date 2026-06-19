/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  basePath: '/cairn',
  reactStrictMode: true,
};

module.exports = nextConfig;
