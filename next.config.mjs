/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
    ],
  },
  // This section fixes the "Body exceeded 1 MB limit" error
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb", 
    },
  },
};

export default nextConfig;