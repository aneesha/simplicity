import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TemplateEngine } from '../src/template-engine.js';
import { Simplicity } from '../src/app.js';
import { eventBus } from '../src/utils.js';

describe('Template Loading', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('TemplateEngine.registerFromUrl', () => {
    let engine: TemplateEngine;

    beforeEach(() => {
      engine = new TemplateEngine();
    });

    it('should fetch and register a template from a URL', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<h1>{{ title }}</h1>', { status: 200 })
      );

      await engine.registerFromUrl('home', './templates/home.html');

      expect(fetch).toHaveBeenCalledWith('./templates/home.html');
      expect(engine.has('home')).toBe(true);
      expect(engine.render('home', { title: 'Hello' })).toBe('<h1>Hello</h1>');
    });

    it('should throw on HTTP error', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('Not Found', { status: 404, statusText: 'Not Found' })
      );

      await expect(engine.registerFromUrl('missing', './templates/missing.html'))
        .rejects.toThrow('Failed to load template "missing" from ./templates/missing.html: 404 Not Found');
    });

    it('should throw on network error', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(engine.registerFromUrl('broken', './templates/broken.html'))
        .rejects.toThrow('Failed to fetch');
    });
  });

  describe('Simplicity.loadTemplate', () => {
    let app: Simplicity;

    beforeEach(() => {
      document.body.innerHTML = '<div id="app"></div>';
      window.location.hash = '';
      eventBus.clear();
    });

    afterEach(() => {
      if (app) app.stop();
    });

    it('should load a template using default path from templateDir', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<p>Content</p>', { status: 200 })
      );

      app = new Simplicity({ el: '#app', templateDir: './my-templates' });
      await app.loadTemplate('page');

      expect(fetch).toHaveBeenCalledWith('./my-templates/page.html');
      const engine = app.getTemplateEngine();
      expect(engine.has('page')).toBe(true);
    });

    it('should load a template from a custom path', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<p>Custom</p>', { status: 200 })
      );

      app = new Simplicity({ el: '#app' });
      await app.loadTemplate('custom', '/custom/path/template.html');

      expect(fetch).toHaveBeenCalledWith('/custom/path/template.html');
      const engine = app.getTemplateEngine();
      expect(engine.has('custom')).toBe(true);
    });

    it('should use ./templates as default templateDir', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<p>Default</p>', { status: 200 })
      );

      app = new Simplicity({ el: '#app' });
      await app.loadTemplate('default-page');

      expect(fetch).toHaveBeenCalledWith('./templates/default-page.html');
    });
  });

  describe('Simplicity.loadTemplates', () => {
    let app: Simplicity;

    beforeEach(() => {
      document.body.innerHTML = '<div id="app"></div>';
      window.location.hash = '';
      eventBus.clear();
    });

    afterEach(() => {
      if (app) app.stop();
    });

    it('should load multiple templates in parallel', async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const name = String(url).split('/').pop()?.replace('.html', '') || '';
        return new Response(`<p>${name}</p>`, { status: 200 });
      });

      app = new Simplicity({ el: '#app', templateDir: './templates' });
      await app.loadTemplates('home', 'about', 'contact');

      expect(fetch).toHaveBeenCalledTimes(3);
      const engine = app.getTemplateEngine();
      expect(engine.has('home')).toBe(true);
      expect(engine.has('about')).toBe(true);
      expect(engine.has('contact')).toBe(true);
    });
  });

  describe('Auto-loading in handleRouteChange', () => {
    let app: Simplicity;

    beforeEach(() => {
      document.body.innerHTML = '<div id="app"></div>';
      window.location.hash = '';
      eventBus.clear();
    });

    afterEach(() => {
      if (app) app.stop();
    });

    it('should auto-load a template when route references an unregistered template', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<h1>Auto-loaded</h1>', { status: 200 })
      );

      app = new Simplicity({ el: '#app', templateDir: './templates' });
      // Route references 'auto' template which is not registered inline
      app.route('/', 'auto');
      await app.start();

      await new Promise((r) => setTimeout(r, 100));
      expect(fetch).toHaveBeenCalledWith('./templates/auto.html');
      expect(document.getElementById('app')!.innerHTML).toBe('<h1>Auto-loaded</h1>');
    });

    it('should show error page when auto-load fails', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('Not Found', { status: 404, statusText: 'Not Found' })
      );

      app = new Simplicity({ el: '#app', templateDir: './templates' });
      app.route('/', 'missing');
      await app.start();

      await new Promise((r) => setTimeout(r, 100));
      const html = document.getElementById('app')!.innerHTML;
      expect(html).toContain('Template Error');
      expect(html).toContain('missing');
    });

    it('should not auto-load when templateDir is not set', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<p>loaded</p>', { status: 200 })
      );

      app = new Simplicity({ el: '#app' });
      // Register a template that does exist so it doesn't error for wrong reasons
      app.template('home', '<h1>Home</h1>');
      app.route('/', 'home');
      await app.start();

      await new Promise((r) => setTimeout(r, 50));
      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('preloadTemplates config', () => {
    let app: Simplicity;

    beforeEach(() => {
      document.body.innerHTML = '<div id="app"></div>';
      window.location.hash = '';
      eventBus.clear();
    });

    afterEach(() => {
      if (app) app.stop();
    });

    it('should preload unregistered route templates on start', async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        if (String(url).includes('home')) {
          return new Response('<h1>Home</h1>', { status: 200 });
        }
        if (String(url).includes('about')) {
          return new Response('<h1>About</h1>', { status: 200 });
        }
        return new Response('', { status: 200 });
      });

      app = new Simplicity({
        el: '#app',
        templateDir: './templates',
        preloadTemplates: true,
      });
      app.route('/', 'home');
      app.route('/about', 'about');
      // 'inline' is registered inline, should NOT be fetched
      app.template('inline', '<p>Inline</p>');
      app.route('/inline', 'inline');

      await app.start();

      // Should have fetched home and about, but not inline
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch).toHaveBeenCalledWith('./templates/home.html');
      expect(fetch).toHaveBeenCalledWith('./templates/about.html');
    });

    it('should not preload when preloadTemplates is false', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('<p>loaded</p>', { status: 200 })
      );

      app = new Simplicity({
        el: '#app',
        templateDir: './templates',
        preloadTemplates: false,
      });
      app.template('home', '<h1>Home</h1>');
      app.route('/', 'home');
      await app.start();

      // fetch should not have been called during start (template was inline)
      await new Promise((r) => setTimeout(r, 50));
      expect(fetch).not.toHaveBeenCalled();
    });
  });
});
