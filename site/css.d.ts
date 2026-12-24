declare module "*.css" {
  const text: string;
  export default text;
}

/** The plugin version from package.json, set by scripts/build-site.mjs. */
declare const __IRIS_VERSION__: string;

/** Every family with its components' names, in catalog order, set by scripts/build-site.mjs. */
declare const __IRIS_FAMILIES__: [string, string[]][];
/** Every components page: [id, name, family, other names it answers to]. */
declare const __IRIS_INDEX__: [string, string, string, string[]][];
/** The names of bb's live data sources, as a card writes them. */
declare const __IRIS_BB_SOURCES__: string[];
