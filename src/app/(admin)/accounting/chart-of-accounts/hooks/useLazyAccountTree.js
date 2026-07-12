import { useCallback, useReducer, useRef } from 'react';
import { accountApi } from '../utils/accountApi';

/**
 * Normalized, lazily-filled store for the Chart of Accounts tree.
 *
 * The tree is loaded one level at a time:
 *  - `loadRoots` fetches only the root accounts (grouped into mother / entity COAs),
 *    each carrying a `has_children` flag.
 *  - `toggle` expands a node, fetching its direct children the first time and caching
 *    them so re-expanding is instant (no refetch).
 *  - `search` swaps in a server-side result set (matches + ancestors) and auto-expands
 *    the path to every match.
 *
 * State is normalized so any node can be updated in O(1) without walking the tree.
 */

const sid = (v) => (v === null || v === undefined ? null : String(v));

const initialState = {
    nodesById: {},            // id -> account node
    childrenByParent: {},     // parentId -> [childId, ...]  (key present === loaded)
    motherRootIds: [],        // root ids with no reference_id
    entityRootIds: {},        // reference_id -> [root id, ...]
    expanded: {},             // id -> true
    loading: {},              // id -> true (children being fetched)
    searchMode: false,
};

/** Split a flat list of root nodes into mother vs entity buckets, returning ids. */
const groupRoots = (nodes) => {
    const motherRootIds = [];
    const entityRootIds = {};
    const nodesById = {};
    nodes.forEach((node) => {
        const id = sid(node.id);
        nodesById[id] = node;
        const ref = node.reference_id;
        if (ref) {
            const key = sid(ref);
            (entityRootIds[key] = entityRootIds[key] || []).push(id);
        } else {
            motherRootIds.push(id);
        }
    });
    return {
 motherRootIds,
entityRootIds,
nodesById 
};
};

const reducer = (state, action) => {
    switch (action.type) {
        case 'RESET':
            return { ...initialState };

        case 'SET_ROOTS': {
            const { motherRootIds, entityRootIds, nodesById } = groupRoots(action.nodes);
            return {
                ...initialState,
                nodesById,
                motherRootIds,
                entityRootIds,
            };
        }

        case 'SET_LOADING':
            return {
                ...state,
                loading: {
 ...state.loading,
[action.id]: action.value 
},
            };

        case 'SET_CHILDREN': {
            const parentId = sid(action.parentId);
            const nodesById = { ...state.nodesById };
            const childIds = action.nodes.map((node) => {
                const id = sid(node.id);
                nodesById[id] = node;
                return id;
            });
            const loading = { ...state.loading };
            delete loading[parentId];
            return {
                ...state,
                nodesById,
                childrenByParent: {
 ...state.childrenByParent,
[parentId]: childIds 
},
                loading,
                // a parent we just loaded reflects whether it truly has children
                ...(state.nodesById[parentId]
                    ? {
                          nodesById: {
                              ...nodesById,
                              [parentId]: {
                                  ...nodesById[parentId],
                                  has_children: childIds.length > 0,
                              },
                          },
                      }
                    : {}),
            };
        }

        case 'TOGGLE': {
            const id = sid(action.id);
            const expanded = { ...state.expanded };
            if (expanded[id]) delete expanded[id];
            else expanded[id] = true;
            return {
 ...state,
expanded 
};
        }

        case 'SET_EXPANDED':
            return {
 ...state,
expanded: action.expanded 
};

        case 'SET_ALL_NODES': {
            const results = action.nodes || [];
            const nodesById = {};
            const idSet = new Set(results.map((n) => sid(n.id)));
            results.forEach((n) => {
                nodesById[sid(n.id)] = n;
            });

            const childrenByParent = {};
            const motherRootIds = [];
            const entityRootIds = {};
            results.forEach((node) => {
                const id = sid(node.id);
                const parentId = sid(node.parent);
                if (parentId && idSet.has(parentId)) {
                    (childrenByParent[parentId] = childrenByParent[parentId] || []).push(id);
                } else {
                    const ref = node.reference_id;
                    if (ref) {
                        const key = sid(ref);
                        (entityRootIds[key] = entityRootIds[key] || []).push(id);
                    } else {
                        motherRootIds.push(id);
                    }
                }
            });

            // Expand all nodes that have children
            const expanded = {};
            Object.keys(childrenByParent).forEach((pid) => {
                expanded[pid] = true;
            });

            return {
                ...state,
                nodesById,
                childrenByParent,
                motherRootIds,
                entityRootIds,
                expanded,
            };
        }

        case 'APPLY_SEARCH': {
            const results = action.results || [];
            const nodesById = {};
            const idSet = new Set(results.map((n) => sid(n.id)));
            results.forEach((n) => {
                nodesById[sid(n.id)] = n;
            });

            const childrenByParent = {};
            const motherRootIds = [];
            const entityRootIds = {};
            results.forEach((node) => {
                const id = sid(node.id);
                const parentId = sid(node.parent);
                if (parentId && idSet.has(parentId)) {
                    (childrenByParent[parentId] = childrenByParent[parentId] || []).push(id);
                } else {
                    // top-most visible node (root or its parent isn't in the result set)
                    const ref = node.reference_id;
                    if (ref) {
                        const key = sid(ref);
                        (entityRootIds[key] = entityRootIds[key] || []).push(id);
                    } else {
                        motherRootIds.push(id);
                    }
                }
            });

            // expand every node that has children within the result set
            const expanded = {};
            Object.keys(childrenByParent).forEach((pid) => {
                expanded[pid] = true;
            });

            return {
                ...initialState,
                searchMode: true,
                nodesById,
                childrenByParent,
                motherRootIds,
                entityRootIds,
                expanded,
            };
        }

        default:
            return state;
    }
};

