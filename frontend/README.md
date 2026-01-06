# plantpal

Make sure you add the following keys in a .dev.vars file:
GOOGLE_CLIENT_SECRET="SECRET FROM GOOGLE"
JWT_TOKEN_KEY="a secret key to use for singing the jwt token"

In the cloud, if you havent already:

```bash

npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put JWT_TOKEN_KEY

wrangler d1 create plantpal-seedstock-db
wrangler r2 bucket create plantpal-seedstock

#for the schema:
wrangler d1 execute plantpal-seedstock-db --file=worker/schema-seedstock.sql
# for the info, to verify: wrangler d1 execute plantpal-seedstock-db --command="SELECT COUNT(*) as total FROM seed_stock"
wrangler d1 execute plantpal-seedstock-db --file=worker/migrate-seedstock-data.sql


 .\upload-images.ps1
```
