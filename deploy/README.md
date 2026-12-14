# Deploying the shop

The shop runs on the same server as Ebee_Core, at https://buy.ebee.lk. That server's nginx owns
ports 80 and 443, so the shop's site is configured there (`nginx/nginx.shop.conf` in Ebee_Core).

## Once

1. DNS: an `A` record for `buy.ebee.lk` with the same address as `ebee.lk` (already in place).
2. Server, in `/opt/ebee-core`:
   - add `https://buy.ebee.lk` to `APP_CORS_ALLOWED_ORIGINS` in `.env`, then recreate `app`;
   - issue the certificate:
     `docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d buy.ebee.lk`
3. GitHub, repository settings, Actions:
   - secrets `SSH_HOST`, `SSH_USER`, `SSH_KEY` (as Ebee_Core has);
   - variables `NEXT_PUBLIC_FIREBASE_*`, named in `.env.example`;
   - variable `DEPLOY_ENABLED` = `true`.
4. Merge to `main` and let the deploy finish.
5. Server: bring in Ebee_Core's nginx files, then `docker compose up -d --build nginx`.

## After that

Every merge to `main` builds, publishes and deploys the shop.
