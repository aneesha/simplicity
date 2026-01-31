# Simplicity

A client-side JavaScript framework that brings Flask/Django concepts to the browser. Pure vanilla JS — no React, Vue, or Angular. Just routes, templates, and views.

## Features

- **Flask-like routing** — Hash or history-based with path params (`:id`) and query parsing
- **Jinja2-style templates** — Nunjucks-powered with extends, blocks, includes, filters, macros
- **Layout inheritance** — Define a layout once, extend it in every page
- **Declarative CRUD** — `app.resource()` generates 5 routes + 5 templates from field definitions
- **Named sections** — Update parts of the page without full re-render
- **CSS transitions** — Built-in fade, slide-left, slide-up with per-route overrides
- **Event delegation** — Click/submit handlers that survive innerHTML replacements
- **HTTP client** — Fetch wrapper with JSON/HTML methods and interceptors
- **File templates** — Load templates from `.html` files via `fetch()` with auto-loading
- **Pico CSS** — Classless styling out of the box

## Quick Start

### Via `<script>` tag (IIFE)

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <link rel="stylesheet" href="dist/simplicity.css">
</head>
<body>
  <div id="app"></div>
  <script src="dist/simplicity.iife.js"></script>
  <script>
    const app = new Simplicity('#app');

    app.template('home', '<h1>{{ title }}</h1>');
    app.route('/', 'home', () => ({ title: 'Hello World' }));
    app.start();
  </script>
</body>
</html>
```

### Via ES Modules

```js
import { Simplicity } from 'simplicity';

const app = new Simplicity('#app');
app.template('home', '<h1>{{ title }}</h1>');
app.route('/', 'home', () => ({ title: 'Hello World' }));
app.start();
```

## Installation

```bash
npm install simplicity
```

Or include the dist files directly:
- `dist/simplicity.iife.js` — IIFE bundle (exposes `window.Simplicity`)
- `dist/simplicity.esm.js` — ES module bundle
- `dist/simplicity.css` — Pico CSS classless + transitions

## API Reference

### `new Simplicity(el | config)`

Create an app instance.

```js
// Simple
const app = new Simplicity('#app');

// With config
const app = new Simplicity({
  el: '#app',
  mode: 'hash',              // 'hash' (default) or 'history'
  transition: 'fade',        // default transition: 'none' | 'fade' | 'slide-left' | 'slide-up'
  templateDir: './templates', // base directory for template files
  preloadTemplates: true,    // eagerly load all route templates on start()
  http: {
    baseUrl: 'https://api.example.com',
    headers: { 'Authorization': 'Bearer token' }
  }
});
```

### `app.layout(name, template)`

Register a layout template. Layouts use `{% block name %}{% endblock %}` for extensible regions.

```js
app.layout('default', `
  <header><nav>...</nav></header>
  <main>{% block content %}{% endblock %}</main>
  <footer>Built with Simplicity</footer>
`);
```

### `app.template(name, content)`

Register a named template. Templates can extend layouts.

```js
app.template('home', `
  {% extends "default" %}
  {% block content %}
    <h1>{{ title }}</h1>
    <p>{{ message }}</p>
  {% endblock %}
`);
```

When called with one argument, renders and returns the template HTML:

```js
const html = app.template('home'); // renders with empty context
```

### `app.loadTemplate(name, path?)`

Load a template from a file via `fetch()`. By default fetches from `{templateDir}/{name}.html`.

```js
// Load from default template directory
await app.loadTemplate('home');         // fetches ./templates/home.html

// Load from custom path
await app.loadTemplate('header', '/partials/header.html');
```

### `app.loadTemplates(...names)`

Load multiple templates in parallel.

```js
await app.loadTemplates('home', 'about', 'contact');
```

### Auto-Loading Templates

When `templateDir` is set, Simplicity automatically fetches templates from files when a route references a template that hasn't been registered inline. This means you can define routes without calling `app.template()` — templates are loaded on demand.

```js
const app = new Simplicity({
  el: '#app',
  templateDir: './templates',
});

// No app.template() call — 'home' will be fetched from ./templates/home.html
app.route('/', 'home', () => ({ title: 'Hello' }));

await app.start();
```

If `preloadTemplates: true` is set, all unregistered route templates are fetched during `start()` rather than on first visit.

**Note:** File templates require a web server (e.g., `npx serve .`) since `fetch()` doesn't work with `file://` URLs.

### `app.route(pattern, template, handler?, transition?)`

Register a route.

```js
// Static route
app.route('/about', 'about');

// Route with handler returning template context
app.route('/', 'home', () => ({
  title: 'Welcome',
  items: [1, 2, 3]
}));

// Async handler with data fetching
app.route('/posts', 'posts', async (ctx) => {
  const posts = await ctx.fetchJson('https://api.example.com/posts');
  return { posts };
});

// Route with path params
app.route('/users/:id', 'user-detail', async (ctx) => {
  const user = await ctx.fetchJson(`/api/users/${ctx.params.id}`);
  return { user };
});

// Per-route transition
app.route('/gallery', 'gallery', handler, 'slide-left');

// Catch-all 404
app.route('*', '404');
```

### Route Handler Context (`ctx`)

Route handlers receive a context object:

| Property | Description |
|---|---|
| `ctx.params` | Path parameters (e.g., `{ id: '42' }`) |
| `ctx.query` | Query string parameters |
| `ctx.path` | Current matched path |
| `ctx.fetchJson(url)` | Fetch and parse JSON |
| `ctx.fetchHtml(url)` | Fetch HTML string |
| `ctx.navigate(path)` | Programmatic navigation |
| `ctx.renderSection(name, html)` | Update a named section |
| `ctx.app` | The Simplicity app instance |

