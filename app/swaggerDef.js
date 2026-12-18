// Single source of truth for the version shown in the Swagger UI badge and the
// `npm start` banner. CI sets it from the git tag at image build time.
const { version } = require("../package.json");

module.exports = {
  definition: {
    info: {
      // API informations (required)
      title: "ERDDAP Proxy API", // Title (required)
      version, // Version (required)
      description:
        "Proxy API to process and serve ERDDAP, buoy telemetry, and BreathePVD data", // Description (optional)
    },
    basePath: "/", // Base path (optional),
  },
  apis: ["app/routes/**/*.js"],
};
