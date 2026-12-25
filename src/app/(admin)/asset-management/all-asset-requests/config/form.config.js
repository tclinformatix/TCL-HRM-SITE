import { z } from 'zod';
import { formatDateText } from '@/core';
import { allAssetRequestApi } from '../utils/allAssetRequestApi';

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

export const ASSET_ASSIGN_FORM_CONFIG = {
  modelName: 'Asset Assignment',
  size: 'lg',
  schema: assetAssignSchema,
  defaultValues: getDefaultAssetAssignValues,
  transformSubmit: (values) => normalizeAssetAssignPayload(values),
  beforeFields: ({ record }) => {
    if (!record) return null;
    const requesterName = record?.requester?.employee_name || 'Requester';
    const subCatLabel =
      record?.sub_category?.name || record?.sub_category_name || record?.sub_category || '';

    return (
      <div className="alert alert-light border mb-3 py-2 px-3 fs-13">
        <div className="d-flex flex-wrap gap-3">
          <span>
            <strong>Requester:</strong> {requesterName}
          </span>
          {subCatLabel && (
            <span>
              <strong>Requested Sub-Category:</strong> {subCatLabel}
            </span>
          )}
          {record?.required_date && (
            <span>
              <strong>Required By:</strong> {formatDateText(record.required_date)}
            </span>
          )}
        </div>
      </div>
    );
  },
  fields: [
    {
      name: 'asset',
      label: 'Available Asset',
      type: 'dropdown',
      registryType: 'erp_asset_item',
      utilsApi: allAssetRequestApi.getUtils,
      required: true,
      col: 6,
      companyId: (_, { record }) =>
        record?.company_information?.company_pk || record?.company || '',
      extraParams: (_, { record }) => {
        const categoryId = record?.sub_category?.category?.id ?? record?.category?.id;
        const subCategoryId =
          typeof record?.sub_category === 'object'
            ? record?.sub_category?.id
            : record?.sub_category_id;
        if (categoryId && subCategoryId) {
          return {
            category_id: String(categoryId),
            sub_category_id: String(subCategoryId),
          };
        }
        return undefined;
      },
    },
    {
      name: 'location',
      label: 'Deployment Location',
      type: 'dropdown',
      registryType: 'erp_asset_assignment_location',
      utilsApi: allAssetRequestApi.getUtils,
      col: 6,
      companyId: (_, { record }) =>
        record?.company_information?.company_pk || record?.company || '',
    },
    {
      name: 'assigned_to',
      label: 'Assigned To (Expected Return Date)',
      type: 'date',
      col: 6,
    },
    {
      name: 'condition',
      label: 'Condition at Assignment',
      type: 'text',
      placeholder: 'e.g. Brand New / Good Working Condition',
      col: 6,
    },
    {
      name: 'notes',
      label: 'Assignment Notes',
      type: 'textarea',
      rows: 3,
      placeholder: 'Optional assignment instructions or handover remarks...',
      col: 12,
    },
  ],
};
