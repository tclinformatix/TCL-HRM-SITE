import { z } from 'zod';

const DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'];
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const DOCUMENT_ACCEPT = DOCUMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');

/** Zod rule for the optional document; mirrors the API's checks. */
export const documentField = z
  .any()
  .optional()
  .nullable()
  .superRefine((file, ctx) => {
    if (!(file instanceof File)) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!DOCUMENT_EXTENSIONS.includes(extension)) {
      ctx.addIssue({ code: 'custom', message: 'Only PDF, DOC, DOCX, JPG and PNG files are allowed.' });
    } else if (file.size > MAX_DOCUMENT_BYTES) {
      ctx.addIssue({ code: 'custom', message: 'The document cannot be larger than 10MB.' });
    }
  });

/**
 * Add the chosen document to a payload. A file has to go as FormData; without one the
 * payload is returned as it is, so the saved document is left alone.
 */
export function withDocument(payload, file) {
  if (!(file instanceof File)) return payload;
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined) formData.append(key, value === null ? '' : String(value));
  });
  formData.append('document', file);
  return formData;
}
