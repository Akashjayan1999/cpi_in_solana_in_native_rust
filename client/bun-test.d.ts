// Type declarations for Bun's test module so TypeScript stops complaining.
declare module "bun:test" {
  export const test: any;
  export const describe: any;
  export const it: any;
  export const expect: any;
  export default test;
}
