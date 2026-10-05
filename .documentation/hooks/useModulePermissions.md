# `useModulePermissions` Hook Reference

The `useModulePermissions` hook maps module permission actions into camelCase boolean flags. This enables clean, readable permission gates directly inside page elements and layouts.

---

## 1. API Signature

```javascript
import useModulePermissions from '@/hooks/useModulePermissions';

const { loading, can } = useModulePermissions(featureName, actions);
```

### Parameters
* **`featureName`** `(string)`: The unique name key of the module registered in roles (e.g. `'loan-management'`).
* **`actions`** `(Array<string>, Optional)`: The operations to check. If omitted, defaults to:
  `['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']`

### Returns
An object with the following properties:
* **`loading`** `(boolean)`: True while permission mappings are being queried from auth states.
* **`can`** `(Object)`: An object containing camelCased boolean flags matching the requested actions:
  - `can.view` (e.g. from `'view'`)
  - `can.create` (e.g. from `'create'`)
  - `can.update` (e.g. from `'update'`)
  - `can.delete` (e.g. from `'delete'`)
  - `can.auditView` (e.g. from `'audit-view'`)
  - `can.auditViewModel` (e.g. from `'audit-view-model'`)

---

## 2. Kebab-Case to CamelCase Conversion

The hook automatically formats kebab-case API action codes to camelCase keys using a regex converter:
```javascript
const camelKey = action.replace(/-([a-z])/g, (g) => g[1].toUpperCase())
```
For example:
* `'audit-view'` -> `can.auditView` (Used for row-level record history)
* `'audit-view-model'` -> `can.auditViewModel` (Used for module-wide global history)
* `'raise-for-po'` -> `can.raiseForPo`

---

## 3. Usage Examples

```jsx
import useModulePermissions from '@/hooks/useModulePermissions';

const FEATURE_NAME = 'loan-management';

const LoanPage = () => {
  const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve'], []);
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

  if (permissionsLoading) return <Spinner />;

  return (
    <div>
      {/* 1. Element Gate: Only show Create button if user has create permission */}
      {can.create && (
        <AppButton icon="solar:add-circle-broken" onClick={handleCreate}>
          Create Loan
        </AppButton>
      )}

      {/* 2. Action Grid Gate: Pass can object to table for grid actions configuration */}
      <SmartTableSection
        data={loans}
        can={can}
        columns={columns}
      />
    </div>
  );
};
```
---

## 4. Best Practices & Gotchas

* **CRITICAL SECURITY RULE — NEVER Hardcode Permissions to `true` or Fallback to `true`**:
  - Never set `visible: true`, `canAuditViewModel={true}`, `canCreate={true}`, or use fallbacks like `(can?.create ?? true)` or `(can.view || true)`.
  - All permission evaluation MUST strictly come from the backend via the `can` object returned by `useModulePermissions`.
  - Defaulting or hardcoding permissions to `true` introduces critical security vulnerabilities where unauthorized users gain access to protected actions (create, edit, delete, audit history).
  - Correct pattern:
    ```javascript
    visible: Boolean(can?.update)
    visible: Boolean(can?.auditView)
    canAuditViewModel={Boolean(can?.auditViewModel)}
    ```
* **No Redundant `uiPermissions` wrappers**: Historically, developers mapped `can` properties to a secondary `uiPermissions` object:
  ```javascript
  // REDUNDANT/DEPRECATED ❌
  const uiPermissions = useMemo(() => ({
      canCreate: !!can.create
  }), [can]);
  ```
  This mapping is unnecessary because `can` already maps properties to camelCase boolean flags. Reference `can` directly (e.g. `can.create`, `can.auditViewModel`).
* **Caching Custom Actions**: Wrap any custom actions arrays in `useMemo` or declare them globally outside the component to prevent unnecessary re-render triggers from the hook.
