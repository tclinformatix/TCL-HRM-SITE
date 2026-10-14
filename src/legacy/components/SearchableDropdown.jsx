import React, { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const SearchableDropdown = ({
  data = [],
  value = '',
  onChange,
  searchValue = '',
  onSearchChange,
  label = '',
  placeholder = 'Search...',
  required = false,
  disabled = false,
  isInvalid = false,
  errorMessage = '',
  showClearOption = false,
  clearOptionText = 'All Items',
  getItemValue = (item) => item.id,
  getItemDisplay = (item) => item.name,
  showSelectedConfirmation = false,
  getSelectedDisplay = null,
  className = '',
}) => {
  const options = useMemo(() => {
    return data.map((item) => ({
      _raw: item,
      _value: getItemValue(item),
      _label: getItemDisplay(item),
    }))
  }, [data, getItemValue, getItemDisplay])

  const selectedItem = useMemo(() => {
    return data.find((item) => getItemValue(item)?.toString() === value?.toString()) || null
  }, [data, value, getItemValue])

  const selectedDisplayText = selectedItem ? (getSelectedDisplay ? getSelectedDisplay(selectedItem) : getItemDisplay(selectedItem)) : ''

  return (
    <Form.Group className={`mb-3 ${className}`}>
      <UniversalSearchableDropdown
        options={options}
        value={value}
        onChange={(e, selectedOption) => {
          const nextValue = e?.target?.value ?? ''
          const nextItem = selectedOption?._raw || null

          if (onSearchChange) {
            if (!nextItem && showClearOption) {
              onSearchChange(clearOptionText)
            } else {
              onSearchChange(nextItem ? getItemDisplay(nextItem) : searchValue || '')
            }
          }

          if (onChange) onChange(nextValue ?? '', nextItem)
        }}
        placeholder={showClearOption ? `${clearOptionText} / ${placeholder}` : placeholder}
        name="searchable_dropdown"
        label={label}
        labelKey="_label"
        valueKey="_value"
        isInvalid={isInvalid}
        required={required}
        disabled={disabled}
        icon="solar:list-broken"
        showIcon={false}
        showLabelAndValue={false}
        searchByBothKeys
        renderInPortal
      />

      {errorMessage ? <div className="text-danger small mt-1">{errorMessage}</div> : null}

      {showSelectedConfirmation && value && selectedDisplayText && (
        <div className="mt-1">
          <small className="text-success">Selected: {selectedDisplayText}</small>
        </div>
      )}
    </Form.Group>
  )
}

export default SearchableDropdown
