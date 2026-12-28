# Testability requests for the frontend team

Most UI tests find things by their **visible words** ("Save", "Create Record", tab names). When the design changes a word,
dozens of tests break although nothing is wrong. (The December 2026 staging redesign broke most of the setup screens.)
Stable test ids fix that without changing how anything looks.

## Request

Add a `data-testid` attribute to these elements. Tests then use `page.getByTestId(...)`.

| Element | Suggested id | Why |
|---------|--------------|-----|
| Every page title | `page-title` | Tests check which screen opened |
| Sidebar group and sub-menu links | `nav-<group>`, `nav-<group>-<page>` | Menu path changed twice |
| Primary buttons of a form (save, create, cancel) | `form-save`, `form-cancel` | Labels differ per screen (Save, Update, Create Record) |
| A form field | `field-<api_name>` (same as the API field) | Labels are translated and reworded |
| List table, a row, row actions menu | `list-table`, `list-row`, `row-actions` | Row actions moved into a menu |
| List search box, export, pager | `list-search`, `list-export`, `list-pager` | Top-bar finder has a similar placeholder |
| Confirmation dialog buttons | `confirm-yes`, `confirm-no` | Text differs ("Yes, Delete Employee") |
| Toast message | `toast` | |
| Button that opens the approval card | `approval-open` | Found by the words "Signatory Approvals" |
| Each approval layer, its header | `approval-layer-<n>` | Found today by a style class |
| Approve, reject and override buttons | `approval-approve`, `approval-reject`, `approval-override-approve`, `approval-override-reject` | Core of every approval flow |

Rules: ids are English, lower-case, never shown to users, and do not change when the wording changes.

## Already in place

The tests use the **nearest stable thing available** today (roles and labels). When an id exists they should use it:
`core/ui_helpers.py` is the one place to change, so the switch is small.
