# System Data Flow & Lifecycles

This document details the end-to-end data flow, state synchronization lifecycles, and network interaction pipelines across the ERP frontend architecture in simple, accessible terms.

---

## 1. High-Level System Data Flow Overview

```
[ 1. User / Browser ]
       │
       ▼ (Navigates to route or changes filter)
[ 2. Page & URL ] ───────── (Reads ?company=1&page=2 from browser address bar)
       │
       ▼
[ 3. Local Cache ] ──────── (Checks: "Do we already have this data in memory?")
       │
       ├──► IF YES (Cache Hit):
       │    Returns cached data instantly with Zero Screen Flicker.
       │
       └──► IF NO (First time / Cache Miss):
            │
            ▼
[ 4. httpClient.js ] ────── (Grabs your JWT Bearer token automatically)
            │
            ▼
[ 5. Backend Server ] ───── (Django REST API returns 200 OK JSON { count, results })
            │
            ▼
[ 6. Save & Display ] ───── (Saves to TanStack Query cache, table renders fresh rows)
```

### Step-by-Step Explanation:

| Step | Direction | What Happens |
| :---: | :--- | :--- |
| **1** | **User ➔ Page** | User opens a page (e.g. `Resignation Policy`) or changes a filter (e.g. `Company`). |
| **2** | **Page ➔ Hook (`useCrudList`)** | The page reads active URL parameters (`?company=1&search=...&page=1`). |
| **3** | **Hook ➔ Local Cache** | Before making a network call, it checks if this exact data was already fetched and cached. |
| **4A** | **Cache ➔ Page (Instant)** | **If Cache is Fresh:** Displays data immediately from memory. No white screen, no flicker. |
| **4B** | **Hook ➔ `httpClient.js`** | **If Cache is Stale/Missing:** Triggers a background API call. |
| **5** | **Client ➔ `SecureTokenManager`** | `httpClient` automatically injects the active Bearer JWT token (`Authorization: Bearer ...`). |
| **6** | **Client ➔ Backend REST API** | HTTP GET `/api/v1/...` executes against the Django backend. |
| **7** | **Backend ➔ Client** | Backend returns `200 OK` JSON `{ count, results }`. |
| **8** | **Client ➔ Cache ➔ Table** | Data is saved to the local cache, and `<SmartTableSection />` displays the rows. |

<details>
<summary>Click to view Mermaid Diagram syntax</summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant Page as CrudListPage / CrudDetailsPage
    participant Hook as useCrudList / useQuery
    participant Client as httpClient.js
    participant Auth as SecureTokenManager
    participant Backend as Backend Django / REST API
    participant Cache as TanStack Query Cache

    User->>Page: Navigates to Route / Changes Filter
    Page->>Hook: Evaluates Active Params (company, search, filters)
    Hook->>Cache: Checks Cache for [queryKey, params]
    alt Cache is Fresh
        Cache-->>Page: Returns Cached Data Instantly (Zero Flicker)
    else Cache Stale or Missing
        Hook->>Client: Triggers API Request
        Client->>Auth: Injects Bearer Token
        Client->>Backend: HTTP GET /api/v1/... (with params)
        Backend-->>Client: 200 OK JSON { count, results }
        Client-->>Cache: Stores Fresh Data in Cache
        Cache-->>Page: Updates SmartTableSection / DetailsGrid
    end
```
</details>

---

## 2. Listing Page: Data Fetching & URL Synchronization Flow

Listing screens adhere to a **single source of truth in the URL**. All filter, search, and pagination states are reflected in the URL query string to guarantee bookmarkability and persistence across page reloads.

```
[ User Types in Search / Changes Filter ]
                 │
                 ▼
     [ Debounce Timer (300ms) ]
                 │
                 ▼
[ URL Query String Updates (?search=john&page=1) ]
                 │
                 ▼
[ useCrudList Hook extracts new params ]
                 │
                 ▼
[ TanStack Query detects QueryKey change ]
                 │
       ┌─────────┴─────────┐
       ▼                   ▼
