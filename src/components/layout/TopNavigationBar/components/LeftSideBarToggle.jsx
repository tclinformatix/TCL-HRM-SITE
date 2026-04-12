'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import React, { useCallback } from 'react'
import { useLayoutContext } from '@/context/useLayoutContext'

const LeftSideBarToggle = () => {
  const {
    menu: { size },
    changeMenu: { size: changeMenuSize },
    toggleBackdrop,
  } = useLayoutContext()

  const handleMenuSize = useCallback(() => {
    if (size === 'hidden') toggleBackdrop()
    if (size === 'condensed') changeMenuSize('default')
    else if (size === 'default') changeMenuSize('condensed')
  }, [size, toggleBackdrop, changeMenuSize])

  return (
    <div className="topbar-item">
      <button type="button" onClick={handleMenuSize} className="button-toggle-menu topbar-button">
        <IconifyIcon icon="ri:menu-2-line" width={24} height={24} className="fs-24" />
      </button>
    </div>
  )
}

export default LeftSideBarToggle
