# Component Hierarchy & Composition Blueprint

This document details the component trees, structural slots, and design-system containment models used across the application.

---

## 1. Listing Screen Component Hierarchy (`CrudListPage`)

Every standard listing page in the ERP is built upon `<CrudListPage />`:

```
<CrudListPage /> (Container)
├── <ModuleGuard featureKey={config.featureKey} /> ──────── (RBAC security gate)
├── <PageTitle title={...} breadcrumbItems={...} />
│    └── actions slot ➔ <CrudHeaderActions />
│         ├── [Create Button] (Opens Create Modal)
│         └── <ExportDropdown /> (Excel / CSV export options)
├── <CrudFilterPanel /> ─────────────────────────────────── (Collapsible filter controls)
│    └── <FilterContainer />
│         ├── <CompanyFilter /> (Auto-suppresses if single company assigned)
│         └── Dynamic Filter Dropdowns (Auto-generated from config.filterKeys)
├── <SmartTableSection /> ───────────────────────────────── (Data grid & pagination)
│    ├── <TableView /> (Columns, Status Badges, TableLink navigation)
│    └── <PaginationBar /> (Page size selector & page numbers)
├── <CreateModal /> or <CrudFormModal /> ────────────────── (Record creation modal)
├── <EditModal /> or <CrudFormModal /> ──────────────────── (Record edit modal)
└── <ModuleActionModals /> ──────────────────────────────── (Standard dialogs)
     ├── <DeleteConfirmModal /> (Confirmation modal for delete actions)
     └── <RecordHistoryModal /> (Audit trail modal)
```

<details>
<summary>Click to view Mermaid Component Tree syntax</summary>

```mermaid
graph TD
    ListPage["<CrudListPage /> (Container)"]
    
    subgraph GuardSlot["Security & RBAC Guard"]
        Guard["<ModuleGuard featureKey={config.featureKey} />"]
    end
    
    subgraph TitleSlot["Page Header Area"]
        Title["<PageTitle title={...} breadcrumbItems={...}>"]
        Actions["<CrudHeaderActions />"]
        CreateBtn["Create Button (Primary Action)"]
        ExportBtn["<ExportDropdown /> (Excel/CSV Export)"]
        Title --> Actions
        Actions --> CreateBtn
        Actions --> ExportBtn
    end
    
    subgraph FilterSlot["Collapsible Filter Controls"]
        Panel["<CrudFilterPanel />"]
        FC["<FilterContainer />"]
        CompanyF["<CompanyFilter /> (Auto-suppresses if single company)"]
        CustomF["Custom Filter Dropdowns (from config.filterKeys)"]
        Panel --> FC
        FC --> CompanyF
        FC --> CustomF
    end
    
    subgraph TableSlot["Table & Data View"]
        Section["<SmartTableSection />"]
        TableV["<TableView />"]
        Pagination["<PaginationBar />"]
        Section --> TableV
        Section --> Pagination
    end
    
    subgraph ModalsSlot["Modal Engines"]
        CreateM["<CreateModal /> or <CrudFormModal />"]
        EditM["<EditModal /> or <CrudFormModal />"]
        ActionM["<ModuleActionModals />"]
        DelM["<DeleteConfirmModal />"]
        HistM["<RecordHistoryModal />"]
        ActionM --> DelM
        ActionM --> HistM
    end

    ListPage --> Guard
    ListPage --> Title
    ListPage --> Panel
    ListPage --> Section
    ListPage --> ModalsSlot
```
</details>

---

## 2. Details Screen Component Hierarchy (`CrudDetailsPage`)

Every standard workflow or lifecycle details view in the ERP is built upon `<CrudDetailsPage />`:

```
<CrudDetailsPage /> (Container)
├── <ModuleGuard featureKey={config.featureKey} /> ──────── (RBAC security gate)
├── <DetailsHeader /> ───────────────────────────────────── (Top navigation & actions)
│    ├── Back button & Status Badge
│    ├── Primary Action Buttons (Outside: Approve, Submit, Edit)
│    └── "Actions ▾" Dropdown Menu (Secondary: Cancel, Reverse, History, Delete)
├── <DetailsStatsCards /> ───────────────────────────────── (Top KPI summary cards)
│    ├── <StatCard variant="primary" icon="..." label="Notice Days" value="30" />
│    └── <StatCard variant="success" icon="..." label="Status" value="Active" />
├── <DetailsGrid /> ─────────────────────────────────────── (Key-value attribute cards)
│    ├── <DetailsCard title="General Information" fields={...} />
│    └── <DetailsCard title="Audit & Signatory Details" fields={...} />
├── <CrudTabs /> (Optional Tabbed Sub-Grids) ────────────── (Non-destructive tabs)
│    ├── Tab 1: Assigned Employees ➔ <CrudSubTable tableKey="emp" />
│    └── Tab 2: Signatory History ➔ <CrudSubTable tableKey="sign" />
└── Workflow Dialogs
     ├── <ApproveModal /> (Confirmation with optional remarks)
     ├── <RejectModal /> (Confirmation with mandatory remarks *)
     └── <DeleteConfirmModal /> (Confirmation for record deletion)
```

