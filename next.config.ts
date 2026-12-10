import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // image Docker gọn: chỉ chép file cần chạy (F2, xem Dockerfile)
  cacheComponents: true,
  experimental: {
    authInterrupts: true, // forbidden() cho trang quản trị (C1)
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
