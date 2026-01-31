import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Simplicity } from '../src/app.js';
import { eventBus } from '../src/utils.js';

describe('Simplicity App', () => {
  let app: Simplicity;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '';
    eventBus.clear();
  });

  afterEach(() => {
    if (app) app.stop();
  });

  describe('constructor', () => {
    it('should accept a string selector', () => {
      app = new Simplicity('#app');
      expect(app).toBeInstanceOf(Simplicity);
    });

    it('should accept a config object', () => {
      app = new Simplicity({ el: '#app', mode: 'hash' });
      expect(app).toBeInstanceOf(Simplicity);
    });

    it('should default to #app selector', () => {
      app = new Simplicity();
      expect(app).toBeInstanceOf(Simplicity);
    });
  });

  describe('template registration', () => {
    it('should register a template and return app for chaining', () => {
      app = new Simplicity('#app');
      const result = app.template('test', '<h1>Test</h1>');
      expect(result).toBe(app);
    });

    it('should return rendered content when called with one arg', () => {
      app = new Simplicity('#app');
      app.template('test', '<h1>Hello</h1>');
      const html = app.template('test') as string;
      expect(html).toBe('<h1>Hello</h1>');
    });
  });

  describe('layout registration', () => {
    it('should register a layout template', () => {
      app = new Simplicity('#app');
      const result = app.layout('default', '<main>{% block content %}{% endblock %}</main>');
      expect(result).toBe(app);
    });
  });

  describe('route registration', () => {
    it('should register a route and return app for chaining', () => {
      app = new Simplicity('#app');
      app.template('home', '<h1>Home</h1>');
      const result = app.route('/', 'home');
      expect(result).toBe(app);
    });
  });

  describe('chaining API', () => {
    it('should support fluent chaining', () => {
      app = new Simplicity('#app');
      const result = app
        .layout('default', '<main>{% block content %}{% endblock %}</main>')
        .template('home', '{% extends "default" %}{% block content %}<h1>Home</h1>{% endblock %}')
        .template('about', '{% extends "default" %}{% block content %}<h1>About</h1>{% endblock %}')
        .route('/', 'home')
        .route('/about', 'about')
        .filter('shout', (s: unknown) => String(s).toUpperCase() + '!')
        .global('siteName', 'TestSite');

      expect(result).toBe(app);
    });
  });

  describe('start', () => {
    it('should throw if root element not found', async () => {
      app = new Simplicity('#nonexistent');
      await expect(app.start()).rejects.toThrow('Root element "#nonexistent" not found');
    });

    it('should render initial route on start', async () => {
      app = new Simplicity('#app');
      app.template('home', '<h1>Home</h1>');
      app.route('/', 'home');
      window.location.hash = '';
      app.start();

      // Wait for async route handling
      await new Promise((r) => setTimeout(r, 50));
      const rootEl = document.getElementById('app')!;
      expect(rootEl.innerHTML).toBe('<h1>Home</h1>');
    });

    it('should not start twice', () => {
      app = new Simplicity('#app');
      app.template('home', '<h1>Home</h1>');
      app.route('/', 'home');
      app.start();
      // Second start should not throw
      expect(() => app.start()).not.toThrow();
    });
  });

  describe('route handling', () => {
    it('should render template with handler data', async () => {
      app = new Simplicity('#app');
      app.template('greet', '<h1>Hello {{ name }}</h1>');
      app.route('/', 'greet', () => ({ name: 'World' }));
      app.start();

      await new Promise((r) => setTimeout(r, 50));
      expect(document.getElementById('app')!.innerHTML).toBe('<h1>Hello World</h1>');
    });

    it('should pass params to handler', async () => {
      app = new Simplicity('#app');
      app.template('user', '<p>User {{ _params.id }}</p>');
      app.route('/users/:id', 'user');
      window.location.hash = '#/users/42';
      app.start();

      await new Promise((r) => setTimeout(r, 50));
      expect(document.getElementById('app')!.innerHTML).toBe('<p>User 42</p>');
    });

    it('should render 404 for unmatched routes', async () => {
      app = new Simplicity('#app');
      app.template('home', '<h1>Home</h1>');
      app.route('/', 'home');
      window.location.hash = '#/nonexistent';
      app.start();

      await new Promise((r) => setTimeout(r, 50));
      expect(document.getElementById('app')!.innerHTML).toContain('404');
    });

    it('should support async handlers', async () => {
      app = new Simplicity('#app');
      app.template('async', '<p>{{ message }}</p>');
      app.route('/', 'async', async () => {
        await new Promise((r) => setTimeout(r, 10));
        return { message: 'Loaded' };
      });
      app.start();

      await new Promise((r) => setTimeout(r, 100));
      expect(document.getElementById('app')!.innerHTML).toBe('<p>Loaded</p>');
    });
  });

  describe('navigate', () => {
    it('should navigate to a new route', async () => {
      app = new Simplicity('#app');
      app.template('home', '<h1>Home</h1>');
      app.template('about', '<h1>About</h1>');
      app.route('/', 'home');
      app.route('/about', 'about');
      app.start();

      await new Promise((r) => setTimeout(r, 50));
      app.navigate('/about');
      await new Promise((r) => setTimeout(r, 50));
      expect(document.getElementById('app')!.innerHTML).toBe('<h1>About</h1>');
    });
  });

  describe('filter', () => {
    it('should add custom filter usable in templates', async () => {
      app = new Simplicity('#app');
      app.filter('exclaim', (s: unknown) => String(s) + '!');
      app.template('test', '<p>{{ msg | exclaim }}</p>');
      app.route('/', 'test', () => ({ msg: 'Hello' }));
      app.start();

      await new Promise((r) => setTimeout(r, 50));
      expect(document.getElementById('app')!.innerHTML).toBe('<p>Hello!</p>');
    });
  });

  describe('global', () => {
    it('should add global variable to templates', async () => {
      app = new Simplicity('#app');
      app.global('siteName', 'MySite');
      app.template('test', '<p>{{ siteName }}</p>');
      app.route('/', 'test');
      app.start();

      await new Promise((r) => setTimeout(r, 50));
      expect(document.getElementById('app')!.innerHTML).toBe('<p>MySite</p>');
    });
  });

  describe('getHttp', () => {
    it('should return the HTTP client', () => {
      app = new Simplicity('#app');
      const http = app.getHttp();
      expect(http).toBeDefined();
    });
  });

  describe('stop', () => {
    it('should stop the app', () => {
      app = new Simplicity('#app');
      app.template('home', '<h1>Home</h1>');
      app.route('/', 'home');
      app.start();
      app.stop();
      // Should not throw
      expect(() => app.stop()).not.toThrow();
    });
  });
});
