import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      fs: "./stubs/fs.js",
      os: "./stubs/fs.js",
    },
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: path.resolve("./stubs/fs.js"),
        os: path.resolve("./stubs/fs.js"),
      };
    }
    return config;
  },
};

export default nextConfig;
