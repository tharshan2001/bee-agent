# eBee Agents

The app for eBee's sales agents, at agent.ebee.lk. Agents order for their customers, follow the orders and see their
commission and payouts. It installs to the home screen. The public shop is its own app, `bee-store`.

```bash
npm install
npm run dev                                   # API_URL defaults to http://localhost:8085
API_URL=... npm run build && npm start
```

## Serving it

It needs a Node server (`npm start`, or a host that runs Next.js), over HTTPS on its own address. `/api/` is passed
to the backend at `API_URL` from that **same address**: the sign-in cookies depend on it. `API_URL` is read when the
app is **built**.

The backend also has to allow the app's address, or it refuses sign-in with "Invalid CORS request": add it to
`APP_CORS_ALLOWED_ORIGINS` on the server.
