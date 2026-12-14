import { sumMoney, divMoney } from '../../utils/erpMoney';

/**
 * Pure tree & grouped-list helper utilities for Architecture G.
 *
 * Framework-agnostic and deterministic: handles normalized IDs, flat/nested
 * tree construction, depth-first visible row flattening (with optional child
 * pagination rows), root bucketing, and grouped subtotal normalization.
 */

export const DEFAULT_GET_ID = (node) => node?.id ?? node?.pk ?? node?.uuid ?? node?.code ?? null;

export const DEFAULT_GET_PARENT_ID = (node) => {
  if (!node || typeof node !== 'object') return null;
  if (node.parent_id !== undefined && node.parent_id !== null && node.parent_id !== '') {
    return node.parent_id;
  }
  if (node.parentId !== undefined && node.parentId !== null && node.parentId !== '') {
    return node.parentId;
  }
  if (node.parent !== undefined && node.parent !== null && node.parent !== '') {
    if (typeof node.parent === 'object') {
      return node.parent.id ?? node.parent.pk ?? node.parent.uuid ?? null;
    }
    return node.parent;
  }
  return null;
};

export const DEFAULT_GET_HAS_CHILDREN = (node) => {
  if (!node || typeof node !== 'object') return false;
  if (node.has_children !== undefined && node.has_children !== null) {
    return Boolean(node.has_children);
  }
  if (node.hasChildren !== undefined && node.hasChildren !== null) {
    return Boolean(node.hasChildren);
  }
  if (typeof node.children_count === 'number') {
    return node.children_count > 0;
  }
  if (typeof node.child_count === 'number') {
    return node.child_count > 0;
  }
  if (Array.isArray(node.children)) {
    return node.children.length > 0;
  }
  return false;
};

/**
 * Normalizes any numeric/string node identifier to a stable string key (or null).
 * Prevents `1` vs `'1'` mismatches across Sets and Maps.
 */
export function normalizeTreeId(id) {
  if (id === null || id === undefined || id === '') return null;
  return String(id);
}

/**
 * Extracts normalized ID from a tree node.
 */
export function getTreeNodeId(node, getId = DEFAULT_GET_ID) {
  return normalizeTreeId(getId(node));
}

/**
 * Extracts normalized parent ID from a tree node.
 */
export function getTreeParentId(node, getParentId = DEFAULT_GET_PARENT_ID) {
  return normalizeTreeId(getParentId(node));
}

/**
 * Resolves whether a tree node is expandable.
 */
export function getTreeHasChildren(node, getHasChildren = DEFAULT_GET_HAS_CHILDREN) {
  return Boolean(getHasChildren(node));
}

/**
 * Unwraps standard ERP / DRF array and paginated tree responses into a uniform envelope:
 * `{ items, hasMore, nextPage, currentPage, totalPages, totalCount, pagination }`.
 */
export function unwrapTreeItems(response) {
  if (!response) {
    return {
      items: [],
      hasMore: false,
      nextPage: null,
      currentPage: 1,
      totalPages: 1,
      totalCount: 0,
      pagination: null,
    };
  }

  if (Array.isArray(response)) {
    return {
      items: response,
      hasMore: false,
      nextPage: null,
      currentPage: 1,
      totalPages: 1,
      totalCount: response.length,
      pagination: null,
    };
  }

  let items = [];
  if (Array.isArray(response.results)) {
    items = response.results;
  } else if (Array.isArray(response.data)) {
    items = response.data;
  } else if (Array.isArray(response.items)) {
    items = response.items;
  } else if (Array.isArray(response.accounts)) {
    items = response.accounts;
  } else if (Array.isArray(response.children)) {
    items = response.children;
  } else if (Array.isArray(response.rows)) {
    items = response.rows;
  } else if (response.data && typeof response.data === 'object') {
    if (Array.isArray(response.data.results)) items = response.data.results;
    else if (Array.isArray(response.data.items)) items = response.data.items;
    else if (Array.isArray(response.data.data)) items = response.data.data;
  }

  const pagination = response.pagination || response.meta || response.data?.pagination || null;
  const currentPage = Number(
    pagination?.current_page ??
      pagination?.currentPage ??
      response.current_page ??
      response.currentPage ??
      response.page ??
      1
  );
  const totalPages = Number(
    pagination?.total_pages ??
      pagination?.totalPage ??
      response.total_pages ??
      response.totalPage ??
      0
  );

  const explicitHasMore =
    response.has_more ??
    response.hasMore ??
    response.has_next ??
    response.hasNext ??
    pagination?.has_more ??
    pagination?.hasMore ??
    pagination?.has_next ??
    pagination?.hasNext;

  const hasMore =
    explicitHasMore !== undefined
      ? Boolean(explicitHasMore)
      : Boolean(response.next || pagination?.next || (totalPages > 0 && currentPage < totalPages));

  const nextPage = hasMore ? currentPage + 1 : null;
  const totalCount = Number(
    pagination?.total_records ??
      pagination?.totalRecords ??
      pagination?.count ??
      response.count ??
      response.total ??
      items.length
  );

  return {
    items,
    hasMore,
    nextPage,
    currentPage: Number.isFinite(currentPage) && currentPage > 0 ? currentPage : 1,
    totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : hasMore ? currentPage + 1 : 1,
    totalCount: Number.isFinite(totalCount) ? totalCount : items.length,
    pagination,
  };
}

