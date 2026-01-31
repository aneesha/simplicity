import type {
  ResourceConfig,
  ResourceField,
  RouteContext,
  SimplicityApp,
} from './types.js';
import { TemplateEngine } from './template-engine.js';
import { Router } from './router.js';
import { HttpClient } from './http-client.js';

/**
 * Generate a form field HTML snippet for a given field definition.
 */
function fieldToFormHtml(field: ResourceField, value: string = ''): string {
  const required = field.required ? 'required' : '';
  const placeholder = field.placeholder ? `placeholder="${field.placeholder}"` : '';

  if (field.type === 'textarea') {
    return `<label>${field.label}<textarea name="${field.name}" ${required} ${placeholder}>${value}</textarea></label>`;
  }

  if (field.type === 'select' && field.options) {
    const options = field.options
      .map((opt) => `<option value="${opt.value}"${opt.value === value ? ' selected' : ''}>${opt.label}</option>`)
      .join('');
    return `<label>${field.label}<select name="${field.name}" ${required}><option value="">Select...</option>${options}</select></label>`;
  }

  if (field.type === 'checkbox') {
    const checked = value ? 'checked' : '';
    return `<label><input type="checkbox" name="${field.name}" ${checked} ${required}> ${field.label}</label>`;
  }

  return `<label>${field.label}<input type="${field.type}" name="${field.name}" value="${value}" ${required} ${placeholder}></label>`;
}

/**
 * Generate the list template for a resource.
 */
function generateListTemplate(config: ResourceConfig, layout?: string): string {
  const headers = config.fields.map((f) => `<th>${f.label}</th>`).join('');
  const cells = config.fields.map((f) => `<td>{{ item.${f.name} }}</td>`).join('');

  const content = `
<h1>${capitalize(config.name)}</h1>
<p><a href="#/${config.name}/new" role="button">Create New</a></p>
{% if items.length > 0 %}
<table>
  <thead><tr>${headers}<th>Actions</th></tr></thead>
  <tbody>
    {% for item in items %}
    <tr>
      ${cells}
      <td>
        <a href="#/${config.name}/{{ item.id }}">View</a> |
        <a href="#/${config.name}/{{ item.id }}/edit">Edit</a> |
        <a href="#/${config.name}/{{ item.id }}/delete">Delete</a>
      </td>
    </tr>
    {% endfor %}
  </tbody>
</table>
{% else %}
<p>No ${config.name} found.</p>
{% endif %}`;

  return wrapInLayout(content, layout);
}

/**
 * Generate the detail template for a resource.
 */
function generateDetailTemplate(config: ResourceConfig, layout?: string): string {
  const fields = config.fields
    .map((f) => `<dt>${f.label}</dt><dd>{{ item.${f.name} }}</dd>`)
    .join('\n    ');

  const content = `
<h1>${capitalize(config.name)} Detail</h1>
<dl>
    ${fields}
</dl>
<p>
  <a href="#/${config.name}/{{ item.id }}/edit" role="button">Edit</a>
  <a href="#/${config.name}/{{ item.id }}/delete" role="button" class="secondary">Delete</a>
  <a href="#/${config.name}" role="button" class="outline">Back to List</a>
</p>`;

  return wrapInLayout(content, layout);
}

/**
 * Generate the create/edit form template for a resource.
 */
function generateFormTemplate(
  config: ResourceConfig,
  mode: 'create' | 'edit',
  layout?: string
): string {
  const title = mode === 'create' ? `Create ${capitalize(config.name)}` : `Edit ${capitalize(config.name)}`;
  const action = mode === 'create'
    ? `#/${config.name}`
    : `#/${config.name}/{{ item.id }}`;

  const fields = config.fields
    .map((f) => {
      if (mode === 'edit') {
        return `{% set val = item.${f.name} if item else "" %}
    ${fieldToFormHtml(f, `{{ val }}`)}`;
      }
      return `    ${fieldToFormHtml(f)}`;
    })
    .join('\n');

  const content = `
<h1>${title}</h1>
<form data-action="${action}" data-method="${mode === 'create' ? 'POST' : 'PUT'}" data-resource="${config.name}">
${fields}
  <button type="submit">${mode === 'create' ? 'Create' : 'Update'}</button>
  <a href="#/${config.name}" role="button" class="outline">Cancel</a>
</form>`;

  return wrapInLayout(content, layout);
}

