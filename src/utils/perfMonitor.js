'use client';

/**
 * Frontend Performance Metrics, Logging & Alerting Engine.
 *
 * Tracks per-route page loads with phase-level attribution:
 *  - Route navigation -> commit (`routeNavMs`)
 *  - First paint after commit (`firstPaintMs`)
 *  - CRUD lifecycle phases (`permissionsMs`, `companyUtilsMs`, `listApiMs`, `totalReadyMs`)
 *  - Individual API request latencies (`apiCalls`)
 *  - Main-thread long tasks (`longTasks`)
 *  - Core Web Vitals (`TTFB`, `FCP`, `LCP`, `INP`, `CLS`)
 *
 * Access live tables in browser DevTools at any time via `window.__nexoraPerf`:
 *  - `__nexoraPerf.summary()`   -> console.table of recent page loads
 *  - `__nexoraPerf.slowest()`   -> top slowest pages
 *  - `__nexoraPerf.apis()`      -> slowest API requests
 *  - `__nexoraPerf.vitals()`    -> Core Web Vitals snapshot
 *  - `__nexoraPerf.alerts()`    -> threshold breaches
 *  - `__nexoraPerf.setDebug(1)` -> enable/disable live console logging
 *  - `__nexoraPerf.exportJson()`-> export JSON report
 *
 * Optional remote ingestion:
 *  Set `NEXT_PUBLIC_PERF_ENDPOINT` to ship slow-page/slow-API alerts and Web Vitals
 *  via `navigator.sendBeacon` (or `fetch(..., { keepalive: true })`).
 */

const MAX_PAGE_ENTRIES = 100;
const MAX_API_ENTRIES = 250;
const MAX_ALERT_ENTRIES = 100;
const DEBUG_STORAGE_KEY = 'nexora_perf_debug';

const parseNumberEnv = (raw, fallback) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const DEFAULT_THRESHOLDS = {
  pageWarnMs: parseNumberEnv(process.env.NEXT_PUBLIC_PERF_PAGE_WARN_MS, 1500),
  pageAlertMs: parseNumberEnv(process.env.NEXT_PUBLIC_PERF_PAGE_ALERT_MS, 3000),
  apiWarnMs: parseNumberEnv(process.env.NEXT_PUBLIC_PERF_API_WARN_MS, 800),
  apiAlertMs: parseNumberEnv(process.env.NEXT_PUBLIC_PERF_API_ALERT_MS, 2000),
  longTaskWarnMs: 150,
  longTaskAlertMs: 300,
};

const now = () => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
};

const round1 = (val) => (typeof val === 'number' && Number.isFinite(val) ? Math.round(val * 10) / 10 : null);

const normalizeUrlPath = (rawUrl) => {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(
      String(rawUrl),
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
    );
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return String(rawUrl);
  }
};

const isBrowser = () => typeof window !== 'undefined';

class PerfMonitor {
  constructor() {
    this.thresholds = { ...DEFAULT_THRESHOLDS };
    this.pages = [];
    this.apis = [];
    this.alerts = [];
    this.vitals = {};
    this.activeNav = null;
    this.activePage = null;
    this._idSeq = 0;
  }

  isLoggingEnabled() {
    if (!isBrowser()) return false;
    try {
      const override = window.localStorage?.getItem(DEBUG_STORAGE_KEY);
      if (override === '1' || override === 'true') return true;
      if (override === '0' || override === 'false') return false;
    } catch {
      // Ignore storage restrictions
    }
    return (
      process.env.NODE_ENV !== 'production' ||
      process.env.NEXT_PUBLIC_PERF_LOGGING === 'true'
    );
  }

  setDebug(enabled) {
    if (!isBrowser()) return;
    try {
      window.localStorage?.setItem(DEBUG_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage restrictions
    }
  }

  setThresholds(overrides = {}) {
    this.thresholds = { ...this.thresholds, ...overrides };
  }

  getEndpoint() {
    return process.env.NEXT_PUBLIC_PERF_ENDPOINT || '';
  }

  _classify(value, warnMs, alertMs) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return 'ok';
    if (value >= alertMs) return 'critical';
    if (value >= warnMs) return 'warn';
    return 'ok';
  }

  _pushBounded(arr, item, max) {
    arr.push(item);
    if (arr.length > max) {
      arr.splice(0, arr.length - max);
    }
  }

