import type { ResourceConfig, SimplicityApp } from './types.js';
import { TemplateEngine } from './template-engine.js';
import { Router } from './router.js';
import { HttpClient } from './http-client.js';
/**
 * Register a CRUD resource with routes and templates.
 * Generates 5 routes (list, detail, create, edit, delete) and
 * 4 templates (list, detail, form-create, form-edit, delete).
 */
export declare function registerResource(app: SimplicityApp, engine: TemplateEngine, router: Router, http: HttpClient, basePath: string, config: ResourceConfig): void;
