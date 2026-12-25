'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import {
  findAllParent,
  getDefaultRouteForGroup,
  resolveActiveModuleContext,
} from '@/helpers/Menu'
import { useLayoutContext } from '@/context/useLayoutContext'
import clsx from 'clsx'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Collapse } from 'react-bootstrap'
import ReactDOM from 'react-dom'

const LAST_VISITED_STORAGE_KEY = 'nexora_last_visited_by_group'

// Helper to render nav text. Global automatic split:
// - If `item.forceTwoLines === true` => force break
// - If `item.forceTwoLines === false` => don't break
// - Otherwise, if label length > threshold, auto split at nearest space
const renderNavText = (label, key, item = {}) => {
  if (!label) return null

  const shouldForce = item.forceTwoLines === true
  const shouldPrevent = item.forceTwoLines === false

  const THRESHOLD = 20 // characters; adjust as needed

  const needsAuto = !shouldPrevent && label.length > THRESHOLD

  if (shouldForce || needsAuto) {
    const mid = Math.floor(label.length / 2)
    let splitIndex = label.indexOf(' ', mid)
    if (splitIndex === -1) splitIndex = label.lastIndexOf(' ', mid)
    if (splitIndex === -1) splitIndex = mid

    const part1 = label.slice(0, splitIndex).trim()
    const part2 = label.slice(splitIndex).trim()

    if (part2.length === 0) return <span className="nav-text">{label}</span>

    return (
      <span className="nav-text">
        {part1}
        <br />
        {part2}
      </span>
    )
  }

  return <span className="nav-text">{label}</span>
}

/**
 * Collapsible accordion item used exclusively inside the mobile (< 768px)
 * offcanvas sidebar drawer for touch ergonomics.
 */
const MobileAccordionMenuItem = ({
  item,
  className,
  linkClassName,
  subMenuClassName,
  activeMenuItems,
  openMenuItems,
  toggleMenu,
}) => {
  const open = openMenuItems?.includes(item.key) ?? false

  const toggleMenuItem = (e) => {
    e.preventDefault()
    if (toggleMenu) toggleMenu(item, !open)
    return false
  }

  const getActiveClass = useCallback(
    (menuNode) => (activeMenuItems?.includes(menuNode.key) ? 'active' : ''),
    [activeMenuItems]
  )

  return (
    <li className={className}>
      <div
        onClick={toggleMenuItem}
        aria-expanded={open}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            toggleMenuItem(e)
          }
        }}
        className={clsx(linkClassName)}
        title={item.label}
      >
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        {renderNavText(item.label, item.key, item)}
        {!item.badge ? (
          <IconifyIcon icon="bx:chevron-down" className="menu-arrow ms-auto" />
        ) : (
          <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>
            {item.badge.text}
          </span>
        )}
      </div>

      <Collapse in={open}>
        <div>
          <ul className={clsx(subMenuClassName)}>
            {(item.children || []).map((child, idx) => (
              <Fragment key={child.key + idx}>
                {child.children ? (
                  <MobileAccordionMenuItem
                    item={child}
                    linkClassName={clsx('nav-link', getActiveClass(child))}
                    activeMenuItems={activeMenuItems}
                    openMenuItems={openMenuItems}
                    className="sub-nav-item"
                    subMenuClassName="nav sub-navbar-nav"
                    toggleMenu={toggleMenu}
                  />
                ) : (
                  <MenuItem
                    item={child}
                    className="sub-nav-item"
                    linkClassName={clsx('sub-nav-link', getActiveClass(child))}
                    isCondensed={false}
                  />
                )}
              </Fragment>
            ))}
          </ul>
        </div>
      </Collapse>
    </li>
  )
}

