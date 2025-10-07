import type { NextConfig } from "next";

const remotePatterns: Array<{
  protocol?: "http" | "https";
  hostname: string;
  port?: string;
  pathname?: string;
}> = [];

const prestashopApiUrl = process.env.PRESTASHOP_API_URL;
if (prestashopApiUrl) {
  try {
    const parsed = new URL(prestashopApiUrl);
    const hostname = parsed.hostname;
    const protocol = parsed.protocol.replace(":", "");
    const protocols = protocol === "http" || protocol === "https" ? [protocol] : ["https", "http"];

    for (const item of protocols) {
      remotePatterns.push({
        protocol: item,
        hostname,
        pathname: "/**",
      });
    }
  } catch (error) {
    console.warn(
      "Invalid PRESTASHOP_API_URL detected while configuring remote image patterns",
      error,
    );
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns,
  },
};

export default nextConfig;
