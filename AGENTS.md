# Project Guide

This repository contains a TypeScript library that runs in a web page and connects to a MUCK over WebSocket. It provides asynchronous, bidirectional messages organized by channel; it does not implement the MUCK-side programs.

## Where to look

- `src/index.ts` is the package entry point and defines the public default interface and exported types.
- `src/defs.ts` defines public connection options, connection states, and callback types. If documentation or examples disagree with these exports, follow the source API.
- `src/core.ts` coordinates connection lifecycle and retries, parses incoming protocol messages, manages channels, and dispatches callbacks.
- `src/connection.ts` defines the transport abstraction and shared data encoding. `src/connection-websocket.ts` implements the browser WebSocket and authentication handshake; `src/connection-faker.ts` is the fake transport for tests.
- `src/channel-interface.ts` is the channel API exposed to callers; `src/channel.ts` handles channel callbacks, join state, and buffering messages until joined.
- `usage_web.md` documents how web clients use the library. Do not use `usage_muck.md` as guidance for this repository's implementation or tests.
- `readme.md` describes the channel/message model, wire protocol overview, and security boundary.

## API and behavior

- Validate public names, option fields, callback signatures, and connection states against `src/index.ts` and `src/defs.ts` when examples or prose conflict.
- The package's default export exposes `init`, `channel`, connection/player state hooks and getters, debug control, and `shutdown`. `init` accepts `ConnectionOptions`; real connections require `websocketUrl` and `authenticationUrl`, while tests can select the fake transport with `faker: true`.
- Channels are obtained with `channel(name)`. Their interface supports `on(message, callback)`, `any(callback)`, `send(message, data)`, and `name()`; callbacks are asynchronous.

## Tests and checks

- Tests are Vitest files under `test/`; run them with `npm test`. Use `npm run typecheck` for TypeScript checking and `npm run build` for the library build.
- Any test that initializes a connection must use the fake connection (for example, `init({faker: true})`) rather than depending on a live MUCK or WebSocket server. Existing tests may instantiate `Core` directly for focused internal behavior.
- Test this browser-side library only. Do not write tests for MUCK programs or rely on `usage_muck.md` for test instructions.
- The project uses strict TypeScript settings; follow the existing formatting and patterns in the affected module.