/// <reference types="@cloudflare/workers-types" />

// Required by the worker adapter
declare module "__STATIC_CONTENT_MANIFEST" {
  const manifest: string;
  export default manifest;
}
interface Env {
  API_HOSTNAME: string;
  ORIGIN: string;
  // Required by the worker adapter
  __STATIC_CONTENT: KVNamespace;
}

type AssetManifestType = Record<string, string>;

type Options = {
  defaultMimeType: string;
  defaultDocument: string;
};
