# Architecture & Design — A Blessed 2027

## Stack
- Existing web-db-user starter, static mode (`pnpm dev:static` / `pnpm build:static`), port 3000.
- Single route `/` rendered by `client/src/pages/Home.tsx`.
- Fireworks: canvas 2D particle system in the same page component (rockets, bursts, trails, stars). Auto-launches periodically; click/tap anywhere launches at that point; a button launches a barrage. `prefers-reduced-motion` disables auto fireworks.

## Design (selected: Midnight Celebration)
- **Design Movement:** Reverent New Year's Eve celebration — deep midnight sky, gold foil typography.
- **Core Principles:** Festive overhead, prayerful at the centre; gold on navy throughout; nothing competes with the prayer text.
- **Color Philosophy:** Midnight navy (#050b1f → #0a1730) for night and solemnity; antique gold (#d4af37 / #f3d98b) for blessing, light and honour.
- **Layout Paradigm:** Centred single column — slim top bar, hero headline over the fireworks, then one ornate prayer card, then a hint pill and footer.
- **Signature Elements:** Double-rule gold prayer card with corner flourishes; star sparkles; thin gold divider with centre diamond.
- **Interaction Philosophy:** The sky responds — clicking anywhere sets off a firework where you tapped.
- **Animation:** Continuous gentle auto-fireworks; soft fade-up on load; twinkling stars. All disabled under reduced-motion.
- **Typography System:** Playfair Display (display serif, gold gradient headline) + Cormorant Garamond italic (subtitle, prayer) + Inter (UI labels).
- **Brand Essence:** A heartfelt New Year blessing from Darren Ogola — sincere, faithful, joyful.
- **Brand Voice:** "Wishing everyone peace, health and joy in the new year" / "With faith and prayers for the year ahead — Darren Ogola"
- **Signature Brand Color:** Antique gold `#d4af37` on midnight navy.
