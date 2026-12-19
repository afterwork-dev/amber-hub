# Changelog

All notable changes to `@amber-hub/app-sdk` are documented here, mapped to the documented
App-Hub interface revision each version targets (developer.md is unversioned itself, so this
is the practical way to tell which contract a given SDK version was built against).

## 0.5.0 — 2026-12-14

Gives every App addresses of its own inside the Hub. Additive only — Apps built against 0.4.0
keep working unchanged.

- `AppContext` (the `context` passed to `mount`) gains `path`, `navigate(path, options?)` and
  `onPathChange(listener)`. `path` is everything after `/apps/{appId}` in the Hub address, so an
  App's screens can be bookmarked, reloaded and reached with back and forward. `navigate` moves
  to another of the App's paths without remounting it; `onPathChange` reports every new path.
- New export (`@amber-hub/app-sdk/frontend`): `AppNavigateOptions`.

Requires a Hub that serves `/apps/{appId}/*`. An older Hub passes only `{ appId }`, so check
`SDK_VERSION` against the Hub you target.

## 0.4.0 — 2026-12-14

Adds file storage, for images and other files an App's data refers to. Additive only — Apps
built against 0.3.0 keep working unchanged.

- `uploadAppFile(appId, file, { name? })` stores a `Blob` or `File` and resolves with an
  `AppFile` (`id`, `name`, `contentType`, `size`, `createdAt`, `url`).
- `appFileUrl(appId, fileId)` is where a stored file is served (`/resources/{appId}/files/{id}`),
  e.g. as an `<img>` src. `deleteAppFile(appId, fileId)` deletes one.
- `AppManager` gains `registerFileAccess(handler)`: the App's backend decides who may store, read
  and delete its files. The Hub asks it every time and never decides itself; without a check,
  files can't be used. New exports (`@amber-hub/app-sdk/backend`): `FileAccessRequest`,
  `FileAccessHandler`, `NewAppFile`, `StoredAppFile` (with `uploadedBy`, the uploader's id).
- Up to 10 MB a file by default.
- New shared error codes: `APP_FILE_TOO_LARGE`, `APP_FILE_INVALID`, `APP_FILE_NOT_ALLOWED`;
  `APP_FILE_NOT_FOUND` now also covers stored files.

Requires a Hub that serves `/resources/{appId}/files`. Check `SDK_VERSION` against the Hub you
target.

## 0.3.0 — 2026-09-06

Adds MCP tool publishing to the backend contract. Additive only — Apps built against 0.2.0 keep working unchanged.

- `AppManager` gains `registerTool(tool)`: an App declares a tool (name, description, JSON
  Schema `inputSchema`, optional `readOnlyHint`/`destructiveHint` annotations, and a handler)
  the same way it registers a route. The handler receives `{ user, input }`; the Hub validates
  input against the schema, runs the handler as the API key's owner, and renders its plain
  return value for the LLM.
- New exports (`@amber-hub/app-sdk/backend`): `ToolDefinition`, `ToolContext`, `AppToolHandler`,
  `ToolInputSchema`, `ToolAnnotations`.

Requires a Hub that serves the `/mcp` endpoint. Tools declared against an older Hub are simply
never published. Check `SDK_VERSION` against the Hub you target.

## 0.2.0 — 2026-08-10

Adds App data storage to the backend contract. Additive only — Apps built against 0.1.0 keep working unchanged.

- `AppManager` gains `storage`, the only way an App persists data: `store`/`query`/`remove`,
  each taking a logical collection name the App chooses plus the record, filter, or id. The
  Hub owns physical naming, validation, and database access; Apps never see any of it.
- New exports (`@amber-hub/app-sdk/backend`): `AppStorage`, `StorableValue`,
  `StorableRecord`, `StoredRecord`, `StorageFilter`, `AppStorageError`,
  `AppStorageErrorCode`, and the `isAppStorageError()` runtime guard — the first runtime
  export on the backend entrypoint, which was types-only until now.
- New shared error codes: `APP_STORAGE_INVALID_COLLECTION_NAME`,
  `APP_STORAGE_INVALID_RECORD`, `APP_STORAGE_INVALID_FILTER`,
  `APP_STORAGE_RECORD_NOT_FOUND`, `APP_STORAGE_UNAVAILABLE`.

Requires a Hub that serves the storage contract; against an older Hub a storage call never
receives a reply. Check `SDK_VERSION` against the Hub you target.

## 0.1.0 — 2026-07-04

Initial release. Tracks the App-Hub interface as documented in developer.md as of this date:

- Frontend contract (`mount`/`unmount`/`context`).
- Backend contract (`registerRoute`/`RouteContext`/init function) and the
  `/app-api/{appId}/{path}` call pattern.

Exports: `AppContext`, `AppMount`, `AppUnmount` (`@amber-hub/app-sdk/frontend`);
`RouteContext`, `AppRouteHandler`, `AppManager`, `AppBackendInit`
(`@amber-hub/app-sdk/backend`); `SDK_VERSION`, `callAppApi`, `AppApiError`, and the
re-exported `ApiResponse`/`ErrorCode` from `@amber-hub/shared` (package root).