/**
 * Builds a normalized tree store (`nodesById`, `childrenByParent`, `rootIds`, `expandedIds`)
 * from either a flat array with parent references OR a nested array with `.children`.
 */
export function buildTreeFromFlat(
  items = [],
  {
    getId = DEFAULT_GET_ID,
    getParentId = DEFAULT_GET_PARENT_ID,
    autoExpandParents = true,
  } = {}
) {
  const nodesById = {};
  const orderedIds = [];
  const inferredParents = {};

  const ingest = (list, implicitParentId = null) => {
    if (!Array.isArray(list)) return;
    for (const rawNode of list) {
      if (!rawNode || typeof rawNode !== 'object') continue;
      const id = getTreeNodeId(rawNode, getId);
      if (!id) continue;

      if (!Object.prototype.hasOwnProperty.call(nodesById, id)) {
        orderedIds.push(id);
      }
      nodesById[id] = rawNode;

      const explicitParentId = getTreeParentId(rawNode, getParentId);
      const effectiveParent = explicitParentId ?? implicitParentId;
      if (effectiveParent !== null && effectiveParent !== id) {
        inferredParents[id] = effectiveParent;
      }

      if (Array.isArray(rawNode.children) && rawNode.children.length > 0) {
        ingest(rawNode.children, id);
      }
    }
  };

  ingest(items, null);

  const childrenByParent = {};
  const rootIds = [];

  for (const id of orderedIds) {
    const parentId = inferredParents[id] ?? null;
    if (parentId && Object.prototype.hasOwnProperty.call(nodesById, parentId)) {
      if (!childrenByParent[parentId]) {
        childrenByParent[parentId] = [];
      }
      if (!childrenByParent[parentId].includes(id)) {
        childrenByParent[parentId].push(id);
      }
    } else if (!rootIds.includes(id)) {
      rootIds.push(id);
    }
  }

  const expandedIds = new Set();
  if (autoExpandParents) {
    for (const parentId of Object.keys(childrenByParent)) {
      if (childrenByParent[parentId].length > 0) {
        expandedIds.add(parentId);
      }
    }
  }

  return {
    nodesById,
    childrenByParent,
    rootIds,
    expandedIds,
  };
}

/**
 * Depth-first flattening of the currently visible tree nodes into an ordered
 * tabular row list suitable for `CrudTreeTable`.
 *
 * Each returned row preserves all original node fields and attaches:
 * - `level`: 0-based tree depth
 * - `has_children`: resolved boolean expandability
 * - `_tree`: `{ id, parentId, level, hasChildren, isExpanded, isLoading, childCount, hasLoadedChildren }`
 *
 * When `includeLoadMoreRows` is true and an expanded parent has paginated
 * children with `hasMore === true`, appends a synthetic `_isLoadMoreRow` entry
 * at `level + 1` so the table can render an inline "Load more" control.
 */
