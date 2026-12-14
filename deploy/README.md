# Deploying the agents' app

It runs on the same server as Ebee_Core, at https://agent.ebee.lk. That server's nginx owns ports 80 and 443, so the
site is configured there, in Ebee_Core, pointing at `http://agent:3000`.

## Once

1. DNS: an `A` record for `agent.ebee.lk` with the same address as `ebee.lk`.
2. Server, in `/opt/ebee-core`:
   - add `https://agent.ebee.lk` to `APP_CORS_ALLOWED_ORIGINS` in `.env`, then recreate `app`;
   - issue the certificate:
     `docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d agent.ebee.lk`
3. GitHub, repository settings, Actions:
   - secrets `SSH_HOST`, `SSH_USER`, `SSH_KEY` (as Ebee_Core has);
   - variables `NEXT_PUBLIC_FIREBASE_*`, named in `.env.example`;
   - variable `AGENT_DEPLOY_ENABLED` = `true`.
4. Merge to `main` and let the deploy finish.
5. Server: bring in Ebee_Core's nginx files, then `docker compose up -d --build nginx`.

## After that

Every merge to `main` builds, publishes and deploys the app.
