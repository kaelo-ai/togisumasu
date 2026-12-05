# Vendored libraries

| File | What | Version | Source | Licence |
|---|---|---|---|---|
| `ts-fsrs.umd.js` | ts-fsrs, the official TypeScript FSRS scheduler from Open Spaced Repetition. Used by `public/mastery.js` for FSRS-6 scheduling (TOG-40). | 6.0.1 | npm `ts-fsrs@6.0.1` (`dist/index.umd.js`, unchanged), https://github.com/open-spaced-repetition/ts-fsrs | MIT, see `ts-fsrs.LICENSE` |

Checksums (SHA-256):
- `ts-fsrs-6.0.1.tgz` from the npm registry: `34651023d81777304ee9f07bd456620e0cccd823e36f0e5c667b234ce204e3e1`
- `ts-fsrs.umd.js`: `7dafe9005eba7361242f380c267ac82570a1db4dbc73a57102d9ff0a5ae8c32c`

The UMD build sets `globalThis.FSRS` in the browser and works with `require()` in Node, so the app stays free of npm dependencies and needs no build step. To update it, download the new tarball with `npm pack ts-fsrs@<version>`, copy `package/dist/index.umd.js` here unchanged, update this table and the checksums, and run `npm test`.
