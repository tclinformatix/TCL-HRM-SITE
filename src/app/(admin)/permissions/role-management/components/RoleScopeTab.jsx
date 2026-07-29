'use client'

import { useCallback } from 'react'
import ScopeEditor from '../../components/ScopeEditor'
import { roleApi } from '../../utils/permissionApi'

/** Company / location scope for a role. */
const RoleScopeTab = ({ roleId, can }) => {
  const loadScope = useCallback(() => roleApi.getScope(roleId), [roleId])
  const assignScope = useCallback((payload) => roleApi.assignScope(payload), [])
  const removeScope = useCallback((payload) => roleApi.removeScope(payload), [])

  return (
    <ScopeEditor
      loadScope={loadScope}
      assignScope={assignScope}
      removeScope={removeScope}
      subjectKey={{ role_id: roleId }}
      canEdit={Boolean(can?.locationPermission || can?.update)}
    />
  )
}

export default RoleScopeTab
