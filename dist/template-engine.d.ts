import nunjucks from 'nunjucks';
/**
 * Template engine wrapping Nunjucks with in-memory template storage.
 * Supports template inheritance (extends/block), includes, filters, and globals.
 */
export declare class TemplateEngine {
    private loader;
    private env;
    constructor();
    /** Register a named template */
    register(name: string, content: string): void;
    /** Check if a template is registered */
    has(name: string): boolean;
    /** Remove a registered template */
    remove(name: string): void;
    /** Render a named template with context data */
    render(name: string, context?: Record<string, unknown>): string;
    /** Render a template string directly (not registered) */
    renderString(template: string, context?: Record<string, unknown>): string;
    /** Add a custom filter */
    addFilter(name: string, fn: (...args: unknown[]) => unknown): void;
    /** Add a global variable accessible in all templates */
    addGlobal(name: string, value: unknown): void;
    /** Register a template by fetching its content from a URL */
    registerFromUrl(name: string, url: string): Promise<void>;
    /** Get the underlying Nunjucks environment for advanced usage */
    getEnvironment(): nunjucks.Environment;
}
