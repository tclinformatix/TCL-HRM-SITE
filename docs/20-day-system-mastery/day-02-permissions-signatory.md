# Day 2 — RBAC Permissions & Cross-Domain ERP Signatory Engine

> **Date:** 2026-12-10 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE`):** `Permissions` (`role-management`, `employee-permissions`, `default-permissions`, + hidden legacy redirects `role-permissions`, `employee-role-assign`) & `ERP Signatory` (`erp-signatory-engine`, `erp-signatory-layers`)  
> **Core Frontend Guards:** `MenuPermissionContext.jsx`, `useMenuPermissions.js`, `usePermissions.js`, `useModulePermissions.js`, `PermissionsStore.jsx`, `ModuleGuard.jsx`, `permissionSession.js`, `erpSignatoryApi.js`  
> **HRM Backend (`TCL-HRM-API` :8000):** `manage_permissions/`, `signatory_bridge/`  
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):** `permission_manager/`, `system_manager/signatory_layer/`

---

## 1. Big Picture: What Day 2 Solves & How It Governs the Entire System

Every enterprise needs two strict answers before letting employees touch payroll, bank accounts, purchase orders, or stock:
1. **Authorization (RBAC — `Permissions`):** *"Who is allowed to SEE this menu, OPEN this company's data, CREATE/EDIT/DELETE a record, or click APPROVE?"*
2. **Approval Governance (`ERP Signatory`):** *"Once an employee submits a Requisition, Purchase Order, Voucher, Vendor Bill, Asset Request, Construction IPC, or bridged HRM Advance, WHO must sign off on it, in WHAT exact order (Layer 1 → Layer 2 → Layer 3), who can OVERRIDE whom, and how long can they change their mind?"*

Without Day 2 configured properly:
- Regular users cannot see any menus beyond `PUBLIC_FEATURES` (`analytics`, `settings`).
- Submitting any ERP document throws `"No approval chain is configured for <Model> in <Company>. Set one up under Signatory Settings before submitting."`

### View 1: How RBAC Permissions Flow From HRM to Frontend & ERP

```text
  [ Admin edits Role / Employee / Default Permissions ]
                (Day 2: /permissions/*)
                           │
                           ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │            TCL-HRM-API: manage_permissions (:8000)                  │
  │  • Stores Feature x Action (Permission), Role, RolePermission,      │
  │    UserRole (effective_from/to), UserPermission (GRANT vs DENY),    │
  │    Extended Scope (Companies/Locations), BulkOperation Snapshots    │
  │  • Computes effective set: { "feature:action", ... }                │
  │  • Redis Cache Key: perm:v{version}:u:{user_id}:c:{company|'all'}   │
  │  • On Role/Feature edit -> bump_version() -> pushes WebSocket msg!  │
  └───────────────┬─────────────────────────────────────┬───────────────┘
                  │                                     │
      1. Live WS Broadcast                  2. HMAC + Versioned Cache
     {"type":"permission_version"}          (permission-check/version/)
                  │                                     │
                  ▼                                     ▼
  ┌─────────────────────────────────┐   ┌───────────────────────────────────┐
  │    TCL-HRM-SITE (Frontend)      │   │  TCL-NEXORA-ERP-API (:4000)       │
  │  • AppNotificationContext       │   │  • permission_manager/client.py   │
  │    receives WS version bump     │   │  • HRMFeaturePermission maps:     │
  │  • Drops globalPermissionsCache │   │    list/retrieve -> view          │
  │  • Sidebar + ModuleGuard reload │   │    create -> create               │
  │    LIVE with ZERO page refresh! │   │    update/patch -> update         │
  │  • Fail-closed: !can.view ->    │   │    destroy -> delete              │
  │    AccessDeniedCard             │   │    custom action -> action name   │
  └─────────────────────────────────┘   └───────────────────────────────────┘
```

### View 2: How One ERP Signatory Engine Governs Both ERP Documents & Bridged HRM Workflows

```text
  [ Admin configures Engine + Sequential Layers (1 -> 2 -> 3) ]
            (Day 2: /erp-signatory/erp-signatory-engine)
                                 │
          ┌──────────────────────┴──────────────────────┐
          ▼                                             ▼
┌────────────────────────────────────┐   ┌─────────────────────────────────────┐
│   Native ERP Documents (ct:<id>)   │   │  Bridged HRM Workflows (tt:<ct>:<t>)│
│  PO, Requisition, GRN, QC, Voucher,│   │  e.g. Salary Advance via            │
│  Payment, Receipt, Vendor Bill,    │   │  HRMTaskSnapshot + HRMTaskType      │
│  Asset Request, BOQ/Budget, IPC/RA │   │                                     │
└──────────────────┬─────────────────┘   └──────────────────┬──────────────────┘
                   │ submit_for_signatory()                 │ signatory_bridge
                   └──────────────────┬─────────────────────┘
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │       ERPSignatoryApproval Chain (created dynamically per document)     │
  │                                                                         │
  │  [Optional Dynamic Prepends]                                            │
  │    • Project Manager (if allow_project_manager_first_signatory)         │
  │    • Line Manager / Dept Head (if HRM context flags enabled)            │
  │    • Project's own ProjectSignatoryLayer (if allow_project_signatory)   │
  │                                  │                                      │
  │                                  ▼                                      │
  │  [Engine Sequential Layers]  Layer 1 ──► Layer 2 ──► Layer 3 (Final)    │
  │    • Statuses: Pending -> Approved / Rejected / Overridden              │
  │    • Rejecting stops chain; Resubmitting starts submission_round += 1   │
  │    • Each step sends Bell Notification via Day 1 NotificationConsumer!  │
  └─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Permission Data Model, Sync Pipeline & Caching (`manage_permissions` + `permission_manager`)

**Business Problem Solved:** Keeps 220+ frontend menus, HRM `@require_permission` decorators, and ERP DRF `HRMFeaturePermission` classes synchronized under one canonical `feature:action` catalog—with instant revocation when an admin removes access.

#### Backend Models (`TCL-HRM-API/manage_permissions/models.py`)
1. **`Feature`**: Hierarchical tree (`parent_feature` self-FK with circular-hierarchy `clean()` check) + `source` (`'hrm'` for menu features, `'erp'` for pushed ERP features).
2. **`Action`**: Lowercase slug (`^[a-z0-9][a-z0-9_-]*$`, e.g., `view`, `create`, `update`, `delete`, `approve`, `post`, `export`, `audit-view`, `bulk-upload-excel`). No longer hardcoded `choices`—auto-populated via `sync_permissions`.
3. **`Permission`**: Canonical unique pair `(feature, action)` with machine key `"feature:action"` (e.g., `"requisition-list:approve"`).
   - **Important Architectural History:** `Permission.company` M2M is **DEPRECATED** for authorization—company scoping now lives strictly on grants (`RolePermission.companies` and `UserPermission.companies`). Empty `companies` means **"applies to ALL companies."**
4. **`Role` & `RolePermission`**: Named role (`is_system_role=True` cannot be deleted!) linked **1-to-1** (`UniqueConstraint(fields=['role'])`) to its `Permission` M2M set and optional `companies` scope.
5. **`UserRole`**: Unique 1 row per `HRMUser` holding M2M `role` + scheduled validity window (`effective_from`, `effective_to` — blank = permanent).
6. **`UserPermission`**: Direct per-user override with **at most 2 buckets per user** (`UniqueConstraint(fields=['user', 'permission_type'])`):
   - `GRANT` bucket: Adds permissions beyond the user's roles.
   - `DENY` bucket: Explicitly blocks a permission **even if a Role grants it!**
   - Supports `companies` M2M, `effective_from`/`effective_to`, and audit `reason`.
7. **`RoleExtentededPermission` & `UserExtentededPermission`** *(intentional spelling in Django model!)*: Controls which **Companies** and **Company Locations** a role or employee is allowed to see across dropdowns and list filters.
8. **`PermissionBulkOperation`**: Audit-trailed **Restore Points** for `GRANT_ALL`, `REVOKE_ALL`, `APPLY_DEFAULTS`, `SEED_DEFAULTS`, and `UNDO`. Stores a verbatim JSON `snapshot` of every affected user/role's previous `feature:action` keys, roles, and windows so any bulk mistake can be cleanly rolled back—and even an undo records its own restore point!
9. **`RegistrySnapshot`**: Persists the latest required feature/action payload from each source (`'menu'`, HRM decorators, `'erp_service'`) so `reconcile_permissions` measures drift against the **union of all services** (never pruning ERP-only verbs like `post`, `release`, `cancel`, `resubmit`, `import`).

#### Key Backend Management Commands (`TCL-HRM-API/manage_permissions/management/commands/`)
- `npm run export:menu` (Frontend) → writes `menu-features.json` → `python manage.py sync_menu_features --file=... [--apply]` (HRM).
- `python manage.py sync_permissions` — syncs HRM decorator actions into `Action` / `Permission`.
- `python manage.py export_permission_registry` (ERP) → pushes/syncs ERP's decorated features to HRM (`RegistrySnapshot`).
- `python manage.py reconcile_permissions` — diffs frontend menu + HRM + ERP snapshots for missing or orphaned grants.
- `python manage.py seed_default_permissions` — seeds the base system role for standard employees.

#### Runtime Resolution & Caching (`cache.py` + `permissionSession.js` + `usePermissions.js`)
- **Effective Permission Formula:**
  ```text
  Effective(User, Company) =
      (Default Role + Active UserRoles within effective_from..effective_to
       + Direct UserPermission[GRANT] within effective window & company)
      MINUS
      (Direct UserPermission[DENY] within effective window & company)
  ```
  *(Superusers with JWT `super_user === true` short-circuit to all permissions in UI and backend.)*
- **Frontend Cache & Fail-Closed Lifecycle (`usePermissions.js` + `permissionSession.js` + `ModuleGuard.jsx`):**
  - `globalPermissionsCache` stores answers keyed by `feature_action_company` and tracks `globalCacheOwner` (wiped automatically on user switch, logout, or WebSocket `permission_version` change).
  - `globalInflight` deduplicates concurrent checks when multiple hooks mount on the same page.
  - `PUBLIC_FEATURES` (`analytics`, `settings`) short-circuit to `grantAll` locally because they have no Django `Feature` row.
  - **Fail-Closed Session Handling (`fetchPermissionData`):**
    - Transient `5xx`/`429`/network retries twice (`1s`, `3s`).
    - If **first load fails** (`!loadedOnce`) OR server returns **`403`**: immediately revokes session and signs user out (`"Couldn't load your permissions, so you have been signed out. Please sign in again."`).
    - If a **mid-session reload** (triggered by a permission-version bump) hits a transient backend restart (`loadedOnce === true`): throws transient `PermissionLoadError` and preserves `previousAnswers` so open tabs do **not** flip to "Access Denied".
  - `ModuleGuard`: Renders loading spinner → if `!can?.view` renders `AccessDeniedCard` (fail-closed) → handles API `403`/`404`/`500` → renders page children.

#### All Edge Cases in Permission Resolution & Caching

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Direct `DENY` vs Role `GRANT`** | User has Role `HR Manager` granting `employee:delete`, plus direct `UserPermission(DENY)` on `employee:delete` → **DENY wins**, delete button hides and API returns `403`. |
| 2 | **Time-Windowed Assignment (`effective_from` / `effective_to`)** | Future `effective_from` is NOT active yet; past `effective_to` automatically stops granting access; `effective_to < effective_from` rejected by `clean()` validation. |
| 3 | **Company-Scoped vs Global Grant** | `RolePermission.companies` empty → applies in ALL companies. If set to `[Company A]`, user has permission in Company A and is denied in Company B. |
| 4 | **Live Revocation While User Is Logged In** | Admin edits a role → HRM calls `bump_version()` → pushes `permission_version` over Day 1's Notifications WebSocket → user's open tab clears `globalPermissionsCache` and re-checks without pressing F5! |
| 5 | **Backend Down During First Load vs Mid-Session Reload** | First load 500/403 → signs user out cleanly with notice toast. Mid-session version-bump reload 502 → keeps `previousAnswers` so user isn't kicked mid-edit. |
| 6 | **Attempt to Spoof `user_name: 'admin'` in `bulk-check/`** | Backend ignores body `user_name` and strictly evaluates permissions for `request.user` (the authenticated JWT holder). |
| 7 | **Unsigned Call to Service Permission Endpoints** | Calling `check-permission/`, `get-user-permissions/`, `feature/bulk-create/`, or `feature/sync-registry/` without HMAC service signature returns `401`/`403`. |
| 8 | **Circular Feature Parent** | Setting Feature A's `parent_feature` to itself or a descendant fails `Feature.clean()` validation (prevents infinite recursion in menu/matrix builders). |

---

### Part 2 — Permissions Admin UI (`/permissions/*`)

**Business Problem Solved:** Gives HR/IT administrators a safe, searchable, reversible workspace to manage Roles, Employee Direct Grants/Denies, Company/Location Scopes, Default Permissions, Bulk Operations, and Access Audits.

#### Sub-Menus & Pages (`TCL-HRM-SITE/src/app/(admin)/permissions/`)

| Route | Menu Status | What It Does | Key Components |
|---|---|---|---|
| `/permissions/role-management` | Visible | Lists all Roles with member/permission counts, Create/Edit/Delete Role modals, and collapsible **Role Bulk Access Operations** undo log. | `RoleFormModal`, `RoleDeleteModal`, `BulkOperationsLog`, `useRoleTableConfig` |
| `/permissions/role-management/[id]` | Detail Route | Complete Role Workspace: **Permissions Matrix** (hierarchical search + staged edits), **Members Tab** (who holds this role), **Scope Tab** (allowed Companies/Locations), **Role Access Summary**, **Grant All / Revoke All** modals (with dry-run preview & restore points), **Record History**. | `PermissionMatrix`, `usePermissionMatrix`, `RoleMembersTab`, `RoleScopeTab`, `RoleAccessSummary`, `BulkAccessModal`, `RecordHistoryPanel` |
| `/permissions/employee-permissions` | Visible | Employee access directory with filters (`Company`, `Location`, `Department`, `Role`), **Bulk Assign Roles**, **Bulk Grant All / Revoke All** across selected or all employees, and **Employee Bulk Operations** undo log. | `EmployeeAccessFilters`, `BulkAssignModal`, `BulkAccessModal`, `BulkOperationsLog`, `AccessStatTiles` |
| `/permissions/employee-permissions/[id]` | Detail Route | Complete Employee Access Workspace: **Effective Access Panel** (visual union of Role + Direct Grant − Direct Deny), **Direct Permissions Matrix** (`GRANT` / `DENY` buckets), **User Roles Tab** (assign/remove roles with `effective_from`/`effective_to`), **Company/Location Scope Editor**, **Access Audit Feed**, **Record History**. | `EffectiveAccessPanel`, `PermissionMatrix`, `UserRolesTab`, `ScopeEditor`, `AccessAuditFeed`, `RecordHistoryPanel` |
| `/permissions/default-permissions` | Visible | Configures the **System Role** baseline granted automatically to standard employees — shows coverage metrics, editable matrix, and `Apply Defaults` / `Seed Defaults` bulk actions. | `PermissionMatrix`, `AccessStatTiles`, `BulkAccessModal` |
| `/permissions/role-permissions` | Hidden (`hideInMenu: true`) | Thin permission-guarded redirect → `/permissions/role-management` (preserved so legacy `role-permissions` grants & `@require_permission` decorators stay valid). | `ModuleGuard` |
| `/permissions/employee-role-assign` | Hidden (`hideInMenu: true`) | Thin permission-guarded redirect → `/permissions/employee-permissions` (preserved for legacy `employee-role-assign` grant continuity). | `ModuleGuard` |

#### All Cases & Scenarios in Permissions UI

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Hierarchical Matrix Search** | Searching a parent module name (e.g., `"dashboard"`) expands and shows ALL matching child rows (`hr-analytics`, `payroll-analytics`, etc.) with a `"X matches · Y rows with children"` counter. |
| 2 | **Staged Edits Survive Search Changes** | Toggling a checkbox stages `"1 unsaved change"`. Changing the search text to another module shows `"1 unsaved change (1 hidden by search)"` — never silently loses staged edits! Clicking **Discard** resets cleanly. |
| 3 | **System Role Delete Protection** | Roles with `is_system_role: true` (like Default Permissions role) cannot be deleted (`RoleDeleteModal` / backend blocks deletion). |
| 4 | **Bulk Grant All / Revoke All on Role + Undo** | `Grant all` shows exact count preview (`will hold all N permissions`), saves **Restore point #X**. `Revoke all` requires a non-empty **reason** before enabling submit. In `Role bulk access operations` log, clicking **Undo** restores exact prior state (`Operation #X undone`). |
| 5 | **Safety Guard on "Revoke All" for Every Employee** | Targeting all employees displays **"Your own account"** warning, requires a **reason**, AND requires typing **`REVOKE ALL`** in exact uppercase (`revoke all` keeps Submit disabled!). |
| 6 | **Dry-Run Preview Does Not Bust Cache** | `permissionApi.send()` checks `if (!body?.dry_run) invalidatePermissionCache()` so previewing a bulk change leaves cached directory data warm. |
| 7 | **Company / Location Scope Editor** | Updating `ScopeEditor` on a Role or Employee restricts which companies/locations appear in `CompanyFilter` and `Location` dropdowns across every HRM & ERP module! |

---

### Part 3 — ERP Signatory Engine & Approval Layers (`/erp-signatory/*`)

**Business Problem Solved:** Provides ONE reusable, auditable, multi-layer approval engine for **30+ ERP document types** AND **bridged HRM workflows** — supporting dynamic first-signatories (PM / Line Manager / Dept Head), project-specific chains, senior overrides, SLA decision-change windows, and multi-round resubmissions.

#### Files to Know
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/erp-signatory/`):**
  - `erp-signatory-engine/` (**Arch A** — `CrudListPage` + `CrudDetailsPage` + `EngineRulesFields.jsx`, `module.config.js`, `detail.config.js`, `form.config.js`, `signatoryEngineApi.js`, 2 unit test files).
  - `erp-signatory-layers/` (**Arch B** — embedded inside Engine `[id]/page.jsx` detail view + standalone route, `module.config.js`, `detail.config.js`, `form.config.js`, 1 unit test file).
  - Shared approval widget & API: `src/utils/erpSignatoryApi.js` (consumed by every Arch A/D ERP details screen in Days 10–19!).
  - Guides: `src/guidance/content/erp-signatory/erp-signatory-engine.guide.js` & `erp-signatory-engine.detail.guide.js`.
- **ERP Backend (`TCL-NEXORA-ERP-API/system_manager/signatory_layer/`):**
  - `models.py`: `ERPSignatoryEngine`, `ERPSignatoryLayer`, `ERPSignatoryApproval`, `NOTIFICATION_APPROVAL_LINK_DICT` (32 document types!).
  - `document_workflow.py`: `submit_for_signatory()`, `final_approver()`, `rejection_of()`.
  - `erp_signatory_engine/`, `erp_signatory_layer/`, `erp_signatory_approval/` views & utils.
- **HRM Backend (`TCL-HRM-API/signatory_bridge/`):**
  - `registry.py` (`SignatoryTaskHandler`: `approval_refusal`, `on_layer_advanced`, `on_approved`, `on_rejected`, `actor_employee`, `notify_safely`), `push.py`, `status_sync.py`, `client.py`.

#### Relations to Other Modules (Critical System Backbone!)
- **Upstream → Day 3 (`Company`, `Location`) & Day 4 (`Employees`):** Engines are scoped by synced `CompanyModelSnapShot` + optional `LocationModelSnapshot`; layers assign `EmployeeModelSnapshot` signatories.
- **Downstream → Days 8–19 (32+ Document Types):** Vouchers, Payments, Receipts, Requisitions, Comparative Statements, Purchase Orders, GRNs, QC Inspections, Debit Notes, Vendor Bills, Vendor Adjustments, Material Issues, Stock Transfers/Adjustments, Opening Stock, Inventory GL Reconciliation, Asset Requests/Returns, BOQ/Budget Versions, Scope Baselines/Change Requests, Risks/Responses, Decisions, NCRs, Audit Findings, Construction Contracts/VO/IPC/RA Bills/WIP Relief, AND bridged HRM workflows (`salary_advance`, etc.)!
- **Downstream → Day 1 (`Notifications`):** Every layer advancement pushes an approval notification with a clickable deep link from `NOTIFICATION_APPROVAL_LINK_DICT`.

#### All Cases & Scenarios in ERP Signatory

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Composite Task Type Key (`ct:` vs `tt:`)** | Picker mixes native ERP models (`ct:<contentTypeId>`) and bridged HRM workflows (`tt:<contentTypeId>:<taskTypeId>`). `parseTaskTypeSelection()` unpacks both cleanly into `{ task_content_type, task_type }`. |
| 2 | **Engine Uniqueness & Immutable Scope** | `unique_together = ['company', 'location', 'task_content_type', 'task_type']` prevents duplicate engines for the same workflow+scope. After creation, `company`, `location`, and `task_content_type`/`task_type` are **locked/immutable** (only `name`, `is_active`, routing flags, `time_limit`, and `description` can be edited). |
| 3 | **Sequential Layer Creation (No Gaps)** | First layer MUST be Layer `1`; next layer MUST be `max_layer + 1` (e.g., cannot jump from 1 to 3). `layer_number` is **immutable** after creation. |
| 4 | **LIFO Layer Deletion & Engine Delete Guard** | Layers MUST be deleted from highest number downward (cannot delete Layer 1 while Layer 2 exists → `ValidationError: Delete Layer 2 first`). An Engine cannot be deleted while it still has layers! |
| 5 | **Dynamic First-Signatory & Project Chain Prepends** | When `submit_for_signatory()` runs, approval rows are assembled in order: (1) PM / Line Manager / Dept Head (if flags enabled) → (2) Project's `ProjectSignatoryLayer` (if `allow_project_signatory`) → (3) Engine's own Layer 1..N. |
| 6 | **SLA Time Limit (`allow_time_limit` + `time_limit`)** | When enabled, total duration (`days/hours/minutes/seconds` formatted as Django `DurationField` `"[D ]HH:MM:SS"`) MUST be `> 0`. An approver can revise their own `Approved`/`Rejected` decision **only** while `now - action_at <= time_limit` and the last layer is not yet resolved! |
| 7 | **Override Rules (`allow_roles_to_override`, `can_override`, `allow_project_manager_override`)** | A higher layer marked `can_override=True` (when engine enables overrides) can approve/skip pending lower layers (marking skipped rows `Overridden`). |
| 8 | **Rejection & Multi-Round Resubmission** | If any signatory rejects a layer, the chain halts and sibling rows in that layer become unactionable. When the author edits and resubmits the document, `reset_all_approvals()` marks old rows `is_current_round=False` (preserved in history via `all_objects`) and creates `submission_round + 1` starting fresh at Layer 1. |
| 9 | **Bridged HRM Precheck & Idempotent Callback** | Before ERP records an approval on an HRM task (`HRMTaskSnapshot`), it queries HRM `approval_refusal()` (`SignatoryApprovalPrecheckView`) so business blocks surface as an immediate error. On decision commit, HRM handlers lock the row and use `notify_safely()` so notification failures never roll back a committed approval. |
| 10 | **Missing Engine Error** | Submitting a document for a Company + ContentType with no configured Engine throws a clear setup error (`"No approval chain is configured for <Model> in <Company>..."`). |

---

## 3. Code Review Hotspots Discovered Ahead of Day 2 Execution

Audit and verify these specific findings during Day 2 Stage 3:

| ID | Area | File | Issue to Inspect & Fix if Valid |
|---|---|---|---|
| **D2-H1** | Permissions Lint | `src/app/(admin)/permissions/components/RoleAccessSummary.jsx` | Flagged by Day 1 baseline `npm run lint` (`object-property-newline` / formatting errors). |
| **D2-H2** | Permissions Fail-Open Risk | `src/context/PermissionsStore.jsx:83-130` | `usePermissionStore()` returns a **fail-open** fallback (`can: () => true`, `canAccess: () => true`) when `PermissionsProvider` is not mounted—and `PermissionsProvider` is NOT in `AppProvidersWrapper`! Verify all callers of `usePermissionStore` across `src/` and check whether it should fail-closed or be cleaned up. |
| **D2-H3** | Permissions Unit Test Gap | `src/app/(admin)/permissions/` | 28 files / 7 pages with **0 module-local unit tests** (`permissionApi.js`, `usePermissionMatrix.js`, `RoleFormModal`, `BulkAccessModal`). Add targeted unit tests for core permission matrix / API edge cases. |
| **D2-H4** | Backend Notification Route Mismatch! | `TCL-NEXORA-ERP-API/system_manager/signatory_layer/models.py:32,39-43` | `NOTIFICATION_APPROVAL_LINK_DICT` points Construction links to `project-management/construction/...` (`contracts`, `variation-orders`, `ipc`, `ra-bills`, `wip`) and `Audit Finding` to `project-management/quality-planning/...`, whereas the Frontend routes live under `planning-forecasting/construction/...`! Verify exact URLs before fixing. |
| **D2-H5** | Signatory Engine Lookup Location Bug Check | `TCL-NEXORA-ERP-API/system_manager/signatory_layer/document_workflow.py:35-37` | `submit_for_signatory` queries `ERPSignatoryEngine.objects.filter(task_content_type=..., company__reference_id=...).first()` without checking `is_active=True` or `location` precedence! Verify whether an inactive engine could accidentally be picked up. |

---

## 4. Developer Step-by-Step Hands-On Testing Playbook (Day 2)

Open Chrome (`http://localhost:3000`) with DevTools (**Network**, **WS**, **Console**) open and HRM (`:8000`) + ERP (`:4000`) running.

### Suite A — Role Management & Permission Matrix (`/permissions/role-management`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Create & Edit Role** | Go to `/permissions/role-management`. Click **Create Role**, create `"QA Test Role"` with description. Try creating a duplicate with the same name. Edit its description. | Duplicate name returns `400` showing clear field message (`name: Role with this name already exists.`). New role appears in table immediately. |
| **A2. System Role Delete Guard** | Find the system role (e.g., Default Permissions role with `is_system_role=true`). Attempt to delete it. | Delete button is disabled/hidden or backend refuses deletion (`400`/`403`). |
| **A3. Hierarchical Matrix Search & Staged Edits** | Open `"QA Test Role"` detail page (`/permissions/role-management/[id]`). In the matrix search box, type `dashboard`. Toggle `hr-analytics:view` ON → observe `"1 unsaved change"`. Change search box to `my-leave`. | Searching `dashboard` expands child features (`hr-analytics`, `payroll-analytics`, etc.) and displays `"X matches · Y rows with children"`. Switching search shows `"1 unsaved change (1 hidden by search)"` — staged edit is preserved! Click **Save** → confirm `POST`/`PATCH` succeeds and persists after `F5` reload. |
| **A4. Role Company/Location Scope** | Switch to the **Scope** tab (`RoleScopeTab`). Assign only **1 specific Company** and **1 Location**, save. | Saves to `RoleExtentededPermission`; verified on reload. |
| **A5. Bulk Grant All → Revoke All → Undo Restore Point** | On `"QA Test Role"` detail: (1) Click **Grant all** → verify modal shows `"will hold all N permissions"` → submit → verify toast `"Restore point #X saved"`; (2) Click **Revoke all** → verify submit is **disabled** until Reason is filled → fill reason → submit → verify `"Revoked all permissions from 1 role"`; (3) Go back to `/permissions/role-management`, expand **Role bulk access operations**, click **Undo** on the revoke operation → confirm modal. | Toast shows `"Operation #X undone"`. Re-open `"QA Test Role"` → all permissions are restored verbatim! Check `PermissionBulkOperation` in HRM DB shows `is_undone=True` and a new `UNDO` record. |

---

### Suite B — Employee Permissions, `GRANT` vs `DENY`, Live WS Sync & Bulk Safety (`/permissions/employee-permissions`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Assign Role with Validity Window** | Go to `/permissions/employee-permissions` → open a non-superuser test employee `[id]`. On **Roles** tab, assign `"QA Test Role"` with a future `effective_from` → check Effective Access → then set `effective_from` to now and test `effective_to < effective_from`. | `effective_to < effective_from` rejected by validation. Future `effective_from` does not yet appear in active effective permissions; current window activates immediately. |
| **B2. Direct `DENY` Overrides Role `GRANT`** | While `"QA Test Role"` grants `hr-analytics:view` to the test employee, go to the employee's Direct Matrix and set `hr-analytics:view` to **`DENY`** with a reason, save. Check **Effective Access Panel**. | Effective Access Panel shows `hr-analytics:view` as **Denied** (Direct DENY wins over Role GRANT!). |
| **B3. Live WebSocket Permission Update (No Page Reload!)** | Keep **Browser Window 1** logged in as the test employee on `/dashboards/analytics` (watch DevTools **WS** + **Network**). In **Browser Window 2** (Admin), grant or revoke a menu (e.g., `vendor-types:view`) for that employee's role and save. | Within ~1 second in Window 1: WS receives `{"type": "permission_version", "version": N+1}`, Network automatically fires `/permission-check/feature-permissions/`, and the sidebar **adds/removes that menu live without pressing F5**! |
| **B4. Fail-Closed Direct URL Guard** | In Window 1 (non-superuser test employee), manually type a forbidden URL (e.g., `/accounting/chart-of-accounts`) into the address bar. | `ModuleGuard` checks `can.view` (false) and renders **`AccessDeniedCard`** (never flashes page data!). Direct ERP API call with that user's JWT also returns **`403 Forbidden`** via `HRMFeaturePermission`. |
| **B5. "Revoke All Employees" Typed-Phrase Guard** | On `/permissions/employee-permissions`, click **Revoke all** (targeting all employees). Do **NOT** submit! Verify: (1) Warning mentions **"Your own account"**; (2) Entering reason alone keeps button **disabled**; (3) Typing lowercase `revoke all` keeps button **disabled**; (4) Typing exact uppercase `REVOKE ALL` enables submit → click **Cancel**. | Prevents catastrophic accidental wipe of company-wide permissions. |
| **B6. Default Permissions & Legacy Redirects** | Visit `/permissions/default-permissions` → verify `"System role"` badge, coverage tiles, and matrix render. Then visit `/permissions/role-permissions` and `/permissions/employee-role-assign`. | Legacy hidden routes pass `ModuleGuard` and automatically redirect to `/permissions/role-management` and `/permissions/employee-permissions`. |

---

### Suite C — ERP Signatory Engine & Sequential Layers (`/erp-signatory/erp-signatory-engine`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **C1. Create Engine (ERP Model + Rules + SLA)** | Go to `/erp-signatory/erp-signatory-engine`. Press **`Shift+?`** to inspect the built-in Guide! Click **Create Signatory Engine**. Select Company, pick an ERP **Task Type** (observe `ct:<id>` in dropdown), name it, enable **Enforce Approval Time Limit** with `0` duration first (verify validation rejects 0!), then set `1 day 02:00:00`, toggle routing rules, and save. | Duplicate `(company, location, task_content_type, task_type)` rejected (`400`). Duration `0` rejected; valid duration saves as `"1 02:00:00"` and displays as `"1d 2h"`. |
| **C2. Verify Immutable Scope on Edit** | Open the new Engine's detail page (`/erp-signatory/erp-signatory-engine/[id]`) and click **Edit**. | `Company`, `Location`, and `Task Type` are **read-only / immutable**; `Name`, `Engine Active`, routing toggles, `Time Limit`, and `Description` save cleanly. |
| **C3. Sequential Layers & LIFO Deletion Rules** | On Engine `[id]` detail page, add **Layer 1** (`Manager Approval`, assign 1–2 signatories) → add **Layer 2** (`Finance Approval`, enable `can_override`, assign signatory). Try deleting **Layer 1** while Layer 2 exists → try deleting the **Engine** while layers exist → then delete Layer 2 → delete Layer 1 → delete Engine. | Layer numbers auto-increment strictly (`1`, `2`). Deleting Layer 1 while Layer 2 exists is **blocked** (`"Delete Layer 2 first"`). Deleting Engine with layers is **blocked**. Deleting top-down (`Layer 2 → Layer 1 → Engine`) succeeds cleanly! |
| **C4. Bridged HRM Task Type (`tt:<ct>:<taskType>`)** | In **Create Signatory Engine** or the **Task Type Filter**, pick a bridged HRM workflow (e.g., Salary Advance — composite `tt:<ct>:<id>`). Check DevTools Network query params on list filter! | `transformListParams` unpacks `tt:<ct>:<id>` into `?task_content_type=<ct>&task_type=<id>` cleanly! |
| **C5. Live Approval & Resubmission Smoke (Optional Cross-Check)** | Submit a test ERP document (e.g., Requisition or Asset Request) whose Company has a 2-layer Engine configured. Check Layer 1 approver's bell notification → Reject with remarks → edit & resubmit document → approve Layer 1 & Layer 2. | Rejection halts chain; resubmission increments `submission_round` to `2` while preserving Round 1 history; final approval updates document status and records `final_approver`. |

---

### Suite D — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 2 Frontend Unit & Contract Tests (Permissions core + Menu Consistency + ERP Signatory + Guard)
npx vitest run src/__tests__/permissionScope.test.js src/__tests__/permissionSession.test.js src/__tests__/menuRegistryConsistency.test.js src/app/(admin)/erp-signatory/ src/__tests__/erpArchitectureGuard.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/permissions" --dir "src/app/(admin)/erp-signatory"

# 3. Verify Menu Sync Export (check if menu-features.json has drift)
npm run export:menu
git diff menu-features.json

# 4. CodeRabbit CLI Review (after Day 2 fixes)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 5. Playwright E2E Specs (set E2E_USERNAME & E2E_PASSWORD to refresh .auth/user.json)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/permission-bulk-access.spec.js tests/security.spec.js --project=Desktop-1920x1080
```

---

## 5. Day 2 Execution & Sign-Off Log *(To Be Filled During Execution)*

- **Baseline Unit Tests:** ⬜ Pending execution
- **Code Review Fixes (D2-H1 through D2-H5):** ⬜ Pending review & TDD fixes
- **CodeRabbit CLI Review:** ⬜ Pending execution
- **Playwright E2E (`permission-bulk-access.spec.js` + `security.spec.js`):** ⬜ Pending execution
- **Ship Status:** ⬜ Planned (Ready to execute)
