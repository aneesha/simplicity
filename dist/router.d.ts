import type { RouteDefinition, RouteMatch, RouterMode } from './types.js';
/**
 * Client-side router supporting hash and history modes.
 * Matches URL paths to registered route definitions, extracting
 * path parameters and query strings.
 */
export declare class Router {
    private routes;
    private mode;
    private started;
    private boundListener;
    constructor(mode?: RouterMode);
    /** Register a route */
    add(definition: RouteDefinition): void;
    /** Match a path against registered routes */
    match(fullPath: string): RouteMatch | null;
    /** Get current path from URL */
    getCurrentPath(): string;
    /** Navigate to a path */
    navigate(path: string): void;
    /** Start listening for route changes */
    start(): void;
    /** Stop listening for route changes */
    stop(): void;
    /** Handle a route change */
    private handleRouteChange;
    /** Get all registered route definitions */
    getRoutes(): RouteDefinition[];
}
