import { toNestErrors, validateFieldsNatively } from '@hookform/resolvers';

/**
 * Universal Zod Resolver compatible with both Zod v3 (error.errors) and Zod v4 (error.issues).
 * Prevents unhandled ZodError throws and seamlessly integrates with React Hook Form.
 *
 * @param {import('zod').ZodTypeAny} schema - Zod schema to validate against
 * @param {object} [schemaOptions] - Options passed to schema.parse / schema.parseAsync
 * @param {object} [resolverOptions] - Resolver mode options ({ mode: 'async' | 'sync', raw: boolean })
 */
export const zodResolver = (schema, schemaOptions = {}, resolverOptions = {}) => {
  return async (values, context, options = {}) => {
    try {
      const isSync = resolverOptions.mode === 'sync';
      const parsedValues = await schema[isSync ? 'parse' : 'parseAsync'](values, schemaOptions);

      if (options?.shouldUseNativeValidation) {
        validateFieldsNatively({}, options);
      }

      return {
        values: resolverOptions.raw ? values : parsedValues,
        errors: {},
      };
    } catch (error) {
      const issues = error?.errors || error?.issues;

      if (Array.isArray(issues)) {
        const formattedErrors = {};
        for (const issue of issues) {
          const path = Array.isArray(issue.path) ? issue.path.join('.') : '';
          if (path && !formattedErrors[path]) {
            formattedErrors[path] = {
              message: issue.message,
              type: issue.code || 'validation',
            };
          }
        }

        return {
          values: {},
          errors: toNestErrors(formattedErrors, options),
        };
      }

      throw error;
    }
  };
};

export default zodResolver;
