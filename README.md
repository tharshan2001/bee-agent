# eBee.lk

The public shop and the agents' app in one. Visitors order with a code sent to their phone and then follow their
orders; agents sign in from the person icon (or at `/agent`) to order for customers and follow their earnings.
It installs to the home screen.

Built with Next.js. The server sends the shop's first page already drawn (refreshed at most once a minute), and the
app takes over in the browser, where its own navigation reads the address.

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
`APP_CORS_ALLOWED_ORIGINS` on the server. Customer codes need the backend's SMS settings (`DIALOG_SMS_*`).
