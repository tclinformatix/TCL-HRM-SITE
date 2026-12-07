import { erpHttp } from '@/core';
import { triggerBlobDownload } from '../../_shared/accountingApiUtils';
import { VOUCHER_ATTACHMENTS_BASE_PATH } from '../config/module.config';

export const voucherAttachmentApi = {
  /** { results, max_attachments, max_file_size, allowed_extensions, voucher_status } */
  list: (entryId) =>
    erpHttp.get(`${VOUCHER_ATTACHMENTS_BASE_PATH}/`, {
      params: { entry: entryId },
    }),

  upload: async (entryId, files, { description = '', onProgress } = {}) => {
    const form = new FormData();
    form.append('entry', entryId);
    if (description) form.append('description', description);
    (files || []).forEach((file) => form.append('files', file));

    onProgress?.(25);
    try {
      const res = await erpHttp.post(`${VOUCHER_ATTACHMENTS_BASE_PATH}/upload/`, form);
      onProgress?.(100);
      return res;
    } catch (err) {
      onProgress?.(0);
      throw err;
    }
  },

  fetchFile: async (attachmentId, { inline = false, fallbackName = 'attachment' } = {}) => {
    const blob = await erpHttp.blob(
      `${VOUCHER_ATTACHMENTS_BASE_PATH}/${attachmentId}/download/`,
      { params: inline ? { inline: 1 } : undefined }
    );
    return { blob, filename: fallbackName };
  },

  download: async (attachment) => {
    const { blob, filename } = await voucherAttachmentApi.fetchFile(attachment.id, {
      fallbackName: attachment.original_name || 'attachment',
    });
    triggerBlobDownload(blob, attachment.original_name || filename || 'attachment');
  },

  approve: (attachmentId, note = '') =>
    erpHttp.post(`${VOUCHER_ATTACHMENTS_BASE_PATH}/${attachmentId}/approve/`, { note }),

  reject: (attachmentId, note) =>
    erpHttp.post(`${VOUCHER_ATTACHMENTS_BASE_PATH}/${attachmentId}/reject/`, { note }),

  remove: (attachmentId) =>
    erpHttp.delete(`${VOUCHER_ATTACHMENTS_BASE_PATH}/${attachmentId}/delete-attachment/`),
};

export default voucherAttachmentApi;
