import type { SimplicityConfig, SimplicityApp, RouteHandler, TransitionType, ResourceConfig } from './types.js';
import { TemplateEngine } from './template-engine.js';
import { HttpClient } from './http-client.js';
/**
 * Simplicity - the main framework class.
 *
 * Provides a Flask/Django-inspired API for client-side web applications.
 * Orchestrates routing, template rendering, view management, and HTTP requests.
 *
 * @example
 * ```js
 * const app = new Simplicity('#app');
 * app.template('home', '<h1>{{ title }}</h1>');
 * app.route('/', 'home', () => ({ title: 'Hello World' }));
 * app.start();
 * ```
 */
export declare class Simplicity implements SimplicityApp {
    private templateEngine;
    private router;
    private view;
    private http;
    private elSelector;
    private defaultTransition;
    private templateDir;
    private preloadTemplatesOnStart;
    private started;
    constructor(el?: string | SimplicityConfig);
    /**
     * Register or retrieve a named template.
     * When called with two args, registers the template and returns the app for chaining.
     * When called with one arg, returns the template content.
     */
    template(name: string, content?: string): string | Simplicity;
    /**
     * Register a layout template (alias for template with a conventional name).
     * Layouts typically contain {% block content %}{% endblock %}.
     */
    layout(name: string, content: string): Simplicity;
    /**
     * Register a route with a pattern, template, and optional handler.
     *
     * @param pattern - URL pattern (e.g., '/', '/users/:id')
     * @param templateName - Name of a registered template to render
     * @param handler - Optional async function returning template context data
     * @param transition - Optional transition type for this route
     */
    route(pattern: string, templateName: string, handler?: RouteHandler, transition?: TransitionType): Simplicity;
    /**
     * Register a CRUD resource that generates routes and templates automatically.
     *
     * @param basePath - API base path (e.g., '/api/users')
     * @param config - Resource configuration with name and field definitions
     */
    resource(basePath: string, config: ResourceConfig): Simplicity;
    /**
     * Navigate to a different route programmatically.
     */
    navigate(path: string): void;
    /**
     * Render a named section without full page re-render.
     * The section must be an element with data-section="name" in the current page.
     */
    renderSection(name: string, html: string): void;
    /**
     * Set up event delegation on the root element.
     * Events are delegated so they survive innerHTML replacements.
     */
    delegate(eventType: string, selector: string, handler: (e: Event) => void): Simplicity;
    /**
     * Add a custom template filter.
     */
    filter(name: string, fn: (...args: unknown[]) => unknown): Simplicity;
    /**
     * Add a global template variable.
     */
    global(name: string, value: unknown): Simplicity;
    /**
     * Get the HTTP client for making requests.
     */
    getHttp(): HttpClient;
    /**
     * Get the template engine for advanced usage.
     */
    getTemplateEngine(): TemplateEngine;
    /**
     * Load a template from a file. Fetches from `{templateDir}/{name}.html`
     * or from a custom path if provided.
     */
    loadTemplate(name: string, path?: string): Promise<void>;
    /**
     * Load multiple templates in parallel from the template directory.
     */
    loadTemplates(...names: string[]): Promise<void>;
    /** Resolve the URL for a template file */
    private resolveTemplatePath;
    /**
     * Start the application.
     * Initializes the view, sets up the router, and renders the initial route.
     * If `preloadTemplates` is enabled, fetches all unregistered route templates first.
     */
    start(): Promise<void>;
    /**
     * Stop the application and clean up listeners.
     */
    stop(): void;
    /** Handle route changes from the router */
    private handleRouteChange;
}
