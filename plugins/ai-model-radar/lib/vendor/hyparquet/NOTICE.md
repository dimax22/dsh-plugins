# Vendored dependency

This directory contains an unmodified copy of the `src/` JavaScript sources
(except the unused Node-only `node.js` helper) from:

- Package: `hyparquet` 1.35.3
- Source: https://www.npmjs.com/package/hyparquet
- Repository: https://github.com/hyparam/hyparquet
- License: MIT (see `LICENSE` in this directory)

It is vendored so the bundle has no runtime npm install step and can parse the
public Arena Parquet export directly in the DSH host process. The library is
used only for reading Parquet data; it sends no network requests itself.
