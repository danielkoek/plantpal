# plantpal

Make sure you add the following keys in a .dev.vars file:
GOOGLE_CLIENT_SECRET="SECRET FROM GOOGLE"
JWT_TOKEN_KEY="a secret key to use for singing the jwt token"

In the cloud, if you havent already:

```bash

npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put JWT_TOKEN_KEY

```
