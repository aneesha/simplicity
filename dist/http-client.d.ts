import type { HttpClientConfig, HttpInterceptor } from './types.js';
/**
 * Fetch wrapper for JSON and HTML requests with interceptor support.
 * Provides a clean API for common HTTP operations used in the framework.
 */
export declare class HttpClient {
    private baseUrl;
    private defaultHeaders;
    private interceptors;
    constructor(config?: HttpClientConfig);
    /** Add an interceptor */
    addInterceptor(interceptor: HttpInterceptor): void;
    /** Set default header */
    setHeader(name: string, value: string): void;
    /** Remove default header */
    removeHeader(name: string): void;
    /** Fetch JSON from a URL */
    json<T = unknown>(url: string, options?: RequestInit): Promise<T>;
    /** Fetch HTML from a URL */
    html(url: string, options?: RequestInit): Promise<string>;
    /** GET request returning JSON */
    get<T = unknown>(url: string, options?: RequestInit): Promise<T>;
    /** POST request with JSON body */
    post<T = unknown>(url: string, body?: unknown, options?: RequestInit): Promise<T>;
    /** PUT request with JSON body */
    put<T = unknown>(url: string, body?: unknown, options?: RequestInit): Promise<T>;
    /** PATCH request with JSON body */
    patch<T = unknown>(url: string, body?: unknown, options?: RequestInit): Promise<T>;
    /** DELETE request */
    delete<T = unknown>(url: string, options?: RequestInit): Promise<T>;
    /** Core request method with interceptor support */
    private request;
    /** Resolve a URL with the base URL */
    private resolveUrl;
}
