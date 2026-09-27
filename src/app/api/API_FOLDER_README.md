# API Folder Documentation

Next.js route handlers served by the frontend itself (`/api/...` on the app's
own origin). Authentication is **not** handled here: users sign in against the
HRM backend (`/api/auth/login/` on `NEXT_PUBLIC_BACKEND_API_URL`), which sets the
refresh token as an HttpOnly cookie; see `src/utils/secureTokenManager.js`.

## Folder Structure

```
api/
├── menu-initialize/
│   └── route.js      # GET: the menu feature tree (read by HRM's permission reconcile)
└── pdf-preview/      # server-side proxy for authenticated PDF previews
```

## `menu-initialize/`

`GET /api/menu-initialize` returns the menu tree that `npm run export:menu`
produces. HRM's `sync_menu_features` / `reconcile_permissions` commands read it
(through `HRM_SITE_URL`) to compare the frontend's features with HRM's. It
writes nothing; feature ingestion is an explicit, reviewed step:

```
npm run export:menu
python manage.py sync_menu_features --file=menu-features.json          # dry run
python manage.py sync_menu_features --file=menu-features.json --apply
```

## History

An unused NextAuth.js catch-all route (`api/auth/[...nextauth]`) with a
hard-coded secret and demo credentials used to live here. It was removed; do not
reintroduce credentials or secrets in route handlers — read them from server-side
environment variables.
