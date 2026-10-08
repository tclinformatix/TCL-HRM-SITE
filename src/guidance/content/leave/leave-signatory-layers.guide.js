import { defineGuide } from '../../schema.js'

/**
 * Signatory Layers — src/app/(admin)/leave-management/signatory-layers/
 * (three steps: Company → Location → leave types and their layers)
 */
export default defineGuide({
  key: 'leave-signatory-layers',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Signatory Layers',
  route: '/leave-management/signatory-layers',
  summary: 'Signatory layers are the final approvers of a leave type, in order. Layer 1 decides first, layer 2 next, and the highest layer gives the last word. They are set for each leave policy and each location, so this is where you decide who signs off leave for the people working at a place.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Create the leave policies first, and make sure the people you want as signatories are active employees. A leave request cannot be created while any signatory in its chain is no longer active.',
    },
    {
      title: 'How the layers work',
      body: 'A layer holds one or more people. Any one of them can act for the layer: when one approves, the others in the same layer are marked approved automatically. A request moves to the next layer only after the one below it has approved. The highest layer can also override: approve ahead of the lower layers, or reverse an earlier decision, with a comment.',
    },
    {
      title: 'Which layers apply to an employee',
      body: 'A request uses the layers set for the employee’s working location. If that location has none for the leave type, the layers set for **all locations** (no location) are used instead. Layer numbers are given automatically in the order you add them: the first layer you add is layer 1.',
    },
    {
      title: 'One person, one layer',
      body: 'An employee can sit in only one layer of a leave type at a given location. If a signatory applies for leave themselves, the layers below their own are skipped and the request goes to the layers above.',
    },
  ],
  actions: [
    {
      anchor: 'leave-signatory-layers.nav',
      label: 'Step bar (Company › Location › Signatory Layers)',
      does: 'Shows where you are in the three steps. Click a finished step to go back to it, or use **Back**.',
    },
    {
      anchor: 'leave-signatory-layers.list',
      label: 'Company and location lists',
      does: 'Step 1 lists companies and step 2 the locations of the chosen company. Click a row to go on to the next step.',
    },
    {
      anchor: 'leave-signatory-layers.layers',
      label: 'Leave types and their layers',
      does: 'Step 3. One expandable row per active leave policy, with its layers: the layer number, the signatory department label, the signatories and when it was created. Click a row’s caret to open it. Row actions show details, edit, audit history or delete a layer; click the signatories to see everyone in the layer.',
    },
    {
      anchor: 'leave-signatory-layers.bulk_open',
      label: 'Bulk Create Layers',
      does: 'Opens a form that creates the same chain of layers for several leave types at once.',
      permission: 'create',
    },
    {
      anchor: 'leave-signatory-layers.expand',
      label: 'Expand All / Collapse All',
      does: 'Opens or closes every leave type row.',
    },
    {
      anchor: 'leave-signatory-layers.add_first_layer',
      label: 'Add First Layer',
      does: 'Shown for a leave type that has no layers yet. Opens the **Create Signatory Layer** form with that policy filled in.',
      permission: 'create',
    },
    {
      anchor: 'leave-signatory-layers.add_layer',
      label: 'Add Layer',
      does: 'Adds a new layer on top of the existing ones for that leave type. It becomes the next layer number.',
      permission: 'create',
    },
    {
      anchor: 'leave-signatory-layers.create.submit',
      label: 'Create Layer',
      does: 'Saves the layer with the next layer number for that leave type and location.',
      permission: 'create',
    },
    {
      anchor: 'leave-signatory-layers.bulk.submit',
      label: 'Create All Layers',
      does: 'Creates the listed layers, in order, for every chosen leave type.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'leave-signatory-layers.create.field.company',
      group: 'Create Signatory Layer',
      label: 'Company',
      required: true,
      meaning: 'The company the leave type and the signatories belong to. It is filled in from the step you came through.',
    },
    {
      anchor: 'leave-signatory-layers.create.field.company_leave_policy',
      group: 'Create Signatory Layer',
      label: 'Leave Policy',
      required: true,
      meaning: 'The leave type this layer approves.',
    },
    {
      anchor: 'leave-signatory-layers.create.field.signatory_location',
      group: 'Create Signatory Layer',
      label: 'Signatory Location',
      required: true,
      meaning: 'The working location whose employees this layer approves leave for.',
      rules: 'Layers are numbered separately for each leave type and location.',
    },
    {
      anchor: 'leave-signatory-layers.create.field.signatory_department',
      group: 'Create Signatory Layer',
      label: 'Signatory Department (Optional)',
      meaning: 'A label showing the department the signatories come from. It does not narrow whose requests the layer approves: every employee at the location goes through it.',
    },
    {
      anchor: 'leave-signatory-layers.create.field.signatories',
      group: 'Create Signatory Layer',
      label: 'Select Signatories',
      required: true,
      meaning: 'The people who can approve or reject for this layer. Any one of them can act for the layer.',
      rules: 'At least one is needed. A person can be in only one layer of the same leave type and location. A request is refused while any signatory in its chain is no longer active.',
    },
    {
      anchor: 'leave-signatory-layers.bulk.field.company',
      group: 'Bulk Create Signatory Layers',
      label: 'Company',
      required: true,
      meaning: 'The company whose leave types and employees you choose from.',
    },
    {
      anchor: 'leave-signatory-layers.bulk.field.signatory_location',
      group: 'Bulk Create Signatory Layers',
      label: 'Signatory Location',
      required: true,
      meaning: 'The working location the new layers apply to.',
    },
    {
      anchor: 'leave-signatory-layers.bulk.field.signatory_department',
      group: 'Bulk Create Signatory Layers',
      label: 'Signatory Department (Optional)',
      meaning: 'A label stored on every new layer. As on the single form, it does not limit whose requests the layer approves.',
    },
    {
      anchor: 'leave-signatory-layers.bulk.field.leave_policies',
      group: 'Bulk Create Signatory Layers',
      label: 'Select Leave Policies',
      required: true,
      meaning: 'The leave types that get this chain of layers. Each gets its own copy.',
    },
    {
      anchor: 'leave-signatory-layers.bulk.field.layers',
      group: 'Bulk Create Signatory Layers',
      label: 'Signatory Approval Layers Configuration',
      required: true,
      meaning: 'The chain of layers, one box per layer with its signatories. Layer 1 decides first. The highest layer is shown at the top.',
      rules: 'Every layer needs at least one signatory.',
    },
    {
      anchor: 'leave-signatory-layers.bulk.field.add_layer',
      group: 'Bulk Create Signatory Layers',
      label: 'Add Another Layer',
      meaning: 'Adds one more layer on top of the chain. Use **Remove** on a layer to drop it.',
    },
  ],
  flows: [
    {
      id: 'add-layer',
      title: 'Add an approval layer to a leave type',
      summary: 'Needs a leave policy and its approvers.',
      steps: [
        {
          anchor: 'leave-signatory-layers.list',
          title: 'Pick the company and location',
          text: 'Click the company, then the location whose employees the layer is for. Skip this if you are already on the layers step.',
          result: 'The leave types of that location are listed.',
          act: [
            { anchor: 'leave-signatory-layers.list', do: 'row' },
            { anchor: 'leave-signatory-layers.list', do: 'row' },
          ],
        },
        {
          anchor: 'leave-signatory-layers.expand',
          title: 'Open the leave types',
          text: 'Click **Expand All** to open every leave type.',
          next: 'click',
        },
        {
          anchor: 'leave-signatory-layers.add_layer',
          title: 'Open the form',
          text: 'On the leave type you want, click **Add Layer**, or **Add First Layer** when it has no layers yet.',
          result: 'The **Create Signatory Layer** form opens with that leave type chosen.',
          next: 'click',
        },
        {
          anchor: 'leave-signatory-layers.create.field.signatories',
          title: 'Choose the signatories',
          text: 'Search and tick the people who can approve at this layer.',
        },
        {
          anchor: 'leave-signatory-layers.create.submit',
          title: 'Save',
          text: 'Click **Create Layer**.',
          result: 'The layer appears under the leave type with the next layer number.',
        },
      ],
    },
    {
      id: 'bulk-layers',
      title: 'Set the same approvers on several leave types',
      start: [
        { anchor: 'leave-signatory-layers.list', do: 'row' },
        { anchor: 'leave-signatory-layers.list', do: 'row' },
      ],
      steps: [
        {
          anchor: 'leave-signatory-layers.bulk_open',
          title: 'Open the form',
          text: 'On the layers step, click **Bulk Create Layers**.',
          next: 'click',
        },
        {
          anchor: 'leave-signatory-layers.bulk.field.leave_policies',
          title: 'Choose the leave types',
          text: 'Tick every leave type that should get these layers.',
        },
        {
          anchor: 'leave-signatory-layers.bulk.field.layers',
          title: 'Fill the layers',
          text: 'Choose the signatories of layer 1. Click **Add Another Layer** for layer 2 and above.',
        },
        {
          anchor: 'leave-signatory-layers.bulk.submit',
          title: 'Save',
          text: 'Click **Create All Layers**.',
          result: 'Each chosen leave type now has the layers in the order you set.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'companies',
      title: 'Signatory Layers — Company',
      caption: 'Step 1 of 3.',
    },
  ],
  mask: [
    'leave-signatory-layers.layers',
    'leave-signatory-layers.create.field.signatories',
    'leave-signatory-layers.bulk.field.layers',
  ],
  faqs: [
    {
      q: 'Employees get "No signatory layer is configured".',
      a: 'The leave type has no layers for the employee’s working location and none for all locations. Add a layer for that location, or one with no location.',
    },
    {
      q: 'A request fails because a signatory is not active.',
      a: 'Every person in the layers of the leave type must be an active employee. Remove the person from the layer, or reactivate them, and ask the employee to apply again.',
    },
    {
      q: 'Does the Signatory Department limit who a layer covers?',
      a: 'No. It is only a label. Layers are chosen by leave type and working location, so use the location to decide whose requests a layer handles.',
    },
    {
      q: 'Who can reverse an approved leave?',
      a: 'Only the highest layer, with **Override Reject** on the request. It is refused when payroll has already locked attendance for any day of the leave.',
    },
    {
      q: 'Can I reorder layers?',
      a: 'Layers keep the number they were created with. To change the order, edit who sits in each layer, or delete a layer and add it again.',
    },
  ],
  related: ['leave-policy', 'employee-leave-management', 'my-leave-requests'],
})
