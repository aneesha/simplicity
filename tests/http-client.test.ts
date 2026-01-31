import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HttpClient } from '../src/http-client.js';

describe('HttpClient', () => {
  let client: HttpClient;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  const mockResponse = (data: unknown, options: Partial<Response> = {}) => {
    return new Response(JSON.stringify(data), {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  };

  const mockTextResponse = (text: string) => {
    return new Response(text, {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'text/html' },
    });
  };

  beforeEach(() => {
    client = new HttpClient();
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe('json', () => {
    it('should fetch and parse JSON', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse({ id: 1, name: 'Test' }));
      const data = await client.json<{ id: number; name: string }>('/api/test');
      expect(data).toEqual({ id: 1, name: 'Test' });
    });

    it('should set Accept header to application/json', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('/api/test');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({ Accept: 'application/json' }),
        })
      );
    });
  });

  describe('html', () => {
    it('should fetch and return HTML string', async () => {
      fetchSpy.mockResolvedValueOnce(mockTextResponse('<h1>Hello</h1>'));
      const html = await client.html('/page');
      expect(html).toBe('<h1>Hello</h1>');
    });
  });

  describe('REST methods', () => {
    it('GET should send GET request', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse([1, 2, 3]));
      const data = await client.get('/api/items');
      expect(data).toEqual([1, 2, 3]);
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/items',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('POST should send POST with JSON body', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse({ id: 1 }));
      const data = await client.post('/api/items', { name: 'Test' });
      expect(data).toEqual({ id: 1 });
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/items',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'Test' }),
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        })
      );
    });

    it('PUT should send PUT with JSON body', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse({ id: 1 }));
      await client.put('/api/items/1', { name: 'Updated' });
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/items/1',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ name: 'Updated' }),
        })
      );
    });

    it('PATCH should send PATCH with JSON body', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse({ id: 1 }));
      await client.patch('/api/items/1', { name: 'Patched' });
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/items/1',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ name: 'Patched' }),
        })
      );
    });

    it('DELETE should send DELETE request', async () => {
      fetchSpy.mockResolvedValueOnce(mockResponse({ ok: true }));
      await client.delete('/api/items/1');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/items/1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  describe('baseUrl', () => {
    it('should prepend base URL to relative paths', async () => {
      client = new HttpClient({ baseUrl: 'https://api.example.com' });
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('/users');
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/users',
        expect.any(Object)
      );
    });

    it('should not modify absolute URLs', async () => {
      client = new HttpClient({ baseUrl: 'https://api.example.com' });
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('https://other.com/data');
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://other.com/data',
        expect.any(Object)
      );
    });
  });

  describe('default headers', () => {
    it('should include default headers', async () => {
      client = new HttpClient({
        headers: { Authorization: 'Bearer token123' },
      });
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('/api/secure');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/secure',
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'Bearer token123' }),
        })
      );
    });

    it('should allow setting headers after construction', async () => {
      client.setHeader('X-Custom', 'value');
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('/api/test');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({ 'X-Custom': 'value' }),
        })
      );
    });

    it('should allow removing headers', async () => {
      client.setHeader('X-Custom', 'value');
      client.removeHeader('X-Custom');
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('/api/test');
      const callHeaders = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
      expect(callHeaders['X-Custom']).toBeUndefined();
    });
  });

  describe('error handling', () => {
    it('should throw on non-ok responses', async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response('Not Found', { status: 404, statusText: 'Not Found' })
      );
      await expect(client.json('/api/missing')).rejects.toThrow('HTTP 404: Not Found');
    });

    it('should throw on network errors', async () => {
      fetchSpy.mockRejectedValueOnce(new Error('Network error'));
      await expect(client.json('/api/test')).rejects.toThrow('Network error');
    });
  });

  describe('interceptors', () => {
    it('should apply request interceptors', async () => {
      client.addInterceptor({
        request: (_url, options) => ({
          ...options,
          headers: {
            ...(options.headers as Record<string, string>),
            'X-Intercepted': 'true',
          },
        }),
      });
      fetchSpy.mockResolvedValueOnce(mockResponse({}));
      await client.json('/api/test');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({ 'X-Intercepted': 'true' }),
        })
      );
    });

    it('should apply response interceptors', async () => {
      const responseInterceptor = vi.fn((response: Response) => response);
      client.addInterceptor({ response: responseInterceptor });
      fetchSpy.mockResolvedValueOnce(mockResponse({ data: true }));
      await client.json('/api/test');
      expect(responseInterceptor).toHaveBeenCalled();
    });

    it('should call error interceptor on network error', async () => {
      const errorHandler = vi.fn();
      client.addInterceptor({ error: errorHandler });
      fetchSpy.mockRejectedValueOnce(new Error('Connection refused'));
      await expect(client.json('/api/test')).rejects.toThrow();
      expect(errorHandler).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should call error interceptor on HTTP error', async () => {
      const errorHandler = vi.fn();
      client.addInterceptor({ error: errorHandler });
      fetchSpy.mockResolvedValueOnce(
        new Response('Server Error', { status: 500, statusText: 'Internal Server Error' })
      );
      await expect(client.json('/api/test')).rejects.toThrow();
      expect(errorHandler).toHaveBeenCalled();
    });
  });
});
