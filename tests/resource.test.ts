import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Simplicity } from '../src/app.js';
import { eventBus } from '../src/utils.js';

describe('Resource', () => {
  let app: Simplicity;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  const userFields = [
    { name: 'name', label: 'Name', type: 'text' as const, required: true },
    { name: 'email', label: 'Email', type: 'email' as const, required: true },
  ];

  const mockResponse = (data: unknown) => {
    return new Response(JSON.stringify(data), {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const freshMockResponse = (data: unknown = []) =>
    new Response(JSON.stringify(data), {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json' },
    });

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '';
    eventBus.clear();
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(freshMockResponse())
    );
  });

  afterEach(() => {
    if (app) app.stop();
    window.location.hash = '';
    fetchSpy.mockRestore();
  });

  describe('route generation', () => {
    it('should generate 5 routes for a resource', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });

      // Check templates were registered
      const engine = app.getTemplateEngine();
      expect(engine.has('users-list')).toBe(true);
      expect(engine.has('users-detail')).toBe(true);
      expect(engine.has('users-create')).toBe(true);
      expect(engine.has('users-edit')).toBe(true);
      expect(engine.has('users-delete')).toBe(true);
    });

    it('should return app for chaining', () => {
      app = new Simplicity('#app');
      const result = app.resource('/api/users', { name: 'users', fields: userFields });
      expect(result).toBe(app);
    });
  });

  describe('template generation', () => {
    it('should generate list template with table', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-list', {
        items: [
          { id: 1, name: 'Alice', email: 'alice@test.com' },
          { id: 2, name: 'Bob', email: 'bob@test.com' },
        ],
      });

      expect(html).toContain('Users');
      expect(html).toContain('Alice');
      expect(html).toContain('Bob');
      expect(html).toContain('alice@test.com');
      expect(html).toContain('<table>');
      expect(html).toContain('Create New');
    });

    it('should generate empty list message', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-list', { items: [] });
      expect(html).toContain('No users found');
    });

    it('should generate detail template with field values', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-detail', {
        item: { id: 1, name: 'Alice', email: 'alice@test.com' },
      });

      expect(html).toContain('Alice');
      expect(html).toContain('alice@test.com');
      expect(html).toContain('Edit');
      expect(html).toContain('Delete');
    });

    it('should generate create form template', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-create', { item: null });

      expect(html).toContain('Create Users');
      expect(html).toContain('<form');
      expect(html).toContain('type="text"');
      expect(html).toContain('type="email"');
      expect(html).toContain('name="name"');
      expect(html).toContain('name="email"');
    });

    it('should generate delete confirmation template', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-delete', {
        item: { id: 1, name: 'Alice' },
      });

      expect(html).toContain('Delete Users');
      expect(html).toContain('Are you sure');
      expect(html).toContain('Confirm Delete');
      expect(html).toContain('Cancel');
    });
  });

  describe('handlers', () => {
    it('should render list with fetched data', async () => {
      const users = [
        { id: 1, name: 'Alice', email: 'alice@test.com' },
        { id: 2, name: 'Bob', email: 'bob@test.com' },
      ];
      fetchSpy.mockImplementation(() =>
        Promise.resolve(freshMockResponse(users))
      );

      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });
      window.location.hash = '#/users';
      app.start();

      await new Promise((r) => setTimeout(r, 100));
      const rootEl = document.getElementById('app')!;
      expect(rootEl.innerHTML).toContain('Alice');
      expect(rootEl.innerHTML).toContain('Bob');
    });

    it('should render detail with fetched data', async () => {
      const user = { id: 1, name: 'Alice', email: 'alice@test.com' };
      fetchSpy.mockImplementation(() =>
        Promise.resolve(freshMockResponse(user))
      );

      app = new Simplicity('#app');
      app.resource('/api/users', { name: 'users', fields: userFields });
      window.location.hash = '#/users/1';
      app.start();

      await new Promise((r) => setTimeout(r, 100));
      const rootEl = document.getElementById('app')!;
      expect(rootEl.innerHTML).toContain('Alice');
      expect(rootEl.innerHTML).toContain('alice@test.com');
    });
  });

  describe('custom overrides', () => {
    it('should allow custom templates', () => {
      app = new Simplicity('#app');
      app.resource('/api/users', {
        name: 'users',
        fields: userFields,
        templates: {
          list: '<h1>Custom List</h1>',
        },
      });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-list');
      expect(html).toBe('<h1>Custom List</h1>');
    });

    it('should allow custom handlers', async () => {
      const customHandler = vi.fn(() => ({
        items: [{ id: 1, name: 'Custom', email: 'custom@test.com' }],
      }));

      app = new Simplicity('#app');
      app.resource('/api/users', {
        name: 'users',
        fields: userFields,
        handlers: { list: customHandler },
      });
      window.location.hash = '#/users';
      app.start();

      await new Promise((r) => setTimeout(r, 100));
      expect(customHandler).toHaveBeenCalled();
    });
  });

  describe('layout support', () => {
    it('should wrap templates in layout when specified', () => {
      app = new Simplicity('#app');
      app.layout('base', '<div class="container">{% block content %}{% endblock %}</div>');
      app.resource('/api/users', {
        name: 'users',
        fields: userFields,
        layout: 'base',
      });

      const engine = app.getTemplateEngine();
      const html = engine.render('users-list', { items: [] });
      expect(html).toContain('<div class="container">');
      expect(html).toContain('No users found');
    });
  });

  describe('field types', () => {
    it('should handle textarea fields', () => {
      app = new Simplicity('#app');
      app.resource('/api/posts', {
        name: 'posts',
        fields: [
          { name: 'title', label: 'Title', type: 'text', required: true },
          { name: 'body', label: 'Body', type: 'textarea' },
        ],
      });

      const engine = app.getTemplateEngine();
      const html = engine.render('posts-create', { item: null });
      expect(html).toContain('<textarea');
      expect(html).toContain('name="body"');
    });

    it('should handle select fields', () => {
      app = new Simplicity('#app');
      app.resource('/api/tasks', {
        name: 'tasks',
        fields: [
          { name: 'title', label: 'Title', type: 'text' },
          {
            name: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { value: 'open', label: 'Open' },
              { value: 'closed', label: 'Closed' },
            ],
          },
        ],
      });

      const engine = app.getTemplateEngine();
      const html = engine.render('tasks-create', { item: null });
      expect(html).toContain('<select');
      expect(html).toContain('Open');
      expect(html).toContain('Closed');
    });

    it('should handle checkbox fields', () => {
      app = new Simplicity('#app');
      app.resource('/api/tasks', {
        name: 'tasks',
        fields: [
          { name: 'title', label: 'Title', type: 'text' },
          { name: 'done', label: 'Done', type: 'checkbox' },
        ],
      });

      const engine = app.getTemplateEngine();
      const html = engine.render('tasks-create', { item: null });
      expect(html).toContain('type="checkbox"');
    });
  });
});
