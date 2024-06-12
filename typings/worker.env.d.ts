/// <reference types="@cloudflare/workers-types" />

// Required by the worker adapter
declare module "__STATIC_CONTENT_MANIFEST" {
  const manifest: string;
  export default manifest;
}
interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  // Required by the worker adapter
  __STATIC_CONTENT: KVNamespace;
}

type AssetManifestType = Record<string, string>;

type Options = {
  defaultDocument: string;
};
