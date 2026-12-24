declare module "*.css" {
  const text: string;
  export default text;
}

/** The plugin version from package.json, set by scripts/build-site.mjs. */
declare const __IRIS_VERSION__: string;

/** Every family with its components' names, in catalog order, set by scripts/build-site.mjs. */
declare const __IRIS_FAMILIES__: [string, string[]][];
