# Project Guide

Browser-side TypeScript client for asynchronous, channel-based MUCK messaging over WebSocket; MUCK-side programs are out of scope.

- Start with `src/index.ts` and `src/defs.ts` for the public API; trust these over conflicting docs.
- `src/core.ts` manages protocol and lifecycle; `src/channel*.ts` implement channels; `src/connection*.ts` implement transports.
- `usage_web.md` is client documentation. Do not use `usage_muck.md` to guide this library or its tests.
- Tests are in `test/` (Vitest). Run `npm test` and, when relevant, `npm run typecheck` or `npm run build`.
- Tests must not require a live server: initialize connections with `faker: true` or test `Core` directly.