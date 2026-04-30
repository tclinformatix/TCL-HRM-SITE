export const DEFAULT_PAGE_SIZE = 20

export const EMPTY_PAGINATION = {
  currentPage: 1,
  totalPage: 1,
  previousPage: null,
  nextPage: null,
  totalRecords: 0,
}

export const getPaginationMeta = ({ totalItems = 0, currentPage = 1, pageSize = 10, currentPageItems = 0 } = {}) => {
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10
  const safeTotalItems = Number.isInteger(totalItems) && totalItems >= 0 ? totalItems : 0
  const totalPages = safeTotalItems > 0 ? Math.ceil(safeTotalItems / safePageSize) : 0

  const normalizedCurrentPage = totalPages === 0 ? 1 : Math.min(Math.max(currentPage, 1), totalPages)
  const startIndex = totalPages === 0 ? 0 : (normalizedCurrentPage - 1) * safePageSize
  const safeCurrentPageItems = Number.isInteger(currentPageItems) && currentPageItems >= 0 ? currentPageItems : 0
  const endIndex = totalPages === 0 ? 0 : Math.min(startIndex + safeCurrentPageItems, safeTotalItems)

  return {
    totalPages,
    normalizedCurrentPage,
    startIndex,
    endIndex,
    startLabel: safeTotalItems === 0 ? 0 : startIndex + 1,
    endLabel: endIndex,
  }
}

export const getPaginationPageNumbers = (currentPage = 1, totalPages = 0, maxVisible = 5) => {
  if (totalPages <= 0) {
    return []
  }

  const visibleCount = Math.max(1, Math.min(maxVisible, totalPages))

  if (totalPages <= visibleCount) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const half = Math.floor(visibleCount / 2)
  let startPage = currentPage - half

  if (startPage < 1) {
    startPage = 1
  }

  let endPage = startPage + visibleCount - 1

  if (endPage > totalPages) {
    endPage = totalPages
    startPage = endPage - visibleCount + 1
  }

  return Array.from({ length: visibleCount }, (_, index) => startPage + index)
}