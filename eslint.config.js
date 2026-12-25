const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expo,
  { ignores: ["dist/**", ".expo/**", "example/**"] },
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { "varsIgnorePattern": "^_" }] } },
]);
