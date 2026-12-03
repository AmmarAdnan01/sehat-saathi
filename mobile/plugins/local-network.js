const { withAndroidManifest } = require("expo/config-plugins");
module.exports = (config) =>
  withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application[0].$;
    if (process.env.SEHAT_LOCAL_QA === "1")
      application["android:usesCleartextTraffic"] = "true";
    else delete application["android:usesCleartextTraffic"];
    return config;
  });
