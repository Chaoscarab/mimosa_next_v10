# WebSocket Contract — Mimosa Frontend

This document describes every Socket.IO event the frontend **emits** and **listens for**.
Use it as the authoritative spec when building the backend worker server.

---

## Connection

| Concern | Detail |
|---|---|
| **Server URL** | `process.env.NEXT_PUBLIC_WORKER_URL` (default `http://localhost:4000`) |
| **Transport** | `websocket` (falls back to `polling` only in the account-deletion helper) |
| **Auth** | Bearer JWT passed as `socket.auth.token` — obtained from `POST /api/auth/socket-token` |
| **Reconnection** | Up to 10 attempts, 2 s delay |

The `SocketProvider` opens **one** shared connection per authenticated session and distributes it to all child components via React context.

---

## Events the Frontend EMITS

### `worker:request`
Request the current state of a single tracked element (workspace or media account).
The server should respond by emitting `worker:event` back with the element's latest state.

```jsonc
// Payload
{
  "id": "<workspaceId | mediaAccountId>"   // string — the element to subscribe to
}
```

**Emitted from:**
- `app/workspace/[id]/page.tsx` — once per page mount, using the `workspaceId`
- `lib/redux/hooks/useWorkerEvent.ts` (`useWorkerEvent` hook) — once per `AccountCard` mount, using `mediaAccountId`

---

### `worker:requestAll`
Batch variant of `worker:request`. Requests the current state for every media account on the page in one round-trip.

```jsonc
// Payload
{
  "ids": ["<mediaAccountId>", "<mediaAccountId>", ...]   // string[]
}
```

**Emitted from:**
- `lib/redux/hooks/useWorkerEvent.ts` (`useRequestAllWorkerStates` hook) — once on workspace page load, with all `mediaAccountId` values in the workspace

---

### `start_worker`
Start the background worker process for a media account.

```jsonc
// Payload
{
  "mediaAccountId": "<mediaAccountId>"   // string
}
```

**Emitted from:** `AccountCard` → Start button

---

### `pause_worker`
Pause a running worker.

```jsonc
// Payload
{
  "mediaAccountId": "<mediaAccountId>"   // string
}
```

**Emitted from:** `AccountCard` → Pause button

---

### `resume_worker`
Resume a paused worker.

```jsonc
// Payload
{
  "mediaAccountId": "<mediaAccountId>"   // string
}
```

**Emitted from:** `AccountCard` → Resume button

---

### `stop_worker`
Gracefully stop a running or paused worker. Triggered via a confirmation modal.

```jsonc
// Payload
{
  "mediaAccountId": "<mediaAccountId>"   // string
}
```

**Emitted from:** `app/workspace/[id]/page.tsx` → `confirmStopWorker()` (after `StopWorkerModal` confirmation)

---

### `action:submit`
Submit an action for a media account to the worker server. The server routes the action by `type` and responds via `worker:event`.

```jsonc
// Payload
{
  "mediaAccountId": "<mediaAccountId>",   // string — which account to act on
  "type": "<action type string>",         // e.g. "invite_test", "connection_request"
  "data": { ... }                         // type-specific payload (see table below)
}
```

#### Supported `type` values

| `type` | `data` fields | Description |
|---|---|---|
| `invite_test` | `{ uuid: string, workspaceId: string, userId: string }` | Test LinkedIn invite via the worker (replaces legacy `test_invite` socket event) |
| `connection_request` | `{ uuid: string, workspaceId: string }` | Send a basic LinkedIn connection request |
| `sn_people_search` | `{ uuid: string, workspaceId: string, userId: string, searchParams: object }` | Run a Sales Navigator people search; used for sample preview in `SnConnectionRequestForm` |
| `search_linkedin_id` | `{ uuid: string, workspaceId: string, userId: string, parameterType: string, keyword: string, limit: number }` | Autocomplete lookup for SN parameter IDs (location, industry, company, etc.) |

The server acknowledges by emitting `worker:event` with `id === mediaAccountId` and the matching response type (e.g. `invite_test_response`, `connection_request_response`).

**Emitted from:**
- `addActionForm/index.tsx` — for `invite_test`, `connection_request`
- `addActionForm/sections/InviteTestForm.tsx` — for `invite_test`
- `addActionForm/sections/SnConnectionRequestForm.tsx` — for `sn_people_search` (sample preview)
- `searchForm/elements/idResultSelector.tsx` — for `search_linkedin_id` (parameter autocomplete)

---

### `webhook_notification`
Fired server-side after an account is deleted, over a short-lived one-off socket connection (not the main `SocketProvider` connection). Notifies the backend to clean up any associated resources.

```jsonc
// Payload
{
  "event_type": "account.deleted",
  "account_id": "<mediaAccountId>",
  "unipile_account_id": "<providerId>",
  "deleted_counts": {
    "posts": 12,       // int — rows deleted from Post table
    "files": 3         // int — rows deleted from AccountFile table
  },
  "timestamp": "2026-02-26T12:00:00.000Z",   // ISO 8601
  "source": "mimosa_workspace"
}
```

**Emitted from:** `global_actions/database/deleteAccountHelper.ts` — after DB deletion completes; uses a transient socket that disconnects 1 s after emitting