const MenuItem = ({ item, hrefOverride, className, linkClassName, isCondensed }) => {
  const [isHovered, setIsHovered] = useState(false)
  const [tooltipPos, setTooltipPos] = useState(null)
  const itemRef = useRef(null)

  const isSubNavItem = Boolean(className?.includes('sub-nav-item'))

  const handleMouseEnter = () => {
    if (isCondensed && !isSubNavItem && itemRef.current) {
      const rect = itemRef.current.getBoundingClientRect()
      setTooltipPos({
        position: 'fixed',
        left: `${rect.right + 10}px`,
        top: `${rect.top + rect.height / 2}px`,
        transform: 'translateY(-50%)',
        zIndex: 9999,
        background: '#1e293b',
        color: '#ffffff',
        padding: '6px 12px',
        borderRadius: '6px',
        fontSize: '12px',
        fontWeight: 500,
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.22)',
        pointerEvents: 'none',
      })
      setIsHovered(true)
    }
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setTooltipPos(null)
  }

  return (
    <li
      ref={itemRef}
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <MenuItemLink item={item} hrefOverride={hrefOverride} className={linkClassName} />
      {isCondensed &&
        !isSubNavItem &&
        isHovered &&
        tooltipPos &&
        typeof document !== 'undefined' &&
        ReactDOM.createPortal(
          <div style={tooltipPos} className="condensed-item-tooltip">
            {item.label}
          </div>,
          document.body
        )}
    </li>
  )
}

const MenuItemLink = ({ item, hrefOverride, className }) => {
  const isSubLink = Boolean(className?.includes('sub-nav-link'))
  const targetUrl = hrefOverride ?? item.url ?? '#'

  if (item.target === '_blank' || targetUrl.startsWith('http')) {
    return (
      <a
        href={targetUrl}
        target={item.target}
        className={clsx(className, { disabled: item.isDisabled })}
        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
        title={isSubLink ? undefined : item.label}
      >
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        {renderNavText(item.label, item.key, item)}
        {item.badge && (
          <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>
            {item.badge.text}
          </span>
        )}
      </a>
    )
  }

  return (
    <Link
      href={targetUrl}
      className={clsx(className, { disabled: item.isDisabled })}
      role="menuitem"
      title={isSubLink ? undefined : item.label}
      prefetch={false}
    >
      {item.icon && (
        <span className="nav-icon">
          <IconifyIcon icon={item.icon} />
        </span>
      )}
      {renderNavText(item.label, item.key, item)}
      {item.badge && (
        <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>
          {item.badge.text}
        </span>
      )}
    </Link>
  )
}

