/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: []
  },
  async rewrites() {
    const backendBase = process.env.BACKEND_INTERNAL_URL ?? "http://localhost:8000";
    return [
      {
        source: "/backend-api/:path*",
        destination: `${backendBase}/:path*`
      }
    ];
  }
};

export default nextConfig;
