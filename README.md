# GeoGuard

Tourist road-safety and awareness companion for rental vehicles in Cape Town. A mobile-first static web prototype — no build step required.

## Running locally

```
python -m http.server 8765
```

Then open `http://localhost:8765` in a browser.

## Google Maps API key

The map requires a Google Maps JavaScript API key:

1. Copy `js/config.sample.js` to `js/config.js`.
2. Replace `YOUR_API_KEY_HERE` with your own key.
3. In Google Cloud Console, make sure the key has the **Maps JavaScript API** enabled and is not restricted away from the origin you're serving from (e.g. `http://localhost:8765`).

`js/config.js` is gitignored so your key is never committed.
