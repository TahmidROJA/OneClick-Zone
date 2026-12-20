# OCZ-Store

## Run
    npm install
    ADMIN_KEY=your-secret node server.js      # Windows PowerShell: $env:ADMIN_KEY="your-secret"; node server.js
Open http://localhost:3000 (do not open index.html directly, the orders need the server).

## Data
Everything is stored in `data/db.json` (created automatically): orders, each order's parcel timeline, and a full history log. Back this file up.
Card numbers/CVV are never sent to or stored by the server (only the last 4 digits).

## API
- POST  /api/orders                  place an order
- GET   /api/orders, /api/orders/:id public (buyer name masked, no phone/address)
- PATCH /api/orders/:id/status       admin: move the parcel to the next stage
- GET   /api/history                 admin: full activity log
Admin requests send the `x-admin-key` header (the Orders page has an "Admin login" box).
The admin key is printed in the terminal when the server starts and saved in `data/admin-key.txt`. To choose your own, set the ADMIN_KEY env var.

## Visual / content notes
- `public/gallery.js` - Gallery page (categories: Team Cards, Store Policies, Brand, Video) with lightbox (arrows / keyboard / swipe).
- `public/extras.js` - per-page background images (`public/images/backgrounds/`) + page and modal transitions.
- Promo: 20% off with code `Click20` (top bar, badge + discounted price on every product card, validated server-side in `store.js`).
- `images/thank-you-card.png` opens with a gift animation after every successful order.
