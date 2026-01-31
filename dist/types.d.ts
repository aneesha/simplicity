/** Route handler context passed to route callbacks */
export interface RouteContext {
    /** URL path parameters (e.g., { id: '123' } for /users/:id) */
    params: Record<string, string>;
    /** Parsed query string parameters */
    query: Record<string, string>;
    /** Current matched path */
    path: string;
    /** Fetch JSON from a URL */
    fetchJson: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
    /** Fetch HTML from a URL */
    fetchHtml: (url: string, options?: RequestInit) => Promise<string>;
    /** Navigate to a different route programmatically */
    navigate: (path: string) => void;
    /** Render a specific section without full page re-render */
    renderSection: (name: string, html: string) => void;
    /** The app instance */
    app: SimplicityApp;
}
/** Return value from a route handler */
export type RouteHandlerResult = Record<string, unknown> | void;
/** Route handler function */
export type RouteHandler = (ctx: RouteContext) => RouteHandlerResult | Promise<RouteHandlerResult>;
/** A registered route definition */
export interface RouteDefinition {
    /** URL pattern (e.g., /users/:id) */
    pattern: string;
    /** Template name to render */
    template: string;
    /** Handler function */
    handler?: RouteHandler;
    /** Transition effect for this route */
    transition?: TransitionType;
}
/** Matched route with extracted params */
export interface RouteMatch {
    /** The route definition that matched */
    route: RouteDefinition;
    /** Extracted path parameters */
    params: Record<string, string>;
    /** Parsed query parameters */
    query: Record<string, string>;
}
/** Router mode */
export type RouterMode = 'hash' | 'history';
/** Router configuration */
export interface RouterConfig {
    mode?: RouterMode;
}
/** Transition types */
export type TransitionType = 'none' | 'fade' | 'slide-left' | 'slide-up';
/** Transition configuration */
export interface TransitionConfig {
    type?: TransitionType;
    duration?: number;
}
/** HTTP interceptor */
export interface HttpInterceptor {
    request?: (url: string, options: RequestInit) => RequestInit | Promise<RequestInit>;
    response?: (response: Response) => Response | Promise<Response>;
    error?: (error: Error) => void;
}
/** HTTP client configuration */
export interface HttpClientConfig {
    baseUrl?: string;
    headers?: Record<string, string>;
    interceptors?: HttpInterceptor[];
}
/** Resource field definition */
export interface ResourceField {
    name: string;
    label: string;
    type: 'text' | 'email' | 'number' | 'textarea' | 'select' | 'checkbox' | 'date' | 'url' | 'password';
    required?: boolean;
    options?: {
        value: string;
        label: string;
    }[];
    placeholder?: string;
}
/** Resource configuration */
export interface ResourceConfig {
    /** Resource name (used for template and route naming) */
    name: string;
    /** Field definitions */
    fields: ResourceField[];
    /** Layout template to extend */
    layout?: string;
    /** Custom templates override */
    templates?: Partial<ResourceTemplates>;
    /** Custom handlers override */
    handlers?: Partial<ResourceHandlers>;
}
/** Resource template overrides */
export interface ResourceTemplates {
    list: string;
    detail: string;
    create: string;
    edit: string;
    delete: string;
}
/** Resource handler overrides */
export interface ResourceHandlers {
    list: RouteHandler;
    detail: RouteHandler;
    create: RouteHandler;
    createSubmit: RouteHandler;
    edit: RouteHandler;
    editSubmit: RouteHandler;
    delete: RouteHandler;
}
/** Event bus listener */
export type EventListener = (...args: unknown[]) => void;
/** Simplicity app configuration */
export interface SimplicityConfig {
    /** CSS selector for the root element */
    el?: string;
    /** Router mode */
    mode?: RouterMode;
    /** Default transition */
    transition?: TransitionType;
    /** HTTP client config */
    http?: HttpClientConfig;
    /** Base directory for template files (default: './templates') */
    templateDir?: string;
    /** Eagerly load all route templates on start() */
    preloadTemplates?: boolean;
}
/** Interface for the Simplicity app (used in RouteContext) */
export interface SimplicityApp {
    navigate(path: string): void;
    renderSection(name: string, html: string): void;
    template(name: string, content?: string): string | SimplicityApp;
    loadTemplate(name: string, path?: string): Promise<void>;
    loadTemplates(...names: string[]): Promise<void>;
}
