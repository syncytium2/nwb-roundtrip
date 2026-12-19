// An import ending in "?text" is the file's text, built into the page by scripts/build-page.mjs.
declare module "*?text" {
  const text: string;
  export default text;
}
