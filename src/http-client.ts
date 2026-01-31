import type { HttpClientConfig, HttpInterceptor } from './types.js';

/**
 * Fetch wrapper for JSON and HTML requests with interceptor support.
 * Provides a clean API for common HTTP operations used in the framework.
 */
export class HttpClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private interceptors: HttpInterceptor[];

  constructor(config: HttpClientConfig = {}) {
    this.baseUrl = config.baseUrl || '';
    this.defaultHeaders = config.headers || {};
    this.interceptors = config.interceptors || [];
  }

  /** Add an interceptor */
  addInterceptor(interceptor: HttpInterceptor): void {
    this.interceptors.push(interceptor);
  }

  /** Set default header */
  setHeader(name: string, value: string): void {
    this.defaultHeaders[name] = value;
  }

  /** Remove default header */
  removeHeader(name: string): void {
    delete this.defaultHeaders[name];
  }

  /** Fetch JSON from a URL */
  async json<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await this.request(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...options.headers,
      },
    });
    return response.json() as Promise<T>;
  }

  /** Fetch HTML from a URL */
  async html(url: string, options: RequestInit = {}): Promise<string> {
    const response = await this.request(url, {
      ...options,
      headers: {
        Accept: 'text/html',
        ...options.headers,
      },
    });
    return response.text();
  }

  /** GET request returning JSON */
  async get<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
    return this.json<T>(url, { ...options, method: 'GET' });
  }

  /** POST request with JSON body */
  async post<T = unknown>(url: string, body?: unknown, options: RequestInit = {}): Promise<T> {
    return this.json<T>(url, {
      ...options,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** PUT request with JSON body */
  async put<T = unknown>(url: string, body?: unknown, options: RequestInit = {}): Promise<T> {
    return this.json<T>(url, {
      ...options,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** PATCH request with JSON body */
  async patch<T = unknown>(url: string, body?: unknown, options: RequestInit = {}): Promise<T> {
    return this.json<T>(url, {
      ...options,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** DELETE request */
  async delete<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
    return this.json<T>(url, { ...options, method: 'DELETE' });
  }

  /** Core request method with interceptor support */
  private async request(url: string, options: RequestInit = {}): Promise<Response> {
    const fullUrl = this.resolveUrl(url);

    let mergedOptions: RequestInit = {
      ...options,
      headers: {
        ...this.defaultHeaders,
        ...(options.headers as Record<string, string>),
      },
    };

    // Apply request interceptors
    for (const interceptor of this.interceptors) {
      if (interceptor.request) {
        mergedOptions = await interceptor.request(fullUrl, mergedOptions);
      }
    }

    let response: Response;
    try {
      response = await fetch(fullUrl, mergedOptions);
    } catch (error) {
      for (const interceptor of this.interceptors) {
        if (interceptor.error) {
          interceptor.error(error as Error);
        }
      }
      throw error;
    }

    // Apply response interceptors
    for (const interceptor of this.interceptors) {
      if (interceptor.response) {
        response = await interceptor.response(response);
      }
    }

    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
      for (const interceptor of this.interceptors) {
        if (interceptor.error) {
          interceptor.error(error);
        }
      }
      throw error;
    }

    return response;
  }

  /** Resolve a URL with the base URL */
  private resolveUrl(url: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${this.baseUrl}${url}`;
  }
}
