// Guards spec files against shadowing DSL imports — `const url = ...` next to the
// imported `url` locator silently breaks specs. Requires typescript-eslint (and
// ESLint's per-directory config lookup). Delete this file if your lint setup differs.
import tseslint from "typescript-eslint";

export default tseslint.config({
  files: ["**/*.ts"],
  languageOptions: { parser: tseslint.parser },
  rules: {
    "no-shadow": "off",
    "@typescript-eslint/no-shadow": ["error", { hoist: "all" }],
  },
  plugins: { "@typescript-eslint": tseslint.plugin },
});