  _emitAlert(kind, level, payload) {
    if (level === 'ok') return;

    const alertEntry = {
      id: ++this._idSeq,
      timestamp: new Date().toISOString(),
      kind,
      level,
      ...payload,
    };

    this._pushBounded(this.alerts, alertEntry, MAX_ALERT_ENTRIES);

    if (this.isLoggingEnabled()) {
      const tag = level === 'critical' ? '[PERF ALERT]' : '[PERF WARN]';
      const logger = level === 'critical' ? console.error : console.warn;
      if (kind === 'page') {
        logger(
          `${tag} Slow page ${payload.route} (${payload.totalMs}ms | nav: ${payload.routeNavMs ?? '-'}ms, paint: ${payload.firstPaintMs ?? '-'}ms, crudReady: ${payload.crudReadyMs ?? '-'}ms, apis: ${payload.apiCount}, slowestApi: ${payload.slowestApiMs ?? '-'}ms)`,
          payload
        );
      } else if (kind === 'api') {
        logger(
          `${tag} Slow API ${payload.method} ${payload.path} (${payload.durationMs}ms, status ${payload.status}) on ${payload.route}`,
          payload
        );
      } else if (kind === 'longtask') {
        logger(
          `${tag} Main-thread stall (${payload.durationMs}ms) on ${payload.route}`,
          payload
        );
      }
    }

    if (isBrowser() && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('nexora:perf-alert', { detail: alertEntry }));
      } catch {
        // Ignore event dispatch failures
      }
    }

    if (level === 'critical') {
      this._sendBeacon({ type: 'alert', ...alertEntry });
    }
  }

  _sendBeacon(payload) {
    const endpoint = this.getEndpoint();
    if (!endpoint || !isBrowser()) return;

    try {
      const body = JSON.stringify({
        ...payload,
        app: 'nexora-frontend',
        env: process.env.NODE_ENV || 'development',
        url: window.location?.href || '',
        timestamp: payload.timestamp || new Date().toISOString(),
      });

      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([body], { type: 'application/json' });
        navigator.sendBeacon(endpoint, blob);
      } else if (typeof window.fetch === 'function') {
        window.fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Telemetry must never break the application
    }
  }

  /**
   * Call when a user clicks an internal link or triggers history.pushState/replaceState.
   */
  markNavigationStart(targetUrl, trigger = 'history') {
    const targetPath = normalizeUrlPath(targetUrl);
    if (!targetPath) return;

    const currentPath = isBrowser()
      ? `${window.location.pathname}${window.location.search}`
      : '';
    if (targetPath === currentPath) return;

    // If a link click already started timing for this exact destination within 150ms,
    // keep the earlier click timestamp so Next.js compile/RSC delay is included.
    const t = now();
    if (
      this.activeNav &&
      this.activeNav.targetPath === targetPath &&
      t - this.activeNav.startTime < 150
    ) {
      return;
    }

    this.activeNav = {
      targetPath,
      fromPath: currentPath,
      trigger,
      startTime: t,
    };
  }

  /**
   * Call when Next.js commits a new pathname (or on initial mount).
   */
  recordRouteCommit(pathname, search = '', { isInitial = false } = {}) {
    const commitTime = now();
    const fullRoute = search ? `${pathname}?${search}` : pathname;
    const baseRoute = pathname || '/';

    let routeNavMs = null;
    let ttfbMs = null;
    let domContentLoadedMs = null;

    if (isInitial && isBrowser() && typeof performance !== 'undefined') {
      const navEntry = performance.getEntriesByType?.('navigation')?.[0];
      if (navEntry) {
        ttfbMs = round1(navEntry.responseStart - navEntry.requestStart);
        domContentLoadedMs = round1(navEntry.domContentLoadedEventEnd);
        routeNavMs = round1(commitTime);
      } else {
        routeNavMs = round1(commitTime);
      }
    } else if (this.activeNav) {
      const navBase = this.activeNav.targetPath.split('?')[0];
      if (navBase === baseRoute || this.activeNav.targetPath === fullRoute) {
        routeNavMs = round1(commitTime - this.activeNav.startTime);
      }
    }

    this.activeNav = null;

    const pageRecord = {
      id: ++this._idSeq,
      route: baseRoute,
      fullRoute,
      type: isInitial ? 'initial' : 'soft-nav',
      timestamp: new Date().toISOString(),
      commitTime,
      routeNavMs,
      ttfbMs,
      domContentLoadedMs,
      firstPaintMs: null,
      crudPhases: null,
      apiCalls: [],
      longTasks: { count: 0, totalMs: 0, maxMs: 0 },
      alertLevel: 'ok',
      _alerted: false,
    };

    this.activePage = pageRecord;
    this._pushBounded(this.pages, pageRecord, MAX_PAGE_ENTRIES);

    // Measure time from route commit to browser paint
    if (isBrowser() && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          pageRecord.firstPaintMs = round1(now() - commitTime);
          this._evaluatePage(pageRecord, 'paint');
        });
      });
    } else {
      pageRecord.firstPaintMs = 0;
      this._evaluatePage(pageRecord, 'paint');
    }

    return pageRecord;
  }

  /**
   * Record CRUD lifecycle breakdown from useCrudList.
   */
  recordCrudReady(route, phases = {}) {
    const target =
      this.activePage && (!route || this.activePage.route === route)
        ? this.activePage
        : null;

    const normalized = {
      permissionsMs: round1(phases.permissionsMs),
      companyUtilsMs: round1(phases.companyUtilsMs),
      listApiMs: round1(phases.listApiMs),
      totalReadyMs: round1(phases.totalReadyMs),
      companyCached: Boolean(phases.companyCached),
    };

    if (target) {
      target.crudPhases = normalized;
      this._evaluatePage(target, 'crud-ready');
    }
  }

  /**
   * Record a fetch/API call duration and check slow-API thresholds.
   */
  recordApiCall({ url, method = 'GET', status = 0, durationMs, ok = true }) {
    const rounded = round1(durationMs);
    const path = normalizeUrlPath(url);
    const route = this.activePage?.route || (isBrowser() ? window.location.pathname : '');

    // Ignore telemetry beacon itself
    const endpoint = this.getEndpoint();
    if (endpoint && String(url).includes(endpoint)) return;

    const entry = {
      id: ++this._idSeq,
      timestamp: new Date().toISOString(),
      route,
      method: String(method).toUpperCase(),
      path,
      status,
      ok: Boolean(ok),
      durationMs: rounded,
      level: this._classify(rounded, this.thresholds.apiWarnMs, this.thresholds.apiAlertMs),
    };

    this._pushBounded(this.apis, entry, MAX_API_ENTRIES);

    if (this.activePage) {
      this.activePage.apiCalls.push({
        method: entry.method,
        path: entry.path,
        status: entry.status,
        durationMs: entry.durationMs,
      });
    }

    if (entry.level !== 'ok') {
      this._emitAlert('api', entry.level, entry);
    }
  }

  /**
   * Record a main-thread long task (>50ms).
   */
  recordLongTask(durationMs) {
    const rounded = round1(durationMs);
    if (rounded === null) return;

    const route = this.activePage?.route || (isBrowser() ? window.location.pathname : '');

    if (this.activePage) {
      const lt = this.activePage.longTasks;
      lt.count += 1;
      lt.totalMs = round1(lt.totalMs + rounded) || rounded;
      lt.maxMs = Math.max(lt.maxMs, rounded);
    }

    const level = this._classify(
      rounded,
      this.thresholds.longTaskWarnMs,
      this.thresholds.longTaskAlertMs
    );
    if (level !== 'ok') {
      this._emitAlert('longtask', level, { route, durationMs: rounded });
    }
  }

  /**
   * Record a Core Web Vital metric from Next.js `useReportWebVitals`.
   */
  recordWebVital(metric) {
    if (!metric?.name) return;
    const route = this.activePage?.route || (isBrowser() ? window.location.pathname : '');
    const record = {
      name: metric.name,
      value: round1(metric.value),
      rating: metric.rating || null,
      route,
      timestamp: new Date().toISOString(),
    };
    this.vitals[metric.name] = record;

    if (record.rating === 'poor') {
      this._sendBeacon({ type: 'web-vital', ...record });
    }
  }

  _evaluatePage(pageRecord, stage) {
    const slowestApiMs = pageRecord.apiCalls.reduce(
      (max, c) => (c.durationMs > max ? c.durationMs : max),
      0
    );

    const totalMs = round1(
      (pageRecord.routeNavMs || 0) +
        Math.max(pageRecord.firstPaintMs || 0, pageRecord.crudPhases?.totalReadyMs || 0)
    );

    const level = this._classify(
      totalMs,
      this.thresholds.pageWarnMs,
      this.thresholds.pageAlertMs
    );
    pageRecord.alertLevel = level;
    pageRecord.totalMs = totalMs;

    const summaryPayload = {
      route: pageRecord.route,
      fullRoute: pageRecord.fullRoute,
      type: pageRecord.type,
      stage,
      totalMs,
      routeNavMs: pageRecord.routeNavMs,
      firstPaintMs: pageRecord.firstPaintMs,
      crudReadyMs: pageRecord.crudPhases?.totalReadyMs ?? null,
      companyUtilsMs: pageRecord.crudPhases?.companyUtilsMs ?? null,
      listApiMs: pageRecord.crudPhases?.listApiMs ?? null,
      apiCount: pageRecord.apiCalls.length,
      slowestApiMs: slowestApiMs > 0 ? slowestApiMs : null,
      longTaskTotalMs: pageRecord.longTasks.totalMs,
      level,
    };

    if (level !== 'ok' && (!pageRecord._alerted || stage === 'crud-ready')) {
      pageRecord._alerted = true;
      this._emitAlert('page', level, summaryPayload);
    } else if (this.isLoggingEnabled() && stage === 'paint') {
      console.info(
        `[PERF] ${pageRecord.route} (${pageRecord.type}) -> nav: ${pageRecord.routeNavMs ?? '-'}ms | paint: ${pageRecord.firstPaintMs ?? '-'}ms`
      );
    } else if (this.isLoggingEnabled() && stage === 'crud-ready') {
      console.info(
        `[PERF] ${pageRecord.route} data ready -> total: ${totalMs}ms | perms: ${pageRecord.crudPhases?.permissionsMs ?? '-'}ms | company: ${pageRecord.crudPhases?.companyUtilsMs ?? '-'}ms | listApi: ${pageRecord.crudPhases?.listApiMs ?? '-'}ms`
      );
    }
  }

  getSummaryRows() {
    return this.pages.map((p) => {
      const slowestApiMs = p.apiCalls.reduce(
        (max, c) => (c.durationMs > max ? c.durationMs : max),
        0
      );
      return {
        route: p.route,
        type: p.type,
        totalMs: p.totalMs ?? p.routeNavMs ?? 0,
        navMs: p.routeNavMs,
        paintMs: p.firstPaintMs,
        crudReadyMs: p.crudPhases?.totalReadyMs ?? null,
        companyMs: p.crudPhases?.companyUtilsMs ?? null,
        listApiMs: p.crudPhases?.listApiMs ?? null,
        apiCount: p.apiCalls.length,
        slowestApiMs: slowestApiMs > 0 ? slowestApiMs : null,
        longTaskMs: p.longTasks.totalMs,
        level: p.alertLevel,
      };
    });
  }

  clear() {
    this.pages = [];
    this.apis = [];
    this.alerts = [];
    this.vitals = {};
    this.activeNav = null;
    this.activePage = null;
  }

  attachToWindow() {
    if (!isBrowser()) return;
    window.__nexoraPerf = {
      summary: () => {
        const rows = this.getSummaryRows();
        console.table(rows);
        return rows;
      },
      slowest: (limit = 10) => {
        const rows = [...this.getSummaryRows()]
          .sort((a, b) => (b.totalMs || 0) - (a.totalMs || 0))
          .slice(0, limit);
        console.table(rows);
        return rows;
      },
      apis: (minMs = 0) => {
        const rows = this.apis
          .filter((a) => (a.durationMs || 0) >= minMs)
          .sort((a, b) => (b.durationMs || 0) - (a.durationMs || 0));
        console.table(rows);
        return rows;
      },
      alerts: () => {
        console.table(this.alerts);
        return this.alerts;
      },
      vitals: () => {
        console.table(Object.values(this.vitals));
        return { ...this.vitals };
      },
      thresholds: () => ({ ...this.thresholds }),
      setThresholds: (overrides) => this.setThresholds(overrides),
      setDebug: (enabled) => this.setDebug(Boolean(enabled)),
      exportJson: () =>
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            thresholds: this.thresholds,
            vitals: this.vitals,
            pages: this.pages,
            apis: this.apis,
            alerts: this.alerts,
          },
          null,
          2
        ),
      clear: () => this.clear(),
    };
  }
}

export const perfMonitor = new PerfMonitor();
export default perfMonitor;
