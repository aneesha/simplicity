import type { EventListener } from './types.js';
/**
 * Simple pub/sub event bus for decoupled communication between modules.
 */
export declare class EventBus {
    private listeners;
    /** Subscribe to an event */
    on(event: string, listener: EventListener): () => void;
    /** Unsubscribe from an event */
    off(event: string, listener: EventListener): void;
    /** Emit an event to all subscribers */
    emit(event: string, ...args: unknown[]): void;
    /** Remove all listeners for an event, or all listeners */
    clear(event?: string): void;
}
/**
 * Parse a URL path pattern and extract parameter names.
 * Converts /users/:id/posts/:postId into a regex and param name list.
 */
export declare function parsePath(pattern: string): {
    regex: RegExp;
    paramNames: string[];
};
/**
 * Extract parameter values from a path using a parsed pattern.
 */
export declare function extractParams(path: string, regex: RegExp, paramNames: string[]): Record<string, string> | null;
/**
 * Parse a query string into key-value pairs.
 */
export declare function parseQuery(queryString: string): Record<string, string>;
/**
 * Simple DOM helper to select an element.
 */
export declare function $(selector: string, context?: Document | Element): Element | null;
/**
 * Select all matching elements.
 */
export declare function $$(selector: string, context?: Document | Element): Element[];
/**
 * Create an element with optional attributes and children.
 */
export declare function createElement(tag: string, attrs?: Record<string, string>, ...children: (string | Node)[]): HTMLElement;
/** Shared event bus instance */
export declare const eventBus: EventBus;
