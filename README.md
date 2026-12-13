# eBee.lk

The public shop and the agents' app in one. Visitors order with a code sent to their phone and then follow their
orders; agents sign in from the person icon (or at `/agent`) to order for customers and follow their earnings.
It installs to the home screen.

```bash
npm install
npm run dev      # /api goes to http://localhost:8085, or API_TARGET=... npm run dev
npm run build    # static files in dist/
```

## Serving it

Serve `dist/` on its own address over HTTPS, send unknown paths to `index.html`, and pass `/api/` to the backend
on the **same address**: the sign-in cookie depends on it. Do not let `sw.js` or `index.html` be cached for long.

The backend also has to allow the address, or it refuses sign-in with "Invalid CORS request": add
`https://agent.ebee.lk` to `APP_CORS_ALLOWED_ORIGINS` on the server. Customer codes need the backend's SMS
settings (`DIALOG_SMS_*`).
