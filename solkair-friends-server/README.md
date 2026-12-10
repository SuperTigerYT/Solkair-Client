# Friends service

This service uses Node.js 20 or newer, Socket.IO and Azure Table Storage.
Set `AZURE_STORAGE_CONNECTION_STRING` in App Service settings or a local `.env`
file based on `.env.example`; do not commit the connection string. Run `npm ci`
and `npm start`. The table names are fixed to `friendships` and `users`.
`GET /health` is a liveness check. App Service must have HTTPS enabled.

The `users` table stores verified profiles. Friendships, requests and blocks
share the `friendships` table and one partition so each graph change can be an
atomic Azure Table transaction. The per-user row-key prefixes support indexed
lookups. The separately provisioned `friendRequests` and `blocks` tables are
not used by this implementation.

Run only one service process and one App Service instance. Its in-memory
presence, authentication challenges and mutation queue are not shared across
instances; scaling out requires a distributed design. Free-tier idle sleep
disconnects users, although stored relationships persist.

## Client authentication

1. POST `/auth/challenge` to obtain a short-lived, single-use `challenge`.
2. The launcher sends its Minecraft access token, selected profile UUID and
   `challenge` as `serverId` to Mojang's session `/join` endpoint over HTTPS.
   The token must not be sent to this service.
3. Connect to Socket.IO with `{ username, challenge }` in handshake `auth`.
   The service checks the session with Mojang's `/hasJoined` endpoint and uses
   the verified UUID instead of a client-supplied identity.
4. Obtain and verify a new challenge after each disconnect.

`friends:request`, `friends:respond`, `friends:remove`, `friends:block`,
`friends:unblock`, and `presence:update` are Socket.IO client events.
`friends:updated` includes the authenticated player's `blockedIds`; the service
emits `friends:block:done` or `friends:unblock:done` with `targetUserId` after
the operation and updated state have been sent. Deploy this service version
before enabling the launcher's block controls.
`presence:update` accepts `serverTarget: null` or
`{ address, port, name }`. Friend state and notifications are sent through
`friends:updated`, `presence:list`, `friend:online`, `friend:offline`, and
`presence:server_changed`. Server changes are debounced.

The launcher implements this authentication protocol and forwards friend alerts
through a token-protected local bridge to the compatible Fabric mod. Real
two-account and in-game verification is still required. The old unauthenticated
presence prototype must not be exposed publicly.

Run `npm test` for local tests. Set `SOLKAIR_TEST_STORAGE_CONNECTION_STRING`
to run the additional Azure Table test; it creates and removes randomly named
test entities in the configured account.