export const useLazyAccountTree = () => {
    const [state, dispatch] = useReducer(reducer, initialState);
    // Active query context (company + filters) reused for every level fetch.
    const queryRef = useRef({
 companyId: null,
accountType: '',
showInactive: false 
});
    // Latest state, for async recursion that must read fresh values (expandAll).
    const stateRef = useRef(state);
    stateRef.current = state;

    const loadRoots = useCallback(async (params = {}) => {
        queryRef.current = {
            companyId: params.companyId ?? queryRef.current.companyId,
            accountType: params.accountType ?? queryRef.current.accountType,
            showInactive: params.showInactive ?? queryRef.current.showInactive,
        };
        const data = await accountApi.getRoots(
            queryRef.current.companyId,
            buildLevelFiltersFromRef(queryRef)
        );
        const mother = Array.isArray(data?.mother_coa) ? data.mother_coa : [];
        const entity = data?.entity_coa ? Object.values(data.entity_coa).flat() : [];
        dispatch({
 type: 'SET_ROOTS',
nodes: [...mother, ...entity] 
});
    }, []);

    const fetchChildren = useCallback(async (parentId) => {
        const data = await accountApi.getChildren(
            queryRef.current.companyId,
            parentId,
            buildLevelFiltersFromRef(queryRef)
        );
        return Array.isArray(data) ? data : [];
    }, []);

    const toggle = useCallback(async (account) => {
        const id = sid(account.id);
        const isOpen = !!stateRef.current.expanded[id];
        // Collapsing is always instant.
        if (isOpen) {
            dispatch({
 type: 'TOGGLE',
id 
});
            return;
        }
        // Expanding: load children once, then keep them cached.
        const alreadyLoaded = stateRef.current.childrenByParent[id] !== undefined;
        if (!alreadyLoaded && account.has_children) {
            dispatch({
 type: 'SET_LOADING',
id,
value: true 
});
            try {
                const children = await fetchChildren(id);
                dispatch({
 type: 'SET_CHILDREN',
parentId: id,
nodes: children 
});
            } catch (e) {
                // Keep the node collapsed on failure; surface via console rather than crash.
                console.error('Failed to load account children:', e);
                dispatch({
 type: 'SET_LOADING',
id,
value: false 
});
                return;
            }
        }
        dispatch({
 type: 'TOGGLE',
id 
});
    }, [fetchChildren]);

    const collapseAll = useCallback(() => {
        dispatch({
 type: 'SET_EXPANDED',
expanded: {} 
});
    }, []);

    const expandingRef = useRef(false);

    // Fetch all nodes recursively in a single call using the expand_all=true endpoint.
    const expandAll = useCallback(async () => {
        if (expandingRef.current) return;
        expandingRef.current = true;
        try {
            const data = await accountApi.getExpandedAll(
                queryRef.current.companyId,
                buildLevelFiltersFromRef(queryRef)
            );
            const mother = Array.isArray(data?.mother_coa) ? data.mother_coa : [];
            const entity = data?.entity_coa ? Object.values(data.entity_coa).flat() : [];
            dispatch({
 type: 'SET_ALL_NODES',
nodes: [...mother, ...entity] 
});
        } finally {
            expandingRef.current = false;
        }
    }, []);

    const search = useCallback(async (q) => {
        const results = await accountApi.searchAccounts(queryRef.current.companyId, q);
        dispatch({
 type: 'APPLY_SEARCH',
results: Array.isArray(results) ? results : [] 
});
    }, []);

    const clearSearch = useCallback(async () => {
        await loadRoots();
    }, [loadRoots]);

    // After a create/edit/delete, refresh just the affected level.
    const reloadParent = useCallback(async (parentId) => {
        if (!parentId) {
            await loadRoots();
            return;
        }
        const id = sid(parentId);
        const children = await fetchChildren(id);
        dispatch({
 type: 'SET_CHILDREN',
parentId: id,
nodes: children 
});
    }, [loadRoots, fetchChildren]);

    // Selectors
    const getChildNodes = useCallback((parentId) => {
        const ids = stateRef.current.childrenByParent[sid(parentId)];
        if (!ids) return [];
        return ids.map((cid) => stateRef.current.nodesById[cid]).filter(Boolean);
    }, []);

    const isExpanded = useCallback((id) => !!stateRef.current.expanded[sid(id)], []);
    const isLoading = useCallback((id) => !!stateRef.current.loading[sid(id)], []);

    const motherRootNodes = state.motherRootIds
        .map((id) => state.nodesById[id])
        .filter(Boolean);

    const entityRootGroups = Object.fromEntries(
        Object.entries(state.entityRootIds).map(([ref, ids]) => [
            ref,
            ids.map((id) => state.nodesById[id]).filter(Boolean),
        ])
    );

    const totalRootCount =
        state.motherRootIds.length +
        Object.values(state.entityRootIds).reduce((sum, ids) => sum + ids.length, 0);

    return {
        // selectors
        motherRootNodes,
        entityRootGroups,
        getChildNodes,
        isExpanded,
        isLoading,
        searchMode: state.searchMode,
        hasMotherCoa: state.motherRootIds.length > 0,
        totalRootCount,
        loadedCount: Object.keys(state.nodesById).length,
        // actions
        loadRoots,
        toggle,
        expandAll,
        collapseAll,
        search,
        clearSearch,
        reloadParent,
    };
};

/** Pull the per-level filters (account_type / is_active) out of the query ref. */
function buildLevelFiltersFromRef(queryRef) {
    const { accountType, showInactive } = queryRef.current;
    const extra = {};
    if (accountType) extra.account_type = accountType;
    if (!showInactive) extra.is_active = true;
    return extra;
}
