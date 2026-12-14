'use client';

import { useReducer, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  DEFAULT_GET_ID,
  DEFAULT_GET_PARENT_ID,
  DEFAULT_GET_HAS_CHILDREN,
  normalizeTreeId,
  getTreeNodeId,
  getTreeHasChildren,
  unwrapTreeItems,
  buildTreeFromFlat,
  flattenVisibleTree,
} from './treeHelpers';

function areRootArraysEquivalent(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false;
    const keysX = Object.keys(x);
    const keysY = Object.keys(y);
    if (keysX.length !== keysY.length) return false;
    for (const k of keysX) {
      if (x[k] !== y[k]) return false;
    }
  }
  return true;
}

const INITIAL_STATE = {
  nodesById: {},
  childrenByParent: {},
  childPaginationByParent: {},
  rootIds: [],
  expandedIds: new Set(),
  loadingIds: new Set(),
  rootsLoading: false,
  expandingAll: false,
  searching: false,
  searchMode: false,
  searchQuery: '',
  error: null,
};

function createInitialState(initialExpandedIds) {
  if (!initialExpandedIds) return INITIAL_STATE;
  const expanded = new Set();
  for (const id of initialExpandedIds) {
    const norm = normalizeTreeId(id);
    if (norm) expanded.add(norm);
  }
  return {
    ...INITIAL_STATE,
    expandedIds: expanded,
  };
}

function treeReducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return createInitialState(action.initialExpandedIds);

    case 'SET_ROOTS_LOADING':
      return {
        ...state,
        rootsLoading: Boolean(action.loading),
        error: action.loading ? null : state.error,
      };

    case 'SET_ROOTS': {
      const {
        items,
        getId,
        preserveExpanded = false,
      } = action;

      const nextNodes = preserveExpanded ? { ...state.nodesById } : {};
      const rootIds = [];
      for (const item of items) {
        const id = getTreeNodeId(item, getId);
        if (!id) continue;
        nextNodes[id] = item;
        if (!rootIds.includes(id)) rootIds.push(id);
      }

      return {
        ...state,
        nodesById: nextNodes,
        rootIds,
        childrenByParent: preserveExpanded ? state.childrenByParent : {},
        childPaginationByParent: preserveExpanded ? state.childPaginationByParent : {},
        expandedIds: preserveExpanded ? state.expandedIds : new Set(),
        loadingIds: preserveExpanded ? state.loadingIds : new Set(),
        rootsLoading: false,
        searchMode: false,
        searchQuery: '',
        error: null,
      };
    }

    case 'SET_NODE_LOADING': {
      const next = new Set(state.loadingIds);
      if (action.loading) next.add(action.id);
      else next.delete(action.id);
      return { ...state, loadingIds: next };
    }

    case 'SET_CHILD_PAGE_LOADING': {
      const prev = state.childPaginationByParent[action.parentId] || {};
      return {
        ...state,
        childPaginationByParent: {
          ...state.childPaginationByParent,
          [action.parentId]: { ...prev, loading: Boolean(action.loading) },
        },
      };
    }

    case 'SET_CHILDREN': {
      const {
        parentId,
        items,
        getId,
        append = false,
        pagination = null,
        expand = true,
      } = action;

      const nextNodes = { ...state.nodesById };
      const existing = append && Array.isArray(state.childrenByParent[parentId])
        ? [...state.childrenByParent[parentId]]
        : [];

      for (const child of items) {
        const cid = getTreeNodeId(child, getId);
        if (!cid) continue;
        nextNodes[cid] = child;
        if (!existing.includes(cid)) existing.push(cid);
      }

      // Sync parent's has_children flag with authoritative loaded child count
      if (nextNodes[parentId]) {
        nextNodes[parentId] = {
          ...nextNodes[parentId],
          has_children: existing.length > 0,
        };
      }

      const nextExpanded = new Set(state.expandedIds);
      if (expand) nextExpanded.add(parentId);

      const nextLoading = new Set(state.loadingIds);
      nextLoading.delete(parentId);

      const nextPagination = { ...state.childPaginationByParent };
      if (pagination) {
        nextPagination[parentId] = { ...pagination, loading: false };
      } else {
        delete nextPagination[parentId];
      }

      return {
        ...state,
        nodesById: nextNodes,
        childrenByParent: {
          ...state.childrenByParent,
          [parentId]: existing,
        },
        childPaginationByParent: nextPagination,
        expandedIds: nextExpanded,
        loadingIds: nextLoading,
      };
    }

    case 'EXPAND_NODE': {
      if (state.expandedIds.has(action.id)) return state;
      const next = new Set(state.expandedIds);
      next.add(action.id);
      return { ...state, expandedIds: next };
    }

    case 'COLLAPSE_NODE': {
      if (!state.expandedIds.has(action.id)) return state;
      const next = new Set(state.expandedIds);
      next.delete(action.id);
      return { ...state, expandedIds: next };
    }

    case 'COLLAPSE_ALL':
      return {
        ...state,
        expandedIds: new Set(),
      };

    case 'SET_EXPANDING_ALL':
      return {
        ...state,
        expandingAll: Boolean(action.loading),
      };

    case 'SET_SEARCHING':
      return {
        ...state,
        searching: Boolean(action.loading),
      };

    case 'APPLY_FULL_TREE':
      return {
        ...state,
        nodesById: action.nodesById,
        childrenByParent: action.childrenByParent,
        childPaginationByParent: {},
        rootIds: action.rootIds,
        expandedIds: action.expandedIds,
        loadingIds: new Set(),
        rootsLoading: false,
        expandingAll: false,
        searching: false,
        searchMode: Boolean(action.searchMode),
        searchQuery: action.searchQuery ?? '',
        error: null,
      };

    case 'UPSERT_NODE': {
      const { node, getId, parentId } = action;
      const id = getTreeNodeId(node, getId);
      if (!id) return state;

      const nextNodes = { ...state.nodesById, [id]: { ...(state.nodesById[id] || {}), ...node } };
      let nextRootIds = state.rootIds;
      let nextChildrenByParent = state.childrenByParent;

      const normParent = normalizeTreeId(parentId);
      if (normParent) {
        if (Object.prototype.hasOwnProperty.call(state.childrenByParent, normParent)) {
          const prevKids = state.childrenByParent[normParent];
          if (!prevKids.includes(id)) {
            nextChildrenByParent = {
              ...state.childrenByParent,
              [normParent]: [...prevKids, id],
            };
          }
        }
        if (nextNodes[normParent]) {
          nextNodes[normParent] = { ...nextNodes[normParent], has_children: true };
        }
      } else if (!state.rootIds.includes(id)) {
        nextRootIds = [...state.rootIds, id];
      }

      return {
        ...state,
        nodesById: nextNodes,
        rootIds: nextRootIds,
        childrenByParent: nextChildrenByParent,
      };
    }

    case 'REMOVE_NODE': {
      const id = normalizeTreeId(action.id);
      if (!id) return state;

      const nextNodes = { ...state.nodesById };
      delete nextNodes[id];

      const nextRootIds = state.rootIds.filter((rid) => rid !== id);
      const nextChildrenByParent = {};
      for (const [pid, kids] of Object.entries(state.childrenByParent)) {
        if (pid === id) continue;
        const filtered = kids.filter((cid) => cid !== id);
        nextChildrenByParent[pid] = filtered;
        if (filtered.length === 0 && nextNodes[pid]) {
          nextNodes[pid] = { ...nextNodes[pid], has_children: false };
        }
      }

      const nextExpanded = new Set(state.expandedIds);
      nextExpanded.delete(id);

      const nextLoading = new Set(state.loadingIds);
      nextLoading.delete(id);

      return {
        ...state,
        nodesById: nextNodes,
        rootIds: nextRootIds,
        childrenByParent: nextChildrenByParent,
        expandedIds: nextExpanded,
        loadingIds: nextLoading,
      };
    }

    case 'SET_ERROR':
      return {
        ...state,
        rootsLoading: false,
        expandingAll: false,
        searching: false,
        error: action.error,
      };

    default:
      return state;
  }
}

/**
 * Unified Lazy Tree State Engine for Architecture G.
 *
 * Supports two root modes seamlessly:
 * 1. Controlled roots (`roots` prop from `useCrudList` / TanStack Query, e.g., WBS or Portfolio Hierarchy)
 * 2. Imperative async roots (`fetchRoots(params)`, e.g., Chart of Accounts)
 *
 * Features:
 * - Normalized `nodesById` + `childrenByParent` store with zero duplicate fetches
 * - Per-node loading indicators (`loadingIds` / `isLoading(id)`)
 * - Optional paginated children (`loadMoreChildren(parentId)`)
 * - `expandAll` via optional single-shot `fetchAll` or safe recursive level expansion
 * - Server-side `search(query)` with automatic ancestor-path expansion + `clearSearch()`
 * - Targeted branch refresh via `reloadParent(parentId)`
 * - Memoized `flatRows` ready to pass straight into `CrudTreeTable`
 */
