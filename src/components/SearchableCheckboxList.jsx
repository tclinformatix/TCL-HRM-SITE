'use client'

import { useState, useMemo } from 'react'
import { Form, InputGroup, Button, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * SearchableCheckboxList
 *
 * A reusable component to render a searchable, scrollable checkbox list
 * that groups selected items at the top when not searching.
 */
const SearchableCheckboxList = ({
  items = [], // Array of { id, name, subtitle }
  selectedIds = [], // Array of string IDs
  onToggle, // Callback function (id) => void
  placeholder = 'Search...',
  maxHeight = '240px',
  disabled = false,
  label = '',
  required = false,
  emptyText = 'No options available',
  labelText = '',
}) => {
  const [search, setSearch] = useState('')

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase()
    return items.filter(
      (item) =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.subtitle || '').toLowerCase().includes(q) ||
        String(item.id || '').toLowerCase().includes(q)
    )
  }, [items, search])

  const selectedList = useMemo(() => {
    return filteredItems.filter((item) => selectedIds.includes(String(item.id)))
  }, [filteredItems, selectedIds])

  const unselectedList = useMemo(() => {
    return filteredItems.filter((item) => !selectedIds.includes(String(item.id)))
  }, [filteredItems, selectedIds])

  const showGroups = selectedIds.length > 0 && !search

  const formatId = (id) => {
    const idStr = String(id)
    // If it's a UUID (length 36, contains hyphens)
    if (idStr.length === 36 && idStr.includes('-')) {
      return `${idStr.substring(0, 8)}...`
    }
    return idStr
  }

  const renderItem = (item, isSelected) => {
    const formattedId = formatId(item.id)
    return (
      <div
        key={item.id}
        onClick={() => !disabled && onToggle(item.id)}
        className={`d-flex align-items-center justify-content-between p-2 rounded mb-1 list-item-interactive ${
          isSelected ? 'item-selected' : ''
        }`}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: 'all 0.15s ease-in-out',
        }}
      >
        <div className="d-flex align-items-center gap-2 overflow-hidden">
          <div className="flex-shrink-0 d-flex align-items-center">
            {isSelected ? (
              <IconifyIcon icon="solar:check-square-bold" className="text-primary fs-18" />
            ) : (
              <IconifyIcon icon="solar:square-broken" className="text-muted fs-18" />
            )}
          </div>
          <div className="overflow-hidden user-select-none">
            <div className={`fw-medium fs-13 text-truncate ${isSelected ? 'text-primary' : 'text-dark'}`}>
              {item.name}
            </div>
            <div className="text-muted d-flex align-items-center gap-1 flex-wrap fs-11">
              <span
                className="bg-light px-1 py-0.5 rounded border border-light"
                title={String(item.id)}
                style={{ fontSize: '10px' }}
              >
                ID: {formattedId}
              </span>
              {item.subtitle && (
                <>
                  <span className="text-muted-50">•</span>
                  <span className="text-truncate" style={{ maxWidth: '180px' }}>{item.subtitle}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Form.Group className="mb-3">
      {label && (
        <div className="d-flex align-items-center justify-content-between mb-2">
          <Form.Label className="fw-semibold mb-0 fs-13 text-dark">
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
          <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1 fs-11">
            {labelText || `Selected: ${selectedIds.length}`}
          </Badge>
        </div>
      )}

      <InputGroup size="sm" className="mb-2 shadow-sm rounded">
        <InputGroup.Text className="bg-light border-end-0 text-muted px-2.5">
          <IconifyIcon icon="solar:magnifer-broken" />
        </InputGroup.Text>
        <Form.Control
          className="border-start-0 bg-light fs-13 ps-1"
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={disabled}
        />
        {search && (
          <Button variant="outline-secondary" className="border-start-0 px-2" size="sm" onClick={() => setSearch('')}>
            <IconifyIcon icon="solar:close-circle-broken" />
          </Button>
        )}
      </InputGroup>

      <div
        className="border rounded p-2 custom-scrollable-container shadow-sm"
        style={{
          maxHeight,
          overflowY: 'auto',
          backgroundColor: '#fff',
        }}
      >
        {filteredItems.length > 0 ? (
          showGroups ? (
            <>
              <div className="text-success small px-1.5 py-1 mb-1 fw-bold d-flex align-items-center gap-1 fs-11 bg-success-subtle rounded border border-success-subtle">
                <IconifyIcon icon="solar:check-circle-broken" />
                Selected ({selectedIds.length})
              </div>
              {selectedList.map((item) => renderItem(item, true))}

              <div className="text-muted small px-1.5 py-1 mt-2.5 mb-1 fw-bold d-flex align-items-center gap-1 fs-11 bg-light rounded border border-light">
                <IconifyIcon icon="solar:users-group-two-rounded-broken" />
                Available Options
              </div>
              {unselectedList.map((item) => renderItem(item, false))}
            </>
          ) : (
            filteredItems.map((item) => renderItem(item, selectedIds.includes(String(item.id))))
          )
        ) : (
          <div className="text-muted text-center py-4 d-flex flex-column align-items-center justify-content-center">
            <IconifyIcon icon="solar:inbox-line-broken" className="fs-24 mb-1 text-muted-50" />
            <span className="fs-12">{emptyText}</span>
          </div>
        )}
      </div>

      <style jsx global>{`
        .list-item-interactive:hover {
          background-color: var(--bs-light);
        }
        .list-item-interactive.item-selected {
          background-color: rgba(var(--bs-primary-rgb), 0.06);
        }
        .list-item-interactive.item-selected:hover {
          background-color: rgba(var(--bs-primary-rgb), 0.1);
        }
        .custom-scrollable-container::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollable-container::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 4px;
        }
        .custom-scrollable-container::-webkit-scrollbar-thumb {
          background: #ccc;
          border-radius: 4px;
        }
        .custom-scrollable-container::-webkit-scrollbar-thumb:hover {
          background: #aaa;
        }
      `}</style>
    </Form.Group>
  )
}

export default SearchableCheckboxList
