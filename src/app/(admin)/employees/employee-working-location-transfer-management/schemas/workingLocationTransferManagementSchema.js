import { createLocationTransferSchemas } from '../../_shared/locationTransferSchema';

const {
  createSchema: createWorkingLocationTransferManagementSchema,
  editSchema: editWorkingLocationTransferManagementSchema,
  buildPayload: buildWorkingLocationTransferManagementPayload,
} = createLocationTransferSchemas({ requireEmployee: true });

export {
  createWorkingLocationTransferManagementSchema,
  editWorkingLocationTransferManagementSchema,
  buildWorkingLocationTransferManagementPayload,
};

export default createWorkingLocationTransferManagementSchema;