export function useLazyTree({
  roots,
  fetchRoots,
  fetchChildren,
  fetchAll,
  searchTree,
  getId = DEFAULT_GET_ID,
  getParentId = DEFAULT_GET_PARENT_ID,
  getHasChildren = DEFAULT_GET_HAS_CHILDREN,
  childPageSize = 20,
  initialExpandedIds = null,
  autoLoad = false,
  resetOnRootsChange = true,
  includeLoadMoreRows = false,
  onError = null,
} = {}) {
  const [state, dispatch] = useReducer(treeReducer, initialExpandedIds, createInitialState);

  const stateRef = useRef(state);
  stateRef.current = state;

  const callbacksRef = useRef({
    fetchRoots,
    fetchChildren,
    fetchAll,
    searchTree,
    getId,
    getParentId,
    getHasChildren,
    onError,
  });
  callbacksRef.current = {
    fetchRoots,
    fetchChildren,
    fetchAll,
    searchTree,
    getId,
    getParentId,
    getHasChildren,
    onError,
  };

  const lastParamsRef = useRef(undefined);
  const lastSyncedRootsRef = useRef(undefined);
  const requestSeqRef = useRef(0);
  const inFlightChildrenRef = useRef(new Set());

  const reportError = useCallback((err, context) => {
    if (typeof callbacksRef.current.onError === 'function') {
      callbacksRef.current.onError(err, context);
    } else {
      console.error(`[useLazyTree] ${context}:`, err);
    }
  }, []);

  // Sync controlled `roots` array whenever caller updates it (e.g., useCrudList page/filter change)
  const syncRoots = useCallback((items, { preserveExpanded = false } = {}) => {
    const safeItems = Array.isArray(items) ? items : [];
    lastSyncedRootsRef.current = safeItems;
    dispatch({
      type: 'SET_ROOTS',
      items: safeItems,
      getId: callbacksRef.current.getId,
      preserveExpanded,
    });
  }, []);

  useEffect(() => {
    if (roots === undefined) return;
    const safeRoots = Array.isArray(roots) ? roots : [];
    if (
      lastSyncedRootsRef.current !== undefined &&
      areRootArraysEquivalent(lastSyncedRootsRef.current, safeRoots)
    ) {
      return;
    }
    syncRoots(safeRoots, { preserveExpanded: !resetOnRootsChange });
  }, [roots, resetOnRootsChange, syncRoots]);

  // Imperative async root loader
  const loadRoots = useCallback(
    async (params, { preserveExpanded = false } = {}) => {
      const loader = callbacksRef.current.fetchRoots;
      if (typeof loader !== 'function') return [];

      lastParamsRef.current = params;
      const seq = ++requestSeqRef.current;
      dispatch({ type: 'SET_ROOTS_LOADING', loading: true });

      try {
        const res = await loader(params);
        if (seq !== requestSeqRef.current) return [];
        const { items } = unwrapTreeItems(res);
        dispatch({
          type: 'SET_ROOTS',
          items,
          getId: callbacksRef.current.getId,
          preserveExpanded,
        });
        return items;
      } catch (err) {
        if (seq === requestSeqRef.current) {
          dispatch({ type: 'SET_ERROR', error: err });
          reportError(err, 'loadRoots');
        }
        return [];
      }
    },
    [reportError]
  );

  // Optional auto-load on mount for standalone async trees
  useEffect(() => {
    if (autoLoad && typeof fetchRoots === 'function' && roots === undefined) {
      loadRoots();
    }
    // Intentionally triggers only when autoLoad toggles on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad]);

  // Fetch children for a single parent node (page 1 or next page)
  const fetchNodeChildren = useCallback(
    async (nodeOrId, { page = 1, append = false, expand = true, force = false } = {}) => {
      const id =
        typeof nodeOrId === 'object' && nodeOrId !== null
          ? getTreeNodeId(nodeOrId, callbacksRef.current.getId)
          : normalizeTreeId(nodeOrId);

      if (!id) return [];

      const current = stateRef.current;
      const node =
        (typeof nodeOrId === 'object' && nodeOrId !== null ? nodeOrId : current.nodesById[id]) || {
          id,
        };

      const hasCached = Object.prototype.hasOwnProperty.call(current.childrenByParent, id);
      if (hasCached && !force && !append) {
        if (expand) dispatch({ type: 'EXPAND_NODE', id });
        return current.childrenByParent[id].map((cid) => current.nodesById[cid]).filter(Boolean);
      }

      const loader = callbacksRef.current.fetchChildren;
      if (typeof loader !== 'function') {
        if (expand) dispatch({ type: 'EXPAND_NODE', id });
        return [];
      }

      const flightKey = `${id}:${page}`;
      if (inFlightChildrenRef.current.has(flightKey)) return [];
      inFlightChildrenRef.current.add(flightKey);

      if (append) {
        dispatch({ type: 'SET_CHILD_PAGE_LOADING', parentId: id, loading: true });
      } else {
        dispatch({ type: 'SET_NODE_LOADING', id, loading: true });
      }

      try {
        const res = await loader(node, {
          page,
          pageSize: childPageSize,
          params: lastParamsRef.current,
        });
        const unwrapped = unwrapTreeItems(res);
        dispatch({
          type: 'SET_CHILDREN',
          parentId: id,
          items: unwrapped.items,
          getId: callbacksRef.current.getId,
          append,
          expand,
          pagination: unwrapped.hasMore
            ? {
                page: unwrapped.currentPage,
                nextPage: unwrapped.nextPage,
                totalPages: unwrapped.totalPages,
                totalCount: unwrapped.totalCount,
                hasMore: true,
              }
            : null,
        });
        return unwrapped.items;
      } catch (err) {
        if (append) {
          dispatch({ type: 'SET_CHILD_PAGE_LOADING', parentId: id, loading: false });
        } else {
          dispatch({ type: 'SET_NODE_LOADING', id, loading: false });
        }
        reportError(err, `fetchChildren(${id})`);
        return [];
      } finally {
        inFlightChildrenRef.current.delete(flightKey);
      }
    },
    [childPageSize, reportError]
  );

  const expandNode = useCallback(
    async (nodeOrId) => fetchNodeChildren(nodeOrId, { page: 1, append: false, expand: true, force: false }),
    [fetchNodeChildren]
  );

  const collapseNode = useCallback((nodeOrId) => {
    const id =
      typeof nodeOrId === 'object' && nodeOrId !== null
        ? getTreeNodeId(nodeOrId, callbacksRef.current.getId)
        : normalizeTreeId(nodeOrId);
    if (!id) return;
    dispatch({ type: 'COLLAPSE_NODE', id });
  }, []);

  const toggle = useCallback(
    async (nodeOrId) => {
      const id =
        typeof nodeOrId === 'object' && nodeOrId !== null
          ? getTreeNodeId(nodeOrId, callbacksRef.current.getId)
          : normalizeTreeId(nodeOrId);
      if (!id) return;

      if (stateRef.current.expandedIds.has(id)) {
        dispatch({ type: 'COLLAPSE_NODE', id });
        return;
      }

      await fetchNodeChildren(nodeOrId, { page: 1, append: false, expand: true, force: false });
    },
    [fetchNodeChildren]
  );

  const loadMoreChildren = useCallback(
    async (parentIdOrNode) => {
      const parentId =
        typeof parentIdOrNode === 'object' && parentIdOrNode !== null
          ? getTreeNodeId(parentIdOrNode, callbacksRef.current.getId)
          : normalizeTreeId(parentIdOrNode);
      if (!parentId) return [];

      const pageInfo = stateRef.current.childPaginationByParent[parentId];
      if (!pageInfo?.hasMore || pageInfo?.loading) return [];

      return fetchNodeChildren(parentId, {
        page: pageInfo.nextPage || (pageInfo.page || 1) + 1,
        append: true,
        expand: true,
        force: true,
      });
    },
    [fetchNodeChildren]
  );

  const collapseAll = useCallback(() => {
    dispatch({ type: 'COLLAPSE_ALL' });
  }, []);

  const expandAll = useCallback(
    async (params, { maxDepth = 10 } = {}) => {
      const effectiveParams = params !== undefined ? params : lastParamsRef.current;

      // Fast path: backend supports single-shot full tree fetch (e.g. COA expand_all=true)
      if (typeof callbacksRef.current.fetchAll === 'function') {
        const seq = ++requestSeqRef.current;
        dispatch({ type: 'SET_EXPANDING_ALL', loading: true });
        try {
          const res = await callbacksRef.current.fetchAll(effectiveParams);
          if (seq !== requestSeqRef.current) return;
          const { items } = unwrapTreeItems(res);
          const built = buildTreeFromFlat(items, {
            getId: callbacksRef.current.getId,
            getParentId: callbacksRef.current.getParentId,
            autoExpandParents: true,
          });
          dispatch({
            type: 'APPLY_FULL_TREE',
            ...built,
            searchMode: false,
            searchQuery: '',
          });
        } catch (err) {
          if (seq === requestSeqRef.current) {
            dispatch({ type: 'SET_ERROR', error: err });
            reportError(err, 'expandAll');
          }
        }
        return;
      }

      // Fallback path: expand level-by-level via fetchChildren
      dispatch({ type: 'SET_EXPANDING_ALL', loading: true });
      try {
        let frontier = stateRef.current.rootIds
          .map((id) => stateRef.current.nodesById[id])
          .filter(Boolean);
        let depth = 0;
        const visited = new Set();

        while (frontier.length > 0 && depth < maxDepth) {
          const toExpand = frontier.filter((node) => {
            const id = getTreeNodeId(node, callbacksRef.current.getId);
            if (!id || visited.has(id)) return false;
            visited.add(id);
            const hasLoaded = Object.prototype.hasOwnProperty.call(
              stateRef.current.childrenByParent,
              id
            );
            return hasLoaded
              ? stateRef.current.childrenByParent[id].length > 0
              : getTreeHasChildren(node, callbacksRef.current.getHasChildren);
          });

          if (toExpand.length === 0) break;

          const batches = await Promise.all(
            toExpand.map((node) =>
              fetchNodeChildren(node, { page: 1, append: false, expand: true, force: false })
            )
          );

          frontier = batches.flat().filter(Boolean);
          depth += 1;
        }
      } finally {
        dispatch({ type: 'SET_EXPANDING_ALL', loading: false });
      }
    },
    [fetchNodeChildren, reportError]
  );

  const search = useCallback(
    async (query, params) => {
      const trimmed = typeof query === 'string' ? query.trim() : '';
      const effectiveParams = params !== undefined ? params : lastParamsRef.current;

      if (!trimmed) {
        if (typeof callbacksRef.current.fetchRoots === 'function') {
          return loadRoots(effectiveParams);
        }
        dispatch({ type: 'COLLAPSE_ALL' });
        return [];
      }

      if (typeof callbacksRef.current.searchTree !== 'function') {
        return [];
      }

      const seq = ++requestSeqRef.current;
      dispatch({ type: 'SET_SEARCHING', loading: true });

      try {
        const res = await callbacksRef.current.searchTree(trimmed, effectiveParams);
        if (seq !== requestSeqRef.current) return [];
        const { items } = unwrapTreeItems(res);
        const built = buildTreeFromFlat(items, {
          getId: callbacksRef.current.getId,
          getParentId: callbacksRef.current.getParentId,
          autoExpandParents: true,
        });
        dispatch({
          type: 'APPLY_FULL_TREE',
          ...built,
          searchMode: true,
          searchQuery: trimmed,
        });
        return items;
      } catch (err) {
        if (seq === requestSeqRef.current) {
          dispatch({ type: 'SET_ERROR', error: err });
          reportError(err, 'search');
        }
        return [];
      }
    },
    [loadRoots, reportError]
  );

  const clearSearch = useCallback(
    async (params) => {
      const effectiveParams = params !== undefined ? params : lastParamsRef.current;
      if (typeof callbacksRef.current.fetchRoots === 'function') {
        return loadRoots(effectiveParams);
      }
      if (roots !== undefined) {
        syncRoots(roots, { preserveExpanded: false });
      }
      return [];
    },
    [loadRoots, roots, syncRoots]
  );

  const reloadParent = useCallback(
    async (parentIdOrNode, params) => {
      const parentId =
        typeof parentIdOrNode === 'object' && parentIdOrNode !== null
          ? getTreeNodeId(parentIdOrNode, callbacksRef.current.getId)
          : normalizeTreeId(parentIdOrNode);

      if (!parentId) {
        if (typeof callbacksRef.current.fetchRoots === 'function') {
          return loadRoots(params !== undefined ? params : lastParamsRef.current);
        }
        return [];
      }

      return fetchNodeChildren(parentId, {
        page: 1,
        append: false,
        expand: true,
        force: true,
      });
    },
    [fetchNodeChildren, loadRoots]
  );

  const upsertNode = useCallback((node, parentId = null) => {
    dispatch({
      type: 'UPSERT_NODE',
      node,
      parentId,
      getId: callbacksRef.current.getId,
    });
  }, []);

  const removeNode = useCallback((idOrNode) => {
    const id =
      typeof idOrNode === 'object' && idOrNode !== null
        ? getTreeNodeId(idOrNode, callbacksRef.current.getId)
        : normalizeTreeId(idOrNode);
    if (!id) return;
    dispatch({ type: 'REMOVE_NODE', id });
  }, []);

  const reset = useCallback(() => {
    requestSeqRef.current += 1;
    inFlightChildrenRef.current.clear();
    dispatch({ type: 'RESET', initialExpandedIds });
  }, [initialExpandedIds]);

  // Selectors
  const rootNodes = useMemo(
    () => state.rootIds.map((id) => state.nodesById[id]).filter(Boolean),
    [state.rootIds, state.nodesById]
  );

  const flatRows = useMemo(
    () =>
      flattenVisibleTree({
        rootIds: state.rootIds,
        nodesById: state.nodesById,
        childrenByParent: state.childrenByParent,
        expandedIds: state.expandedIds,
        loadingIds: state.loadingIds,
        childPaginationByParent: state.childPaginationByParent,
        getHasChildren: callbacksRef.current.getHasChildren,
        includeLoadMoreRows,
      }),
    [
      state.rootIds,
      state.nodesById,
      state.childrenByParent,
      state.expandedIds,
      state.loadingIds,
      state.childPaginationByParent,
      includeLoadMoreRows,
    ]
  );

  const getNode = useCallback(
    (id) => {
      const norm = normalizeTreeId(id);
      return norm ? state.nodesById[norm] || null : null;
    },
    [state.nodesById]
  );

  const getChildNodes = useCallback(
    (parentId) => {
      const norm = normalizeTreeId(parentId);
      if (!norm) return [];
      const childIds = state.childrenByParent[norm] || [];
      return childIds.map((cid) => state.nodesById[cid]).filter(Boolean);
    },
    [state.childrenByParent, state.nodesById]
  );

  const getChildPagination = useCallback(
    (parentId) => {
      const norm = normalizeTreeId(parentId);
      return norm ? state.childPaginationByParent[norm] || null : null;
    },
    [state.childPaginationByParent]
  );

  const isExpanded = useCallback(
    (id) => {
      const norm = normalizeTreeId(id);
      return norm ? state.expandedIds.has(norm) : false;
    },
    [state.expandedIds]
  );

  const isLoading = useCallback(
    (id) => {
      const norm = normalizeTreeId(id);
      return norm ? state.loadingIds.has(norm) : false;
    },
    [state.loadingIds]
  );

  const hasLoadedChildren = useCallback(
    (id) => {
      const norm = normalizeTreeId(id);
      return norm ? Object.prototype.hasOwnProperty.call(state.childrenByParent, norm) : false;
    },
    [state.childrenByParent]
  );

  const hasMoreChildren = useCallback(
    (id) => {
      const norm = normalizeTreeId(id);
      return norm ? Boolean(state.childPaginationByParent[norm]?.hasMore) : false;
    },
    [state.childPaginationByParent]
  );

  return {
    // State
    nodesById: state.nodesById,
    childrenByParent: state.childrenByParent,
    childPaginationByParent: state.childPaginationByParent,
    rootIds: state.rootIds,
    rootNodes,
    flatRows,
    expandedIds: state.expandedIds,
    loadingIds: state.loadingIds,
    rootsLoading: state.rootsLoading,
    expandingAll: state.expandingAll,
    searching: state.searching,
    searchMode: state.searchMode,
    searchQuery: state.searchQuery,
    error: state.error,

    // Selectors
    getNode,
    getChildNodes,
    getChildPagination,
    isExpanded,
    isLoading,
    hasLoadedChildren,
    hasMoreChildren,

    // Actions
    loadRoots,
    syncRoots,
    toggle,
    expandNode,
    collapseNode,
    loadMoreChildren,
    expandAll,
    collapseAll,
    search,
    clearSearch,
    reloadParent,
    upsertNode,
    removeNode,
    reset,
  };
}

export default useLazyTree;