/**
 * Generate the delete confirmation template.
 */
function generateDeleteTemplate(config: ResourceConfig, layout?: string): string {
  const content = `
<h1>Delete ${capitalize(config.name)}</h1>
<p>Are you sure you want to delete this ${config.name}?</p>
<form data-action="#/${config.name}/{{ item.id }}" data-method="DELETE" data-resource="${config.name}">
  <button type="submit" class="secondary">Confirm Delete</button>
  <a href="#/${config.name}/{{ item.id }}" role="button" class="outline">Cancel</a>
</form>`;

  return wrapInLayout(content, layout);
}

function wrapInLayout(content: string, layout?: string): string {
  if (layout) {
    return `{% extends "${layout}" %}{% block content %}${content}{% endblock %}`;
  }
  return content;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Register a CRUD resource with routes and templates.
 * Generates 5 routes (list, detail, create, edit, delete) and
 * 4 templates (list, detail, form-create, form-edit, delete).
 */
export function registerResource(
  app: SimplicityApp,
  engine: TemplateEngine,
  router: Router,
  http: HttpClient,
  basePath: string,
  config: ResourceConfig
): void {
  const { name } = config;
  const layout = config.layout;

  // Generate and register templates (allow custom overrides)
  const templates = {
    list: config.templates?.list || generateListTemplate(config, layout),
    detail: config.templates?.detail || generateDetailTemplate(config, layout),
    create: config.templates?.create || generateFormTemplate(config, 'create', layout),
    edit: config.templates?.edit || generateFormTemplate(config, 'edit', layout),
    delete: config.templates?.delete || generateDeleteTemplate(config, layout),
  };

  engine.register(`${name}-list`, templates.list);
  engine.register(`${name}-detail`, templates.detail);
  engine.register(`${name}-create`, templates.create);
  engine.register(`${name}-edit`, templates.edit);
  engine.register(`${name}-delete`, templates.delete);

  // Default handlers
  const defaultHandlers = {
    list: async (ctx: RouteContext) => {
      const items = await ctx.fetchJson<unknown[]>(basePath);
      return { items };
    },
    detail: async (ctx: RouteContext) => {
      const item = await ctx.fetchJson(`${basePath}/${ctx.params.id}`);
      return { item };
    },
    create: () => {
      return { item: null };
    },
    createSubmit: async (ctx: RouteContext) => {
      // This is handled by form delegation, not a separate route
      return { item: null };
    },
    edit: async (ctx: RouteContext) => {
      const item = await ctx.fetchJson(`${basePath}/${ctx.params.id}`);
      return { item };
    },
    editSubmit: async (ctx: RouteContext) => {
      return { item: null };
    },
    delete: async (ctx: RouteContext) => {
      const item = await ctx.fetchJson(`${basePath}/${ctx.params.id}`);
      return { item };
    },
  };

  // Merge custom handlers with defaults
  const handlers = { ...defaultHandlers, ...config.handlers };

  // Register routes
  router.add({ pattern: `/${name}`, template: `${name}-list`, handler: handlers.list });
  router.add({ pattern: `/${name}/new`, template: `${name}-create`, handler: handlers.create });
  router.add({ pattern: `/${name}/:id`, template: `${name}-detail`, handler: handlers.detail });
  router.add({ pattern: `/${name}/:id/edit`, template: `${name}-edit`, handler: handlers.edit });
  router.add({ pattern: `/${name}/:id/delete`, template: `${name}-delete`, handler: handlers.delete });
}