[ keepPreviousData ]   [ AbortController ]
Old rows stay visible  Stale network requests
while new page loads.  are safely canceled!
       │                   │
       └─────────┬─────────┘
                 │
                 ▼
      [ httpClient.get API ]
                 │
                 ▼
[ Table updates smoothly with 0 layout shift ]
```

### Key Technical Safeguards:
1. **Zero Table Flicker (`keepPreviousData`):** When advancing from Page 1 to Page 2, rows from Page 1 remain visible until Page 2 data arrives, preventing harsh white flashes or layout jumps.
2. **Race Condition Prevention:** Rapid typing in search fields automatically invokes `AbortController` on previous pending network requests, guaranteeing only the latest keystroke renders.
3. **Smart Filter Suppression:** If only a single company is assigned to the current employee, `RHFCompanyFilter` automatically suppresses its UI dropdown and propagates `companyId` into all queries.

<details>
<summary>Click to view Mermaid Diagram syntax</summary>

```mermaid
graph TD
    A["User changes Filter / Types in Search"] --> B["useUrlParamSync / Debounce (300ms)"]
    B --> C["URL Query String Updated (router.replace without remount)"]
    C --> D["useCrudList extracts query params"]
    D --> E["TanStack Query detects QueryKey change"]
    
    subgraph QueryLifecycle["TanStack Query Engine (v5)"]
        E --> F{"keepPreviousData active?"}
        F -->|Yes| G["Keep displaying previous table rows with subtle spinner"]
        F -->|Abort Old| H["AbortController cancels stale in-flight requests"]
        H --> I["httpClient executes GET request"]
        I --> J["Cache populated with fresh results"]
    end

    J --> K["SmartTableSection re-renders rows with 0 layout shift"]
```
</details>

---

## 3. Form Mutation & Cache Invalidation Flow

Modals (whether config-driven via `CrudFormModal` or dedicated via `<CrudModal />`) never pass callback functions like `fetchList` up to parent pages. Instead, mutations communicate via **query cache invalidation**:

```
[ User Fills Form & Clicks Submit ]
                 │
                 ▼
   [ React Hook Form & Zod Validate ]
                 │
        ┌────────┴────────┐
        │                 │
    (Invalid)          (Valid)
        │                 │
        ▼                 ▼
[ Red Error Borders ] [ useMutation triggers httpClient.post ]
[ Field Messages ]        │
(Modal stays open)        ▼
                 [ Django Backend API ]
                          │
                 ┌────────┴────────┐
                 │                 │
             (400 Bad)         (200/201 OK)
                 │                 │
                 ▼                 ▼
         [ applyServerErrors ] [ Invalidate Query Cache ]
         Server field errors   [ queryClient.invalidateQueries ]
         attach to inputs!         │
                                   ▼
                               [ Success Toast shown ]
                               [ Modal closes automatically ]
                               [ Table refetches in background ]
```

### Step-by-Step Explanation:

| Step | Action | Detail |
| :---: | :--- | :--- |
| **1** | **User Submits Form** | Form fields are validated instantly in the browser against the Zod schema. |
| **2** | **Client-side Check** | If validation fails (e.g. required field missing), red error labels appear and submit stops. |
| **3** | **Network Request** | If valid, `useMutation` calls `httpClient.post` or `httpClient.put` with payload. |
| **4A** | **400 Bad Request** | If backend rejects input, `applyServerErrors(err, setError)` maps server errors directly to input fields. |
| **4B** | **200/201 Success** | Backend confirms save. `queryClient.invalidateQueries([CONFIG.queryKey])` fires. |
| **5** | **Decoupled Refresh** | The modal displays a green toast and closes. The background table auto-refetches and updates itself. |

<details>
<summary>Click to view Mermaid Diagram syntax</summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant Modal as CrudModal / Form Engine
    participant RHF as React Hook Form + Zod
    participant Mutation as useMutation
    participant HTTP as httpClient.js
    participant API as Backend REST API
    participant Cache as TanStack Query Cache
    participant Table as Listing Table / Details View

    User->>Modal: Opens Modal & Inputs Data
    User->>Modal: Clicks 'Submit'
    Modal->>RHF: Triggers form.handleSubmit()
    
    alt Client Zod Validation Fails
        RHF-->>Modal: Marks invalid fields with red borders & error messages
        Modal-->>User: Displays inline error (Modal remains open)
    else Client Zod Validation Passes
        RHF->>Mutation: mutation.mutate(payload)
        Mutation->>HTTP: http.post / http.patch(endpoint, payload)
        HTTP->>API: Network Request (application/json or multipart/form-data)
        
        alt Backend Returns 400 Bad Request
            API-->>HTTP: 400 { field_name: ["Error message"] }
            HTTP-->>Mutation: Throws normalized ApiError
            Mutation->>Modal: applyServerErrors(err, form.setError)
            Modal-->>User: Attaches backend errors directly to offending inputs
        else Backend Returns 200/201 Success
            API-->>HTTP: 201 Created { id: 10, ... }
            HTTP-->>Mutation: Resolves Success
            Mutation->>Cache: queryClient.invalidateQueries({ queryKey: [CONFIG.queryKey] })
            Mutation->>Modal: showToast(successMessage, 'success') & onHide()
            Cache->>Table: Auto-refetches fresh list in background
            Table-->>User: Table updates immediately with new record
        end
    end
```
</details>

