import type { NextConfig } from "next";

// Allow the app to be reached through an ngrok tunnel (for sharing the demo).
// Next blocks cross-origin dev assets AND server-action requests whose Origin
// doesn't match the host — both need the tunnel domains allowlisted.
const tunnelOrigins = [
  "*.ngrok-free.app",
  "*.ngrok-free.dev",
  "*.ngrok.app",
  "*.ngrok.io",
];

const nextConfig: NextConfig = {
  allowedDevOrigins: tunnelOrigins,
  experimental: {
    serverActions: {
      allowedOrigins: tunnelOrigins,
    },
  },
};

export default nextConfig;