const AppMenu = ({ menuItems }) => {
  const pathname = usePathname()
  const { activeMenuSize } = useLayoutContext()

  const isCondensed = activeMenuSize === 'condensed'

  // Keep touch-friendly accordion expansion inside the offcanvas drawer on small phones (< 768px)
  // while desktop & tablet (>= 768px) render flat top-level module links paired with the topbar pills.
  const [isMobileViewport, setIsMobileViewport] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mql = window.matchMedia('(max-width: 767.98px)')
    const sync = () => setIsMobileViewport(mql.matches)
    sync()
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', sync)
      return () => mql.removeEventListener('change', sync)
    }
    mql.addListener(sync)
    return () => mql.removeListener(sync)
  }, [])

  const useMobileAccordion = activeMenuSize === 'hidden' && isMobileViewport

  // Resolve active module + leaf item deterministically from pathname
  const activeContext = useMemo(
    () => resolveActiveModuleContext(menuItems, pathname),
    [menuItems, pathname]
  )

  const activeMenuItems = useMemo(() => {
    const keys = []
    if (activeContext.activeItem?.key) {
      keys.push(activeContext.activeItem.key)
      keys.push(...findAllParent(menuItems, activeContext.activeItem))
    }
    if (activeContext.activeGroup?.key && !keys.includes(activeContext.activeGroup.key)) {
      keys.push(activeContext.activeGroup.key)
    }
    return Array.from(new Set(keys))
  }, [menuItems, activeContext])

  // Remember the last-visited visible sub-menu URL per top-level module
  const [lastVisitedByGroup, setLastVisitedByGroup] = useState({})

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(LAST_VISITED_STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed && typeof parsed === 'object') {
          setLastVisitedByGroup(parsed)
        }
      }
    } catch {
      // Ignore storage failures in private browsing
    }
  }, [])

  useEffect(() => {
    if (
      activeContext.activeGroup?.key &&
      activeContext.activeItem?.url &&
      !activeContext.isHiddenActiveItem
    ) {
      const groupKey = activeContext.activeGroup.key
      const targetUrl = activeContext.activeItem.url
      setLastVisitedByGroup((prev) => {
        if (prev[groupKey] === targetUrl) return prev
        const next = { ...prev, [groupKey]: targetUrl }
        try {
          sessionStorage.setItem(LAST_VISITED_STORAGE_KEY, JSON.stringify(next))
        } catch {
          // Ignore storage failures
        }
        return next
      })
    }
  }, [activeContext])

  // Track expanded accordion keys for mobile drawer fallback
  const [openMenuItems, setOpenMenuItems] = useState([])

  // Smooth scroll active top-level item into view in sidebar
  const scrollToActiveItem = useCallback(() => {
    setTimeout(() => {
      const activatedItem = document.querySelector(
        '#leftside-menu-container .simplebar-content a.nav-link.active, #leftside-menu-container .simplebar-content a.sub-nav-link.active'
      )
      if (activatedItem) {
        const simplebarContent = document.querySelector(
          '#leftside-menu-container .simplebar-content-wrapper'
        )
        if (simplebarContent) {
          const offset = Math.max(0, activatedItem.offsetTop - window.innerHeight * 0.4)
          const easeInOutQuad = (t, b, c, d) => {
            t /= d / 2
            if (t < 1) return (c / 2) * t * t + b
            t--
            return (-c / 2) * (t * (t - 2) - 1) + b
          }

          const start = simplebarContent.scrollTop
          const change = offset - start
          if (Math.abs(change) < 24) return
          const duration = 450
          const increment = 20
          let currentTime = 0

          const animateScroll = function () {
            currentTime += increment
            simplebarContent.scrollTop = easeInOutQuad(currentTime, start, change, duration)
            if (currentTime < duration) {
              setTimeout(animateScroll, increment)
            }
          }
          animateScroll()
        }
      }
    }, 300)
  }, [])

  useEffect(() => {
    if (activeMenuItems.length > 0) {
      if (useMobileAccordion) {
        setOpenMenuItems((prevOpen) => Array.from(new Set([...prevOpen, ...activeMenuItems])))
      }
      scrollToActiveItem()
    }
  }, [activeMenuItems, useMobileAccordion, scrollToActiveItem])

  const toggleMenu = useCallback(
    (menuItem, show) => {
      setOpenMenuItems((prevOpen) => {
        if (show) {
          const toAdd = [menuItem.key, ...findAllParent(menuItems, menuItem)]
          return Array.from(new Set([...prevOpen, ...toAdd]))
        }
        return prevOpen.filter((key) => key !== menuItem.key)
      })
    },
    [menuItems]
  )

  const getActiveClass = useCallback(
    (item) => (activeMenuItems?.includes(item.key) ? 'active' : ''),
    [activeMenuItems]
  )

  return (
    <ul className="navbar-nav" id="navbar-nav">
      {(menuItems || []).map((item, idx) => (
        <Fragment key={item.key + idx}>
          {item.isTitle ? (
            <li className={clsx('menu-title')}>{item.label}</li>
          ) : item.children && item.children.length > 0 ? (
            useMobileAccordion ? (
              <MobileAccordionMenuItem
                item={item}
                toggleMenu={toggleMenu}
                className="nav-item"
                linkClassName={clsx('nav-link menu-arrow', getActiveClass(item))}
                subMenuClassName="nav sub-navbar-nav"
                activeMenuItems={activeMenuItems}
                openMenuItems={openMenuItems}
              />
            ) : (
              <MenuItem
                item={item}
                hrefOverride={getDefaultRouteForGroup(item, lastVisitedByGroup)}
                linkClassName={clsx('nav-link', getActiveClass(item))}
                className="nav-item"
                isCondensed={isCondensed}
              />
            )
          ) : (
            <MenuItem
              item={item}
              linkClassName={clsx('nav-link', getActiveClass(item))}
              className="nav-item"
              isCondensed={isCondensed}
            />
          )}
        </Fragment>
      ))}
    </ul>
  )
}

export default AppMenu