---

## 4. Workflow State & Action Execution Flow

In Archetype A workflow modules (e.g. Resignations, Terminations, Appraisals), actions are governed by backend state machines:

```
[ Record Loaded in Details Page ]
                 │
                 ▼
  [ 3-Tier Rule Evaluation ]
  1. RBAC: Does user have role permission?
  2. API: Does API client implement method?
  3. Backend Flag: record.can_approve === true?
                 │
        ┌────────┴────────┐
        ▼                 ▼
   (Forbidden)       (Permitted)
   Button hidden     Button rendered:
                     • Primary actions (Approve/Submit) ➔ Outside Button
                     • Secondary actions (Reject/Cancel) ➔ Dropdown Menu
                              │
                              ▼
                 [ User clicks Action Button ]
                              │
                              ▼
                 [ Confirmation Dialog Opens ]
                 • ApproveModal: Optional remarks
                 • RejectModal: Mandatory remarks (*)
                              │
                              ▼
                 [ Backend Mutation Executes ]
                 [ Cache Invalidates & Toast Shows ]
```

### Key Technical Safeguards:
* **Backend Permission Authority:** Buttons are enabled strictly based on `record.can_approve`, `record.can_submit`, etc. The client never guesses permissions from status strings (e.g. `status === 'pending'`).
* **Mandatory Rejection Remarks:** `<RejectModal />` enforces non-empty remarks at the UI contract level, disabling the submit button until valid feedback is provided.
* **Dynamic Backend Toasts:** Success messages are extracted dynamically from backend responses (`data?.detail || data?.message || data?.msg`) instead of hardcoding client-side toast text.

<details>
<summary>Click to view Mermaid Diagram syntax</summary>

```mermaid
graph TD
    A["Record loaded in CrudDetailsPage"] --> B["resolveAction evaluates 3-tier rules:"]
    
    subgraph RuleEvaluation["3-Tier Action Resolution"]
        B --> C["1. RBAC Check: userPermissions.can[action]"]
        B --> D["2. API Check: api[action] method exists"]
        B --> E["3. Backend State Flags: record.can_approve, record.can_reject, record.can_cancel"]
    end

    C & D & E --> F{"Is Action Permitted?"}
    F -->|No| G["Action is hidden"]
    F -->|Yes| H["Action is rendered:"]
    
    H --> I["Primary Workflow (e.g. Approve/Submit) -> Outside prominent button"]
    H --> J["Secondary Workflow (e.g. Reject/Cancel) -> Inside 'Actions ▾' dropdown"]
    
    I & J --> K["User clicks action button"]
    K --> L{"Is Mutation Destructive / State-changing?"}
    L -->|Yes| M["Opens Confirmation Modal (ApproveModal / RejectModal)"]
    M --> N["User provides mandatory remarks (if Reject) and confirms"]
    N --> O["useDetailsWorkflow mutation fires"]
    O --> P["Cache invalidated -> Dynamic backend toast displayed"]
```
</details>

