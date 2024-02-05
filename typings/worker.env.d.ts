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
  __STATIC_CONTENT: Fetcher;
}

type AssetManifestType = Record<string, string>;

type Options = {
  assetNamespace: any;
  assetManifest: AssetManifestType;
  defaultMimeType: string;
  defaultDocument: string;
};
