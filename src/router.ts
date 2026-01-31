import type { RouteDefinition, RouteMatch, RouterMode } from './types.js';
import { parsePath, extractParams, parseQuery, eventBus } from './utils.js';

interface CompiledRoute {
  definition: RouteDefinition;
  regex: RegExp;
  paramNames: string[];
}

/**
 * Client-side router supporting hash and history modes.
 * Matches URL paths to registered route definitions, extracting
 * path parameters and query strings.
 */
export class Router {
  private routes: CompiledRoute[] = [];
  private mode: RouterMode;
  private started = false;
  private boundListener: (() => void) | null = null;

  constructor(mode: RouterMode = 'hash') {
    this.mode = mode;
  }

  /** Register a route */
  add(definition: RouteDefinition): void {
    const { regex, paramNames } = parsePath(definition.pattern);
    this.routes.push({ definition, regex, paramNames });
  }

  /** Match a path against registered routes */
  match(fullPath: string): RouteMatch | null {
    // Split path and query
    const [path, queryStr] = fullPath.split('?');
    const query = parseQuery(queryStr || '');

    for (const route of this.routes) {
      const params = extractParams(path, route.regex, route.paramNames);
      if (params !== null) {
        return { route: route.definition, params, query };
      }
    }
    return null;
  }

  /** Get current path from URL */
  getCurrentPath(): string {
    if (this.mode === 'hash') {
      const hash = window.location.hash.slice(1); // remove #
      return hash || '/';
    }
    return window.location.pathname + window.location.search;
  }

  /** Navigate to a path */
  navigate(path: string): void {
    if (this.mode === 'hash') {
      window.location.hash = `#${path}`;
    } else {
      window.history.pushState(null, '', path);
      this.handleRouteChange();
    }
  }

  /** Start listening for route changes */
  start(): void {
    if (this.started) return;
    this.started = true;

    if (this.mode === 'hash') {
      this.boundListener = () => this.handleRouteChange();
      window.addEventListener('hashchange', this.boundListener);
    } else {
      this.boundListener = () => this.handleRouteChange();
      window.addEventListener('popstate', this.boundListener);
    }

    // Handle initial route
    this.handleRouteChange();
  }

  /** Stop listening for route changes */
  stop(): void {
    if (!this.started || !this.boundListener) return;
    this.started = false;

    if (this.mode === 'hash') {
      window.removeEventListener('hashchange', this.boundListener);
    } else {
      window.removeEventListener('popstate', this.boundListener);
    }
    this.boundListener = null;
  }

  /** Handle a route change */
  private handleRouteChange(): void {
    const path = this.getCurrentPath();
    const match = this.match(path);
    eventBus.emit('route:change', match, path);
  }

  /** Get all registered route definitions */
  getRoutes(): RouteDefinition[] {
    return this.routes.map((r) => r.definition);
  }
}
