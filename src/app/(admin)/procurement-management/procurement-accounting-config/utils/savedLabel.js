/**
 * Label for a config field's saved account / journal, from the `<field>_code` /
 * `<field>_name` the config payload carries. Paged pickers only load their first
 * page, so this keeps a saved choice readable until the user searches for it.
 */
export const savedLabel = (config, formData, field) => {
  if (!config || String(formData?.[field] ?? '') !== String(config?.[field] ?? '')) return null
  const name = config[`${field}_name`]
  if (!name) return null
  const code = config[`${field}_code`]
  return code ? `${code} - ${name}` : name
}
