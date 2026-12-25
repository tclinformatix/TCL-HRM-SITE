import { createLocationTransferSchemas } from '../../_shared/locationTransferSchema';

const {
  createSchema: createWorkingLocationTransferRequestSchema,
  editSchema: editWorkingLocationTransferRequestSchema,
  buildPayload: buildWorkingLocationTransferRequestPayload,
} = createLocationTransferSchemas({ requireEmployee: false });

export {
  createWorkingLocationTransferRequestSchema,
  editWorkingLocationTransferRequestSchema,
  buildWorkingLocationTransferRequestPayload,
};

export default createWorkingLocationTransferRequestSchema;
