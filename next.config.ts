import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: "30mb",
  },
  serverExternalPackages: [
    "docx",
    "pptxgenjs",
    "tesseract.js",
    "@tesseract.js-data/eng",
    "@tesseract.js-data/ara",
  ],
};

export default nextConfig;