<details>
<summary>Click to view Mermaid Component Tree syntax</summary>

```mermaid
graph TD
    DetailsPage["<CrudDetailsPage /> (Container)"]

    subgraph Security["Security & Access Guard"]
        DGuard["<ModuleGuard featureKey={config.featureKey} />"]
    end

    subgraph Header["Details Header & Workflow Bar"]
        DHeader["<DetailsHeader />"]
        PAction["Primary Actions (Outside Buttons: Approve, Submit)"]
        SecAction["Secondary Actions (Dropdown Menu: Cancel, Delete, History)"]
        DHeader --> PAction
        DHeader --> SecAction
    end

    subgraph StatsRow["Summary KPI Badges"]
        DStats["<DetailsStatsCards stats={detailConfig.stats} />"]
        Badge1["<StatCard variant='primary' icon='...' />"]
        Badge2["<StatCard variant='success' icon='...' />"]
        DStats --> Badge1
        DStats --> Badge2
    end

    subgraph GridContent["Details Information Grid"]
        DGrid["<DetailsGrid sections={detailConfig.sections} />"]
        Sec1["<DetailsCard title='General Information'>"]
        Sec2["<DetailsCard title='Audit & Timeline'>"]
        DGrid --> Sec1
        DGrid --> Sec2
    end

    subgraph TabsSlot["Sub-Tables & Multi-Tab Container"]
        Tabs["<CrudTabs tabs={tabs} />"]
        Tab1["Tab 1: Assigned Employees (<CrudSubTable />)"]
        Tab2["Tab 2: Signatory History (<CrudSubTable />)"]
        Tabs --> Tab1
        Tabs --> Tab2
    end

    subgraph Dialogs["Workflow Decision Dialogs"]
        AppModal["<ApproveModal /> (Optional Remarks)"]
        RejModal["<RejectModal /> (Mandatory Remarks *)"]
        DelModal["<DeleteConfirmModal />"]
    end

    DetailsPage --> DGuard
    DetailsPage --> DHeader
    DetailsPage --> DStats
    DetailsPage --> DGrid
    DetailsPage --> TabsSlot
    DetailsPage --> Dialogs
```
</details>

---

## 3. Form & Input Component Hierarchy

Forms operate on a **zero-boilerplate FormProvider pattern** powered by React Hook Form:

```
<CrudModal /> or <CrudFormModal /> (Modal Container)
└── <FormProvider {...form}> ────────────────────────────── (Supplies form context to inputs)
     └── <Form onSubmit={form.handleSubmit(onSubmit)}>
          └── <Row className="g-3"> (Responsive 2-column or 3-column layout)
               ├── <RHFTextInput name="notice_period_name" label="Policy Name" required />
               ├── <RHFNumberInput name="notice_period_days" label="Notice Days" min={1} />
               ├── <RHFDropdown name="company" label="Company" required />
               └── <RHFTextarea name="description" label="Description" colSpan={12} />
          └── Modal Action Bar (Footer)
               ├── <Button variant="outline-secondary">Cancel</Button>
               └── <Button variant="primary" disabled={submitting}>Save / Submit</Button>
```

<details>
<summary>Click to view Mermaid Component Tree syntax</summary>

```mermaid
graph TD
    ModalContainer["<CrudModal /> or <CrudFormModal />"]
    FormProvider["<FormProvider {...form}>"]
    FormBody["<Form onSubmit={form.handleSubmit(onSubmit)}>"]
    Grid["<Row className='g-3'>"]
    
    subgraph RHFSuite["16-Component Controlled Input Suite"]
        I1["<RHFTextInput name='title' label='Title' required />"]
        I2["<RHFNumberInput name='amount' label='Amount' />"]
        I3["<RHFCurrencyInput name='salary' label='Salary' />"]
        I4["<RHFDropdown name='department' label='Department' />"]
        I5["<RHFDatePicker name='date' label='Effective Date' />"]
        I6["<RHFTextarea name='remarks' label='Remarks' />"]
    end

    subgraph FooterControls["Modal Action Bar"]
        CancelBtn["<Button variant='outline-secondary'>Cancel</Button>"]
        SubmitBtn["<Button variant='primary' disabled={submitting}>Save / Submit</Button>"]
    end

    ModalContainer --> FormProvider
    FormProvider --> FormBody
    FormBody --> Grid
    Grid --> RHFSuite
    ModalContainer --> FooterControls
```
</details>

### Key Advantages of this Containment Model:
1. **Zero `<Controller>` Duplication:** Form inputs read `name` and register automatically via `useFormContext()`.
2. **Automatic Error Mapping:** Form fields highlight red and render helper text when validation errors occur without manual `isInvalid` logic.
3. **Responsive Grid Layout:** Standard Bootstrap responsive grid (`Col xs={12} md={6}`) ensures consistent field alignment across mobile, tablet, and desktop viewports.
