import type { EventListener } from './types.js';

/**
 * Simple pub/sub event bus for decoupled communication between modules.
 */
export class EventBus {
  private listeners: Map<string, Set<EventListener>> = new Map();

  /** Subscribe to an event */
  on(event: string, listener: EventListener): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);

    // Return unsubscribe function
    return () => this.off(event, listener);
  }

  /** Unsubscribe from an event */
  off(event: string, listener: EventListener): void {
    this.listeners.get(event)?.delete(listener);
  }

  /** Emit an event to all subscribers */
  emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach((listener) => {
      listener(...args);
    });
  }

  /** Remove all listeners for an event, or all listeners */
  clear(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}

/**
 * Parse a URL path pattern and extract parameter names.
 * Converts /users/:id/posts/:postId into a regex and param name list.
 */
export function parsePath(pattern: string): {
  regex: RegExp;
  paramNames: string[];
} {
  const paramNames: string[] = [];

  if (pattern === '*') {
    return { regex: /^.*$/, paramNames: [] };
  }

  const regexStr = pattern
    .replace(/\//g, '\\/')
    .replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, (_match, name) => {
      paramNames.push(name);
      return '([^\\/]+)';
    });

  return {
    regex: new RegExp(`^${regexStr}$`),
    paramNames,
  };
}

/**
 * Extract parameter values from a path using a parsed pattern.
 */
export function extractParams(
  path: string,
  regex: RegExp,
  paramNames: string[]
): Record<string, string> | null {
  const match = path.match(regex);
  if (!match) return null;

  const params: Record<string, string> = {};
  paramNames.forEach((name, i) => {
    params[name] = decodeURIComponent(match[i + 1]);
  });
  return params;
}

/**
 * Parse a query string into key-value pairs.
 */
export function parseQuery(queryString: string): Record<string, string> {
  const query: Record<string, string> = {};
  if (!queryString) return query;

  const cleaned = queryString.startsWith('?') ? queryString.slice(1) : queryString;
  if (!cleaned) return query;

  for (const pair of cleaned.split('&')) {
    const [key, value] = pair.split('=');
    if (key) {
      query[decodeURIComponent(key)] = value ? decodeURIComponent(value) : '';
    }
  }

  return query;
}

/**
 * Simple DOM helper to select an element.
 */
export function $(selector: string, context: Document | Element = document): Element | null {
  return context.querySelector(selector);
}

/**
 * Select all matching elements.
 */
export function $$(selector: string, context: Document | Element = document): Element[] {
  return Array.from(context.querySelectorAll(selector));
}

/**
 * Create an element with optional attributes and children.
 */
export function createElement(
  tag: string,
  attrs?: Record<string, string>,
  ...children: (string | Node)[]
): HTMLElement {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      el.setAttribute(key, value);
    }
  }
  for (const child of children) {
    if (typeof child === 'string') {
      el.appendChild(document.createTextNode(child));
    } else {
      el.appendChild(child);
    }
  }
  return el;
}

/** Shared event bus instance */
export const eventBus = new EventBus();
