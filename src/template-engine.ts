import nunjucks from 'nunjucks';

/**
 * In-memory loader for Nunjucks that stores templates as strings.
 * This allows template registration and inheritance without filesystem access,
 * making it suitable for browser-based usage.
 */
class InMemoryLoader implements nunjucks.ILoader {
  private templates: Map<string, string> = new Map();

  async: false = false;

  getSource(name: string): nunjucks.LoaderSource {
    const src = this.templates.get(name);
    if (src === undefined) {
      throw new Error(`Template "${name}" not found`);
    }
    return {
      src,
      path: name,
      noCache: false,
    };
  }

  addTemplate(name: string, content: string): void {
    this.templates.set(name, content);
  }

  hasTemplate(name: string): boolean {
    return this.templates.has(name);
  }

  removeTemplate(name: string): void {
    this.templates.delete(name);
  }
}

/**
 * Template engine wrapping Nunjucks with in-memory template storage.
 * Supports template inheritance (extends/block), includes, filters, and globals.
 */
export class TemplateEngine {
  private loader: InMemoryLoader;
  private env: nunjucks.Environment;

  constructor() {
    this.loader = new InMemoryLoader();
    this.env = new nunjucks.Environment(this.loader as nunjucks.ILoader, {
      autoescape: true,
      throwOnUndefined: false,
    });
  }

  /** Register a named template */
  register(name: string, content: string): void {
    this.loader.addTemplate(name, content);
  }

  /** Check if a template is registered */
  has(name: string): boolean {
    return this.loader.hasTemplate(name);
  }

  /** Remove a registered template */
  remove(name: string): void {
    this.loader.removeTemplate(name);
  }

  /** Render a named template with context data */
  render(name: string, context: Record<string, unknown> = {}): string {
    return this.env.render(name, context);
  }

  /** Render a template string directly (not registered) */
  renderString(template: string, context: Record<string, unknown> = {}): string {
    return this.env.renderString(template, context);
  }

  /** Add a custom filter */
  addFilter(name: string, fn: (...args: unknown[]) => unknown): void {
    this.env.addFilter(name, fn);
  }

  /** Add a global variable accessible in all templates */
  addGlobal(name: string, value: unknown): void {
    this.env.addGlobal(name, value);
  }

  /** Register a template by fetching its content from a URL */
  async registerFromUrl(name: string, url: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load template "${name}" from ${url}: ${response.status} ${response.statusText}`);
    }
    const content = await response.text();
    this.register(name, content);
  }

  /** Get the underlying Nunjucks environment for advanced usage */
  getEnvironment(): nunjucks.Environment {
    return this.env;
  }
}
