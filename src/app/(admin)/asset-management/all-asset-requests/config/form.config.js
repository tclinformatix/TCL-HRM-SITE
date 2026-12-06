import { z } from 'zod';

export const assetAssignSchema = z.object({
  asset: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0 && Number(v) > 0, {
      message: 'Please select an asset to assign.',
    }),
  assigned_to: z.string().optional().default(''),
  location: z.union([z.string(), z.number()]).optional().default(''),
  condition: z.string().trim().optional().default(''),
  notes: z.string().trim().optional().default(''),
});

export const getDefaultAssetAssignValues = () => ({
  asset: '',
  assigned_to: '',
  location: '',
  condition: '',
  notes: '',
});

export const normalizeAssetAssignPayload = (values) => {
  const payload = {
    asset: Number(values.asset),
  };

  const assignedTo = String(values.assigned_to ?? '').trim();
  if (assignedTo) {
    payload.assigned_to = assignedTo;
  }

  if (values.location !== '' && values.location !== null && values.location !== undefined) {
    const locationId = Number(values.location);
    if (!Number.isNaN(locationId) && locationId > 0) {
      payload.location = locationId;
    }
  }

  const condition = String(values.condition ?? '').trim();
  if (condition) {
    payload.condition = condition;
  }

  const notes = String(values.notes ?? '').trim();
  if (notes) {
    payload.notes = notes;
  }

  return payload;
};
