const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

function getRequestedPort() {
  const portFlagIndex = process.argv.findIndex((arg) => arg === "--port" || arg === "-p");
  if (portFlagIndex !== -1 && process.argv[portFlagIndex + 1]) {
    return process.argv[portFlagIndex + 1];
  }

  return process.env.PORT || process.env.npm_config_port || null;
}

module.exports = (phase) => {
  const requestedPort = getRequestedPort();

  /** @type {import('next').NextConfig} */
  const nextConfig = {
    reactStrictMode: true,
  };

  // Running multiple Next dev servers against the same repo can corrupt the shared
  // `.next` output directory and surface missing-chunk runtime errors. Give each
  // dev port its own dist dir so parallel sessions stay isolated.
  if (phase === PHASE_DEVELOPMENT_SERVER && requestedPort) {
    nextConfig.distDir = `.next-dev-${requestedPort}`;
  }

  return nextConfig;
};