---

## Events the Frontend LISTENS FOR

### `worker:event`
The single inbound event channel. All worker/workspace state updates arrive on this event.
The frontend filters by `payload.id` or `payload.workspaceId` to route the update to the correct component.

```jsonc
// Payload shape  (TypeScript: WorkerEvent)
{
  "id":          "<workspaceId | mediaAccountId>",  // the element this event targets
  "type":        "<event type string>",             // see table below
  "data":        { ... },                           // type-specific, see below
  "workspaceId": "<workspaceId>"                    // always present; used for workspace-level filtering
}
```

#### Handled `type` values and their `data` shapes

| `type` | `data` shape | Frontend action |
|---|---|---|
| `status` | `{ status: string }` | Updates the displayed worker status badge |
| `worker_started` | _(any / empty)_ | Sets worker status to `"running"`, appends a success log entry |
| `worker_stopped` | _(any / empty)_ | Sets worker status to `"process shutdown"`, appends a warning log entry |
| `worker_paused` | `{ message?: string }` | Sets worker status to `"paused"`, appends an info log entry |
| `worker_resumed` | `{ message?: string }` | Sets worker status to `"idle"`, appends a success log entry |
| `notification` | `{ message?: string; notification?: string; type?: "info"\|"success"\|"warning"\|"error" }` | Appends a log entry to the account's activity feed |
| `error` | `{ message?: string }` | Appends an error log entry |
| `account_connected` | _(any)_ | Workspace-level: triggers a full workspace data refresh |
| `workspace_updated` | _(any)_ | Workspace-level: triggers a full workspace data refresh |
| `sn_people_search_response` | `{ status: "searching"\|"results"\|"error", data?: { results: object[] }, message?: string }` | Response to `action:submit` type `sn_people_search`; handled by `SnConnectionRequestForm` to display sample profiles |
| `search_linkedin_id_response` | `{ uuid: string, status: "searching"\|"results"\|"error", items?: { id: string, title: string }[], message?: string }` | Response to `action:submit` type `search_linkedin_id`; handled by `idResultSelector` to populate autocomplete results |

#### Routing logic

```
payload.id === mediaAccountId   → handled by that account's AccountCard
payload.id === mediaAccountId
  AND payload.type === 'sn_people_search_response'
                                → handled by SnConnectionRequestForm (sample preview)
payload.id === mediaAccountId
  AND payload.type === 'search_linkedin_id_response'
  AND payload.data.uuid === searchUuid
                                → handled by idResultSelector (parameter autocomplete)
payload.workspaceId === workspaceId AND
  payload.type IN ('account_connected', 'workspace_updated')
                                → triggers fetchWorkspace() at the page level
```

---

## Known Worker Status Values

These are the string values the frontend recognises for the `status` field (from both `worker:event { type: "status" }` and other typed events):

| Value | Display label | Colour |
|---|---|---|
| `running` | Running | Green |
| `idle` | Idle | Blue |
| `paused` | Paused | Yellow |
| `process shutdown` | Stopped | Grey |
| `shutting_down` | Shutting down | Orange |

---

## Summary Diagram

```
Frontend (client)                           Backend (worker server)
─────────────────                           ───────────────────────

[on page load]
  emit: worker:requestAll { ids: [...] }  ──►  respond with worker:event per id

[per AccountCard mount]
  emit: worker:request { id }             ──►  respond with worker:event { id }

[per workspace page mount]
  emit: worker:request { id: workspaceId} ──►  respond with worker:event { workspaceId }

[Start button]
  emit: start_worker { mediaAccountId }   ──►  start process
                                          ◄──  worker:event { type: "worker_started" }

[Pause button]
  emit: pause_worker { mediaAccountId }   ──►  pause process
                                          ◄──  worker:event { type: "worker_paused" }

[Resume button]
  emit: resume_worker { mediaAccountId }  ──►  resume process
                                          ◄──  worker:event { type: "worker_resumed" }

[Stop confirmed]
  emit: stop_worker { mediaAccountId }    ──►  stop process
                                          ◄──  worker:event { type: "worker_stopped" }

[Add Action form submit]
  emit: action:submit {                   ──►  route action by type
    mediaAccountId,                       ◄──  worker:event { id: mediaAccountId,
    type: "invite_test"|...,                       type: "<action>_response", data }
    data: { ... }
  }

[SnConnectionRequestForm — Get Sample]
  emit: action:submit {                   ──►  run SN people search
    mediaAccountId,                       ◄──  worker:event { type: "sn_people_search_response",
    type: "sn_people_search",                      data: { status, data: { results } } }
    data: { uuid, workspaceId,
            userId, searchParams }
  }

[idResultSelector — parameter autocomplete]
  emit: action:submit {                   ──►  look up SN parameter IDs
    mediaAccountId,                       ◄──  worker:event { type: "search_linkedin_id_response",
    type: "search_linkedin_id",                    data: { uuid, status, items } }
    data: { uuid, workspaceId, userId,
            parameterType, keyword,
            limit }
  }
  Note: idResultSelector uses useSocket() internally (shared SocketProvider connection)

[Account deleted]
  emit: webhook_notification { ... }      ──►  backend cleanup / webhook forwarding
```
