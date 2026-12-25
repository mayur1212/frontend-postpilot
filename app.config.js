module.exports = ({ config }) => {
  const localHttp = process.env.POSTPILOT_ALLOW_HTTP === "1" && process.env.EAS_BUILD_PROFILE !== "production";
  return {
    ...config,
    plugins: [...config.plugins, ["expo-build-properties", { android: { usesCleartextTraffic: localHttp } }]],
    ios: localHttp ? {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
        NSLocalNetworkUsageDescription: "Connect to your PostPilot API over the local network during development.",
      },
    } : config.ios,
  };
};
