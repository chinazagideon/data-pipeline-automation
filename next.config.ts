import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["@react-pdf/renderer", "pdfkit", "exceljs"],
  outputFileTracingIncludes: {
    "/api/export": [
      "./node_modules/pdfkit/js/standard-fonts/**/*",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/standard-fonts/**/*",
      "./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/data/**/*",
    ],
  },
};

export default nextConfig;
