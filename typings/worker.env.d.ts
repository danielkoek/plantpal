/// <reference types="@cloudflare/workers-types" />

// Required by the worker adapter
declare module "__STATIC_CONTENT_MANIFEST" {
  const manifest: string;
  export default manifest;
}
interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  // get back a object with all the tags for that username (key is for example dkoek)
  PLANT_TAGS: KVNamespace;
  PLANT_INFO: KVNamespace;
  // Required by the worker adapter
  __STATIC_CONTENT: KVNamespace;
}

type AssetManifestType = Record<string, string>;

type Options = {
  defaultDocument: string;
};
