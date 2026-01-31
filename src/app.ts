import type {
  SimplicityConfig,
  SimplicityApp,
  RouteHandler,
  RouteMatch,
  RouteContext,
  TransitionType,
  HttpClientConfig,
  ResourceConfig,
} from './types.js';
import { TemplateEngine } from './template-engine.js';
import { Router } from './router.js';
import { View } from './view.js';
import { HttpClient } from './http-client.js';
import { eventBus } from './utils.js';
import { registerResource } from './resource.js';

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
export class Simplicity implements SimplicityApp {
  private templateEngine: TemplateEngine;
  private router: Router;
  private view!: View;
  private http: HttpClient;
  private elSelector: string;
  private defaultTransition: TransitionType;
  private templateDir: string | undefined;
  private preloadTemplatesOnStart: boolean;
  private started = false;

  constructor(el: string | SimplicityConfig = '#app') {
    const config: SimplicityConfig = typeof el === 'string' ? { el } : el;

    this.elSelector = config.el || '#app';
    this.defaultTransition = config.transition || 'none';
    this.templateDir = config.templateDir;
    this.preloadTemplatesOnStart = config.preloadTemplates || false;

    this.templateEngine = new TemplateEngine();
    this.router = new Router(config.mode || 'hash');
    this.http = new HttpClient(config.http || {});

    // Set up route change listener
    eventBus.on('route:change', (match: unknown, path: unknown) => {
      this.handleRouteChange(match as RouteMatch | null, path as string);
    });
  }

  /**
   * Register or retrieve a named template.
   * When called with two args, registers the template and returns the app for chaining.
   * When called with one arg, returns the template content.
   */
  template(name: string, content?: string): string | Simplicity {
    if (content !== undefined) {
      this.templateEngine.register(name, content);
      return this;
    }
    return this.templateEngine.render(name);
  }

  /**
   * Register a layout template (alias for template with a conventional name).
   * Layouts typically contain {% block content %}{% endblock %}.
   */
  layout(name: string, content: string): Simplicity {
    this.templateEngine.register(name, content);
    return this;
  }

  /**
   * Register a route with a pattern, template, and optional handler.
   *
   * @param pattern - URL pattern (e.g., '/', '/users/:id')
   * @param templateName - Name of a registered template to render
   * @param handler - Optional async function returning template context data
   * @param transition - Optional transition type for this route
   */
  route(
    pattern: string,
    templateName: string,
    handler?: RouteHandler,
    transition?: TransitionType
  ): Simplicity {
    this.router.add({
      pattern,
      template: templateName,
      handler,
      transition,
    });
    return this;
  }

  /**
   * Register a CRUD resource that generates routes and templates automatically.
   *
   * @param basePath - API base path (e.g., '/api/users')
   * @param config - Resource configuration with name and field definitions
   */
  resource(basePath: string, config: ResourceConfig): Simplicity {
    registerResource(this, this.templateEngine, this.router, this.http, basePath, config);
    return this;
  }

  /**
   * Navigate to a different route programmatically.
   */
  navigate(path: string): void {
    this.router.navigate(path);
  }

  /**
   * Render a named section without full page re-render.
   * The section must be an element with data-section="name" in the current page.
   */
  renderSection(name: string, html: string): void {
    if (this.view) {
      this.view.renderSection(name, html, this.defaultTransition);
    }
  }

  /**
   * Set up event delegation on the root element.
   * Events are delegated so they survive innerHTML replacements.
   */
  delegate(eventType: string, selector: string, handler: (e: Event) => void): Simplicity {
    if (this.view) {
      this.view.delegate(eventType, selector, handler);
    }
    return this;
  }

  /**
   * Add a custom template filter.
   */
  filter(name: string, fn: (...args: unknown[]) => unknown): Simplicity {
    this.templateEngine.addFilter(name, fn);
    return this;
  }

  /**
   * Add a global template variable.
   */
  global(name: string, value: unknown): Simplicity {
    this.templateEngine.addGlobal(name, value);
    return this;
  }

  /**
   * Get the HTTP client for making requests.
   */
  getHttp(): HttpClient {
    return this.http;
  }

  /**
   * Get the template engine for advanced usage.
   */
  getTemplateEngine(): TemplateEngine {
    return this.templateEngine;
  }

  /**
   * Load a template from a file. Fetches from `{templateDir}/{name}.html`
   * or from a custom path if provided.
   */
  async loadTemplate(name: string, path?: string): Promise<void> {
    const url = path || this.resolveTemplatePath(name);
    await this.templateEngine.registerFromUrl(name, url);
  }

  /**
   * Load multiple templates in parallel from the template directory.
   */
  async loadTemplates(...names: string[]): Promise<void> {
    await Promise.all(names.map((name) => this.loadTemplate(name)));
  }

  /** Resolve the URL for a template file */
  private resolveTemplatePath(name: string): string {
    const dir = this.templateDir || './templates';
    return `${dir}/${name}.html`;
  }

  /**
   * Start the application.
   * Initializes the view, sets up the router, and renders the initial route.
   * If `preloadTemplates` is enabled, fetches all unregistered route templates first.
   */
  async start(): Promise<void> {
    if (this.started) return;

    const rootEl = document.querySelector(this.elSelector) as HTMLElement;
    if (!rootEl) {
      throw new Error(`Root element "${this.elSelector}" not found`);
    }

    // Preload unregistered route templates if enabled
    if (this.preloadTemplatesOnStart && this.templateDir) {
      const routes = this.router.getRoutes();
      const unregistered = routes
        .map((r) => r.template)
        .filter((name) => !this.templateEngine.has(name));
      if (unregistered.length > 0) {
        await this.loadTemplates(...unregistered);
      }
    }

    this.view = new View(rootEl);
    this.started = true;
    this.router.start();
  }

  /**
   * Stop the application and clean up listeners.
   */
  stop(): void {
    if (!this.started) return;
    this.router.stop();
    this.started = false;
  }

  /** Handle route changes from the router */
  private async handleRouteChange(match: RouteMatch | null, path: string): Promise<void> {
    if (!this.started || !this.view) return;

    if (!match) {
      await this.view.renderPage(`<h1>404</h1><p>Page not found: ${path}</p>`);
      return;
    }

    const ctx: RouteContext = {
      params: match.params,
      query: match.query,
      path,
      fetchJson: <T>(url: string, options?: RequestInit) => this.http.json<T>(url, options),
      fetchHtml: (url: string, options?: RequestInit) => this.http.html(url, options),
      navigate: (p: string) => this.navigate(p),
      renderSection: (name: string, html: string) => this.renderSection(name, html),
      app: this,
    };

    let templateContext: Record<string, unknown> = {};

    if (match.route.handler) {
      const result = await match.route.handler(ctx);
      if (result) {
        templateContext = result;
      }
    }

    // Add context helpers to template
    templateContext._ctx = ctx;
    templateContext._params = match.params;
    templateContext._query = match.query;
    templateContext._path = path;

    // Auto-load template from file if not registered and templateDir is set
    if (!this.templateEngine.has(match.route.template) && this.templateDir) {
      try {
        await this.loadTemplate(match.route.template);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        await this.view.renderPage(
          `<h1>Template Error</h1><p>Could not load template "${match.route.template}": ${msg}</p>`
        );
        return;
      }
    }

    const html = this.templateEngine.render(match.route.template, templateContext);
    const transition = match.route.transition || this.defaultTransition;
    await this.view.renderPage(html, transition);
  }
}
