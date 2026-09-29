'use client';

/**
 * Whether the signed-in user may use Nexora AI.
 *
 * The assistant is a permission-gated feature like any menu item: HRM holds a
 * `nexora-ai` feature, and `useMenuPermissions` already carries the answer for
 * every feature the user holds. So this is a read of that map rather than a
 * second permission system -- and unknown keys there are false, so a user who
 * has not been granted it gets nothing without anyone having to remember to
 * add a denial.
 *
 * This hides the entry point. It does not secure anything: the AI service
 * asks HRM the same question on every request it serves, because a hidden
 * button is still a reachable URL.
 */
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';

export const NEXORA_AI_FEATURE = 'nexora-ai';

export const useNexoraAIAccess = () => {
  const { hasMenuPermission, loading, initialized } = useMenuPermissionContext();

  // Until the permission map has actually loaded, report no access. The map
  // is empty before then, so asking it would answer "denied" anyway -- but
  // being explicit keeps the button from flickering in and back out, which
  // reads as a bug to the people who do not have the feature.
  const ready = Boolean(initialized) && !loading;

  return {
    ready,
    canUseNexoraAI: ready && hasMenuPermission(NEXORA_AI_FEATURE),
  };
};

export default useNexoraAIAccess;
