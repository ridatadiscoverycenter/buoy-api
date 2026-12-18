// Builds the Swagger spec from the `@swagger` JSDoc blocks in the route files.
// This replaces swagger-jsdoc, which pins a vulnerable version of glob.
const fs = require("fs");
const YAML = require("yaml");

const JSDOC_REGEX = /\/\*\*([\s\S]*?)\*\//g;
const SWAGGER_TAG_REGEX = /^@swagger[ \t]*\n?/;

// Pull the YAML out of each `@swagger` block, stripping the leading ` * `
// from every line so the YAML indentation is preserved.
const extractYaml = (source) =>
  [...source.matchAll(JSDOC_REGEX)]
    .map(([, body]) =>
      body
        .split("\n")
        .map((line) => line.replace(/^\s*\* ?/, ""))
        .join("\n")
        .trim()
    )
    .filter((body) => SWAGGER_TAG_REGEX.test(body))
    .map((body) => body.replace(SWAGGER_TAG_REGEX, ""));

module.exports = ({ definition, apis }) => {
  const spec = {
    swagger: "2.0",
    ...structuredClone(definition),
  };
  for (const key of [
    "paths",
    "definitions",
    "responses",
    "parameters",
    "securityDefinitions",
  ]) {
    spec[key] = spec[key] ?? {};
  }
  spec.tags = spec.tags ?? [];

  const files = apis.flatMap((pattern) => fs.globSync(pattern)).sort();
  for (const file of files) {
    for (const yaml of extractYaml(fs.readFileSync(file, "utf8"))) {
      const doc = YAML.parse(yaml);
      for (const [path, operations] of Object.entries(doc ?? {})) {
        spec.paths[path] = { ...spec.paths[path], ...operations };
      }
    }
  }

  return spec;
};
