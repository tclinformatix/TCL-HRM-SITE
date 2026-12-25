import { describe, it, expect } from 'vitest';

/**
 * Generalized test runner for Zod validation schemas
 *
 * @param {import('zod').ZodTypeAny} schema
 * @param {object} testConfig
 * @param {object} testConfig.validPayload
 * @param {Array<{ description: string, payload: object, expectedPath?: string, expectedError?: string }>} [testConfig.invalidCases]
 */
export function testZodSchema(schema, { validPayload, invalidCases = [] }) {
  describe('Zod Schema Validation', () => {
    it('accepts a fully valid payload', () => {
      const result = schema.safeParse(validPayload);
      if (!result.success) {
        console.error('Validation failure details:', result.error.issues);
      }
      expect(result.success).toBe(true);
    });

    invalidCases.forEach(({ description, payload, expectedPath, expectedError }) => {
      it(`rejects invalid case: ${description}`, () => {
        const result = schema.safeParse(payload);
        expect(result.success).toBe(false);

        if (expectedPath) {
          const hasErrorOnPath = result.error.issues.some((issue) =>
            issue.path.join('.').includes(expectedPath)
          );
          expect(hasErrorOnPath).toBe(true);
        }

        if (expectedError) {
          const hasMatchingMessage = result.error.issues.some((issue) =>
            issue.message.toLowerCase().includes(expectedError.toLowerCase())
          );
          expect(hasMatchingMessage).toBe(true);
        }
      });
    });
  });
}

export default testZodSchema;
