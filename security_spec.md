# Onichann Firestore Security Specification (Phase 0)

## Data Invariants
1. **Owner-Only Isolation**: Every document under `/users/{userId}` and its subcollections (`watchlist`, `history`, `customStreams`) belongs strictly to the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Identity Binding**: `uid` / `userId` in document payloads must equal `request.auth.uid` and the path `{userId}`.
3. **Path Variable Hardening**: All `{userId}` and `{animeId}` path parameters must match `^[a-zA-Z0-9_\-]+$` with length `1..128`.
4. **Strict Key & Size Enforcement**: Every write verifies `keys().hasAll(...)` and `keys().hasOnly(...)` with strict string `.size()` and numeric range checks.
5. **Temporal Integrity & Immutability**: `addedAt` and `updatedAt` must equal `request.time` on creation; `addedAt`, `userId`, and `animeId` cannot be mutated on update.
6. **Protocol Safety**: `CustomStream.streamUrl` must begin with `https://` to prevent `javascript:` or insecure URL injection.

## Dirty Dozen Adversarial Payloads (Must All Be Rejected)
1. Unauthenticated read/write to `/users/u1/watchlist/frieren`.
2. Cross-user access: User `u2` reading or writing `/users/u1/watchlist/frieren`.
3. Identity spoofing: User `u1` creating `/users/u1/watchlist/frieren` with `userId: "u2"`.
4. Unverified email write (`email_verified: false`).
5. Shadow field injection: Adding `isAdmin: true` or `isVerified: true` to `UserProfile` or `WatchlistItem`.
6. Resource exhaustion (DoW): Injecting a 2,000-character string into `title` or `{animeId}`.
7. Invalid ID poisoning: Path `{animeId}` containing spaces or slashes (`bad/id` or `bad id`).
8. Invalid enum status: `WatchlistItem` with `status: "hacked"`.
9. Client timestamp forgery: Setting `addedAt` or `updatedAt` to a past/future client timestamp instead of `request.time`.
10. Immutable field mutation: Updating `addedAt` or `animeId` on an existing `WatchlistItem`.
11. Negative/overflow playback seconds: `progressSeconds: -5` or `durationSeconds: 0`.
12. Unsafe custom stream protocol: `CustomStream` with `streamUrl: "javascript:alert(1)"` or `"http://insecure.example/v.mp4"`.