---

## 5. Sub-Table & Tab Navigation Flow

Details screens frequently embed child grids (e.g. Assigned Employees, Signatory History, Audit Logs) inside tabbed interfaces.

```
[ User Clicks Tab (e.g. 'Employees') ]
                 │
                 ▼
[ useTabNavigation changes ?tab=employees ]
(preserveQuery: true keeps all parent filters and search terms!)
                 │
                 ▼
     [ EmployeesView Mounts ]
                 │
                 ▼
[ useSubTableState('emp') initializes ]
Namespaces its parameters:
?tab=employees&emp_page=1&emp_search=John
                 │
                 ▼
[ SubTable searches/paginates without colliding with parent table! ]
```

<details>
<summary>Click to view Mermaid Diagram syntax</summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant Page as CrudDetailsPage
    participant TabNav as useTabNavigation
    participant Tabs as CrudTabs
    participant SubHook as useSubTableState
    participant SubTable as CrudSubTable

    User->>Tabs: Clicks 'Employees' Tab
    Tabs->>TabNav: navigateToTab('employees')
    TabNav->>Page: Updates URL to ?tab=employees (preserveQuery: true)
    Note over TabNav,Page: Existing filters & search params are NOT erased!
    
    Page->>Tabs: Mounts EmployeesView
    EmployeesView->>SubHook: Initializes useSubTableState('emp', { data })
    SubHook-->>SubTable: Provides paginatedData & namespaced query params (?emp_page=1)
    
    User->>SubTable: Types in Sub-Table Search Box
    SubTable->>SubHook: Updates search state
    SubHook->>Page: Syncs URL to ?tab=employees&emp_page=1&emp_search=John
    Note over SubHook,Page: Parent URL state remains completely intact!
    SubHook-->>SubTable: Filters array or triggers server query
    SubTable-->>User: Displays matching sub-table records
```
</details>

---

## 6. Authentication & Silent Token Refresh Flow

Network traffic is intercepted transparently by `httpClient.js` to handle token expiration without logging the user out:

```
[ App sends API Request ]
           │
           ▼
[ Bearer Token Attached ]
           │
           ▼
[ Django Backend returns 401 Unauthorized (Token Expired) ]
           │
           ▼
[ httpClient catches 401 & pauses pending requests ]
           │
           ▼
[ Sends POST /api/v1/token/refresh/ with Refresh Token ]
           │
     ┌─────┴─────┐
     ▼           ▼
  (Valid)    (Invalid / Expired)
     │           │
     │           ▼
     │       [ Clear tokens & Redirect to Sign-In ]
     ▼
[ Store new Access Token ]
[ Replay original request with new token ]
[ User continues working with ZERO interruption! ]
```

<details>
<summary>Click to view Mermaid Diagram syntax</summary>

```mermaid
sequenceDiagram
    autonumber
    participant App as Application / Component
    participant Client as httpClient.js
    participant TokenMgr as SecureTokenManager
    participant Backend as Backend API Server

    App->>Client: http.get('/api/v1/protected-resource/')
    Client->>TokenMgr: getToken()
    TokenMgr-->>Client: Returns Bearer Access Token
    Client->>Backend: Request with Authorization: Bearer <token>
    
    Backend-->>Client: 401 Unauthorized (Token Expired)
    
    Note over Client,Backend: httpClient intercepts 401 response
    Client->>TokenMgr: getRefreshToken()
    Client->>Backend: POST /api/v1/token/refresh/ { refresh: <token> }
    
    alt Refresh Token Valid
        Backend-->>Client: 200 OK { access: <new_token> }
        Client->>TokenMgr: setToken(<new_token>)
        Client->>Backend: Replays original request with new token
        Backend-->>Client: 200 OK (Original Data)
        Client-->>App: Resolves seamlessly without user interruption!
    else Refresh Token Expired or Invalid
        Backend-->>Client: 401 / 403 Forbidden
        Client->>TokenMgr: clearTokens()
        Client->>App: Redirects to /auth/sign-in
    end
```
</details>
