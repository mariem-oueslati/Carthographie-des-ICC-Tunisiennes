# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## Supabase geocoding

The app geocodes ICC actors with an address but no coordinates in the background on every page, not only on the map. Creating an actor or changing its address through the app also attempts geocoding before saving. Nominatim requests are sequential and rate-limited. Supabase triggers clear stale coordinates after an address change and keep `latitude`, `longitude`, and the PostGIS `location` point synchronized in both directions. Realtime lets an open app process new or changed rows entered outside the app.

The Supabase database needs triggers for `public.icc` to synchronize `latitude`, `longitude`, and `location` and clear stale coordinates after `adresse` changes. It expects PostGIS and the columns `adresse`, `latitude`, `longitude`, `geo_precision`, and `location` (`geography(Point, 4326)`). Keep anonymous updates limited to geolocation columns; do not grant full-table writes just to geocode. Supabase RLS must separately authorize any create, edit, or delete actions.

Background Nominatim processing requires the website to be open and connected. For geocoding to continue while the website is closed, deploy a server-side Supabase Edge Function or webhook worker; a database trigger cannot make external Nominatim requests by itself.

Configure the project URL and publishable key in `.env`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key
NOMINATIM_CONTACT=you@example.org
```

The frontend uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for its Supabase client. Never use a service-role or secret key in a `VITE_` variable.

The map reads the PostGIS point from Supabase and decodes its EWKB response. The point migration should backfill valid stored coordinates and add a GiST index for spatial queries.

To run a one-time backfill from the `wao` directory:

```sh
npm run geocode:backfill -- 50
```

Use `--retry-not-found` to retry addresses previously marked as not found. Requests are sequential and rate-limited; public Nominatim is intended for low-volume use only.

## Interactive map

The map is rendered with MapLibre GL JS and uses OpenFreeMap's Liberty style by default. To use another compatible style URL, set `VITE_OPENFREEMAP_STYLE_URL` in `.env`; no OpenFreeMap API key is required for the default style.
