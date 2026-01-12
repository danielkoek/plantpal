/// <reference types="@cloudflare/workers-types" />
interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  JWT_TOKEN_KEY: string;
  // get back a object with all the tags for that username (key is for example dkoek)
  PLANT_TAGS: KVNamespace;
  USERS: KVNamespace;
  PLANT_INFO: KVNamespace;
  // Required by the worker adapter
  ASSETS: Fetcher;
  plantpal_seedstock_db: D1Database;
  plantpal_seedstock_r2: R2Bucket;
}
type Options = {
  defaultDocument: string;
};