export function flattenVisibleTree({
  rootIds = [],
  nodesById = {},
  childrenByParent = {},
  expandedIds = new Set(),
  loadingIds = new Set(),
  childPaginationByParent = {},
  getHasChildren = DEFAULT_GET_HAS_CHILDREN,
  includeLoadMoreRows = false,
} = {}) {
  const rows = [];
  const visited = new Set();

  const walk = (idList, level, parentId) => {
    if (!Array.isArray(idList)) return;

    for (const rawId of idList) {
      const id = normalizeTreeId(rawId);
      if (!id || visited.has(id)) continue;
      const node = nodesById[id];
      if (!node) continue;

      visited.add(id);

      const hasLoadedChildren = Object.prototype.hasOwnProperty.call(childrenByParent, id);
      const childIds = hasLoadedChildren ? childrenByParent[id] : [];
      const hasChildren = hasLoadedChildren
        ? childIds.length > 0
        : getTreeHasChildren(node, getHasChildren);

      const isExpanded = expandedIds instanceof Set ? expandedIds.has(id) : Boolean(expandedIds?.[id]);
      const isLoading = loadingIds instanceof Set ? loadingIds.has(id) : Boolean(loadingIds?.[id]);

      rows.push({
        ...node,
        level,
        has_children: hasChildren,
        _tree: {
          id,
          parentId,
          level,
          hasChildren,
          isExpanded,
          isLoading,
          childCount: childIds.length,
          hasLoadedChildren,
        },
      });

      if (isExpanded) {
        if (childIds.length > 0) {
          walk(childIds, level + 1, id);
        }

        const childPage = childPaginationByParent?.[id];
        if (includeLoadMoreRows && childPage?.hasMore) {
          rows.push({
            id: `__load_more__:${id}`,
            _isLoadMoreRow: true,
            _parentId: id,
            level: level + 1,
            has_children: false,
            pagination: childPage,
            _tree: {
              id: `__load_more__:${id}`,
              parentId: id,
              level: level + 1,
              hasChildren: false,
              isExpanded: false,
              isLoading: Boolean(childPage.loading),
              isLoadMore: true,
            },
          });
        }
      }
    }
  };

  walk(rootIds, 0, null);
  return rows;
}

/**
 * Classifies root nodes into named buckets (e.g., COA mother vs entity buckets).
 *
 * @param {Array} rootNodes
 * @param {string|Function} classifier - Field name or `(node) => bucketKey`
 * @returns {Record<string, Array>}
 */
export function groupRootsBy(rootNodes = [], classifier) {
  const buckets = {};
  if (!Array.isArray(rootNodes)) return buckets;

  for (const node of rootNodes) {
    const rawKey =
      typeof classifier === 'function'
        ? classifier(node)
        : typeof classifier === 'string'
        ? node?.[classifier]
        : 'default';
    const key = rawKey !== undefined && rawKey !== null && rawKey !== '' ? String(rawKey) : 'other';
    if (!buckets[key]) buckets[key] = [];
    buckets[key].push(node);
  }

  return buckets;
}

/**
 * Computes exact subtotals for a group of records using `erpMoney` fixed-point math.
 */
function computeGroupSubtotal(rows, key, computeSubtotal, decimals = 2) {
  if (!computeSubtotal) return null;
  if (typeof computeSubtotal === 'function') {
    return computeSubtotal(rows, key);
  }
  if (typeof computeSubtotal === 'object') {
    const result = {};
    for (const [colKey, spec] of Object.entries(computeSubtotal)) {
      if (typeof spec === 'function') {
        result[colKey] = spec(rows, key);
      } else if (spec === 'sum') {
        result[colKey] = sumMoney(rows, decimals, (r) => r?.[colKey] ?? 0);
      } else if (spec === 'avg') {
        const total = sumMoney(rows, decimals, (r) => r?.[colKey] ?? 0);
        result[colKey] = rows.length > 0 ? divMoney(total, rows.length, decimals) : 0;
      } else if (spec === 'count') {
        result[colKey] = rows.length;
      }
    }
    return result;
  }
  return null;
}

/**
 * Groups a flat array of records by field name or selector function into
 * normalized group descriptors for `CrudGroupedTable`.
 */
