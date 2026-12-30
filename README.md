# Lakvila Resort

One page site for Lakvila Resort, a private village stay on Sithulpavva road, Kataragama, Sri Lanka.
The first screen is a small 3D model of the house, built from the owner's photos. It turns as the visitor scrolls.

## Run it

```powershell
npm install
npm run dev
```

Then open http://localhost:3000.

Before sharing or deploying, run these one after the other:

```powershell
npm test
npm run build
npx tsc --noEmit
```

With the site running, `node scripts/interactions.mjs` uses it like a visitor and reports problems
(set `BASE` to the address). `node scripts/shots.mjs` takes screenshots. Both need Chrome.

## Where things live

| Path | What |
|---|---|
| `lib/site.ts` | Facts: email, address, WhatsApp number, menu |
| `lib/content.ts` | Page copy, and which photo goes where |
| `lib/booking.ts` | Builds the message the visitor sends |
| `lib/map/data.json`, `scripts/build-map.py` | The drawn map, and the script that makes it from OpenStreetMap |
| `lib/house/daylight.ts` | The colour of the light at each hour |
| `lib/house/camera-path.ts` | Where the camera stands for each step of the walk |
| `lib/house/building.ts`, `garden.ts`, `scene.ts` | The 3D house, the garden and the peacock, and the loop that draws them |
| `lib/house/feather-fan.ts` | The peacock tail in the Kataragama section |
| `components/` | Page sections |
| `app/globals.css` | Colours, fonts and layout |
| `public/photos/`, `public/art/` | Photos, and the welcome artwork with its lettering removed |
| `scripts/cut-art.py` | Cuts the dancers, lotus and branch out of the owner's pictures |
| `unused-photos/` | Supplied photos that are not on the site now |

## Turn on WhatsApp

Put the number in `whatsapp` in `lib/site.ts`, digits only with the country code. The WhatsApp button appears
and becomes the main action. While it is empty, email is the main action.

## Deploy

Import the project on Vercel, set `NEXT_PUBLIC_SITE_URL` to the final address, deploy, then add the domain.

## Waiting on the owner

- WhatsApp or phone number.
- Number of rooms, how many people can sleep there, prices, and whether a group gets the whole house.
- Whether guests may use the kitchen.
- Permission for the peacock, elephant, festival dancer (Chathura Anuradha Photography), Kiri Vehera and Devalaya gate photos.
- The right to use the welcome artwork (stupa, mask, two hosts) on a business site.
- Meta Pixel and Google Analytics IDs, if wanted.

## Where the facts come from

- Distances and times: measured along OpenStreetMap roads and compared with Google Maps in December 2026.
- Map data: OpenStreetMap contributors, ODbL. The credit on the map must stay.
- Festival, temple and Sithulpavva facts: Sunday Times (6 July 2014), Lakpura, Daily News (21 June 2024).
