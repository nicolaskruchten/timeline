# timeline

A zoomable streamgraph of world population by empire and polity, 3000 BC – 2000 AD.

Live at <https://nicolas.kruchten.com/timeline/>.

Scroll to zoom, drag to pan, or use the range slider. Toggle between absolute population and share of world population.

Population figures are rough estimates and are not sourced to specific publications.

## Files

- `src/streamgraph.jsx`: the React component and all data
- `src/main.jsx`: entry point
- `app.js`: built bundle (React + d3 + app), served by `index.html`

## Building

```sh
esbuild src/main.jsx --bundle --minify --format=iife --jsx=automatic \
  --define:process.env.NODE_ENV='"production"' --outfile=app.js
```

Requires `react`, `react-dom` and `d3` resolvable by esbuild (e.g. `npm install react react-dom d3`).