### `app.resource(basePath, config)`

Generate CRUD routes and templates from a field definition.

```js
app.resource('/api/users', {
  name: 'users',
  layout: 'default',   // optional layout to extend
  fields: [
    { name: 'name', label: 'Full Name', type: 'text', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'bio', label: 'Bio', type: 'textarea' },
    { name: 'role', label: 'Role', type: 'select', options: [
      { value: 'admin', label: 'Admin' },
      { value: 'user', label: 'User' }
    ]},
  ]
});
```

This generates:

| Route | Template | Description |
|---|---|---|
| `#/users` | `users-list` | List all users |
| `#/users/new` | `users-create` | Create form |
| `#/users/:id` | `users-detail` | View single user |
| `#/users/:id/edit` | `users-edit` | Edit form |
| `#/users/:id/delete` | `users-delete` | Delete confirmation |

**Supported field types:** `text`, `email`, `number`, `textarea`, `select`, `checkbox`, `date`, `url`, `password`

### `app.filter(name, fn)`

Add a custom template filter.

```js
app.filter('currency', (val) => `$${Number(val).toFixed(2)}`);
// Usage in template: {{ price | currency }}
```

### `app.global(name, value)`

Add a global variable available in all templates.

```js
app.global('siteName', 'My App');
// Usage in template: {{ siteName }}
```

### `app.delegate(eventType, selector, handler)`

Set up event delegation on the root element. Handlers survive innerHTML replacements.

```js
app.delegate('click', '.delete-btn', (e) => {
  const id = e.target.closest('[data-id]').dataset.id;
  // handle delete
});
```

### `app.navigate(path)`

Navigate programmatically.

```js
app.navigate('/users/42');
```

### `app.renderSection(name, html)`

Update a named section without full page re-render.

```html
<!-- In template -->
<div data-section="sidebar">Initial content</div>
```

```js
app.renderSection('sidebar', '<p>Updated content</p>');
```

### `app.start()` / `app.stop()`

Start or stop the application.

### `app.getHttp()`

Access the HTTP client for direct use.

```js
const http = app.getHttp();
const data = await http.get('/api/data');
await http.post('/api/items', { name: 'New Item' });
```

### Chaining

All registration methods return the app instance for chaining:

```js
const app = new Simplicity('#app')
  .layout('default', '...')
  .template('home', '...')
  .template('about', '...')
  .route('/', 'home')
  .route('/about', 'about')
  .filter('upper', (s) => String(s).toUpperCase())
  .global('year', new Date().getFullYear());

app.start();
```

## Template Guide

Templates use [Nunjucks](https://mozilla.github.io/nunjucks/) (a Jinja2 port). Key features:

### Variables
```
{{ variable }}
{{ user.name }}
{{ items[0] }}
```

### Filters
```
{{ name | upper }}
{{ text | truncate(100) }}
{{ html | safe }}
```

### Control Structures
```
{% if user %}
  <p>Hello {{ user.name }}</p>
{% else %}
  <p>Please log in</p>
{% endif %}

{% for item in items %}
  <li>{{ item }}</li>
{% endfor %}
```

### Template Inheritance
```
{# layout.html #}
<html>
  <body>{% block content %}{% endblock %}</body>
</html>

{# page.html #}
{% extends "layout" %}
{% block content %}
  <h1>My Page</h1>
{% endblock %}
```

### Includes
```
{% include "nav" %}
```

### Macros
```
{% macro button(label, type="button") %}
  <button type="{{ type }}">{{ label }}</button>
{% endmacro %}

{{ button("Click Me") }}
```

## Transitions

Built-in transitions applied during route changes:

| Type | Effect |
|---|---|
| `none` | Instant swap (default) |
| `fade` | Opacity fade in/out |
| `slide-left` | Slide from right, exit left |
| `slide-up` | Slide up from below |

Set globally or per-route:

```js
// Global default
const app = new Simplicity({ el: '#app', transition: 'fade' });

// Per-route override
app.route('/gallery', 'gallery', handler, 'slide-left');
```

## Examples

The `examples/` directory contains self-contained demos:

| Example | Description |
|---|---|
| `01-hello-world` | Minimal single route |
| `02-multi-page` | Multi-route with JSONPlaceholder API |
| `03-server-sections` | Partial section updates |
| `04-crud-resource` | Full CRUD with `app.resource()` |
| `05-transitions` | Route transition effects |
| `06-file-templates` | Templates loaded from `.html` files |

Examples 01-05 can be opened directly in a browser. Example 06 requires a web server (`npx serve .`) since it uses `fetch()` to load template files.

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run tests with watch
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Type check
npm run typecheck

# Build dist
npm run build
```

## Project Structure

```
simplicity/
├── src/
│   ├── types.ts              # Shared TypeScript interfaces
│   ├── utils.ts              # EventBus, path/query parsing, DOM helpers
│   ├── template-engine.ts    # Nunjucks wrapper with in-memory loader
│   ├── router.ts             # Hash/history routing
│   ├── transitions.ts        # CSS class-based enter/leave animations
│   ├── transitions.css       # Built-in transition CSS definitions
│   ├── view.ts               # DOM rendering, sections, event delegation
│   ├── http-client.ts        # Fetch wrapper with interceptors
│   ├── resource.ts           # Declarative CRUD generation
│   ├── app.ts                # Simplicity class (main orchestrator)
│   └── index.ts              # Barrel export
├── tests/                    # Vitest tests (mirrors src/ 1:1)
├── examples/                 # 6 self-contained HTML demos
├── dist/                     # Built output (ESM, IIFE, CSS, declarations)
├── build.mjs                 # esbuild build script
├── tsconfig.json
├── vitest.config.ts
└── package.json
```

## License

ISC