export function groupRecordsBy(
  records = [],
  {
    groupBy,
    labelMap = {},
    emptyGroupKey = 'ungrouped',
    emptyGroupLabel = 'Ungrouped',
    computeSubtotal = null,
    decimals = 2,
    sortGroups = null,
  } = {}
) {
  if (!Array.isArray(records) || records.length === 0) return [];

  const groupMap = new Map();

  for (const row of records) {
    const rawKey =
      typeof groupBy === 'function'
        ? groupBy(row)
        : typeof groupBy === 'string'
        ? row?.[groupBy]
        : emptyGroupKey;
    const key =
      rawKey !== undefined && rawKey !== null && rawKey !== '' ? String(rawKey) : emptyGroupKey;

    if (!groupMap.has(key)) {
      groupMap.set(key, []);
    }
    groupMap.get(key).push(row);
  }

  const groups = Array.from(groupMap.entries()).map(([key, rows]) => {
    const label =
      labelMap?.[key] || (key === emptyGroupKey ? emptyGroupLabel : key);
    const subtotal = computeGroupSubtotal(rows, key, computeSubtotal, decimals);
    return {
      key,
      label,
      count: rows.length,
      rows,
      items: rows,
      rawData: { rows, items: rows, subtotal },
      subtotal,
      icon: null,
      badge: null,
      meta: null,
    };
  });

  if (typeof sortGroups === 'function') {
    groups.sort(sortGroups);
  }

  return groups;
}

/**
 * Normalizes either a section map (`{ [key]: sectionData }`) OR an array of
 * group objects into a uniform descriptor list for `CrudGroupedTable`.
 *
 * Handles nested category structures like Budget Items (`{ categories: [{ data: [...] }] }`)
 * as well as direct arrays (`{ rows }` / `{ items }` / `{ data }` / `[...]`).
 */
export function normalizeGroupedSections(
  sections,
  { labelMap = {}, getItemCount = null } = {}
) {
  if (!sections) return [];

  const extractCount = (key, raw, rows) => {
    if (typeof getItemCount === 'function') {
      const custom = getItemCount(raw, key);
      if (typeof custom === 'number') return custom;
    }
    if (typeof raw?.count === 'number') return raw.count;
    if (typeof raw?.itemCount === 'number') return raw.itemCount;
    if (Array.isArray(rows) && rows.length > 0) return rows.length;
    if (Array.isArray(raw?.categories)) {
      return raw.categories.reduce(
        (acc, cat) => acc + (cat?.data?.length || cat?.items?.length || cat?.rows?.length || 0),
        0
      );
    }
    return Array.isArray(rows) ? rows.length : 0;
  };

  if (Array.isArray(sections)) {
    return sections
      .filter(Boolean)
      .map((entry, idx) => {
        const key = String(entry.key ?? entry.id ?? idx);
        const rows = Array.isArray(entry.rows)
          ? entry.rows
          : Array.isArray(entry.items)
          ? entry.items
          : Array.isArray(entry.data)
          ? entry.data
          : [];
        return {
          key,
          label: entry.label || labelMap?.[key] || key,
          count: extractCount(key, entry, rows),
          rows,
          items: rows,
          rawData: entry.rawData ?? entry,
          subtotal: entry.subtotal ?? null,
          icon: entry.icon || null,
          badge: entry.badge ?? null,
          meta: entry.meta ?? null,
        };
      });
  }

  if (typeof sections === 'object') {
    return Object.entries(sections).map(([key, value]) => {
      const isArr = Array.isArray(value);
      const raw = isArr ? { rows: value, items: value } : value || {};
      const rows = isArr
        ? value
        : Array.isArray(raw.rows)
        ? raw.rows
        : Array.isArray(raw.items)
        ? raw.items
        : Array.isArray(raw.data)
        ? raw.data
        : [];
      return {
        key,
        label: raw.label || labelMap?.[key] || key,
        count: extractCount(key, raw, rows),
        rows,
        items: rows,
        rawData: raw,
        subtotal: raw.subtotal ?? null,
        icon: raw.icon || null,
        badge: raw.badge ?? null,
        meta: raw.meta ?? null,
      };
    });
  }

  return [];
}
