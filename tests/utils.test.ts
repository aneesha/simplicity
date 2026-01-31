import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventBus, parsePath, extractParams, parseQuery, $, $$, createElement } from '../src/utils.js';

describe('EventBus', () => {
  let bus: EventBus;

  beforeEach(() => {
    bus = new EventBus();
  });

  it('should call listeners when event is emitted', () => {
    const listener = vi.fn();
    bus.on('test', listener);
    bus.emit('test', 'arg1', 'arg2');
    expect(listener).toHaveBeenCalledWith('arg1', 'arg2');
  });

  it('should support multiple listeners for same event', () => {
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('test', listener1);
    bus.on('test', listener2);
    bus.emit('test');
    expect(listener1).toHaveBeenCalled();
    expect(listener2).toHaveBeenCalled();
  });

  it('should not call listeners for different events', () => {
    const listener = vi.fn();
    bus.on('test', listener);
    bus.emit('other');
    expect(listener).not.toHaveBeenCalled();
  });

  it('should remove listener with off()', () => {
    const listener = vi.fn();
    bus.on('test', listener);
    bus.off('test', listener);
    bus.emit('test');
    expect(listener).not.toHaveBeenCalled();
  });

  it('should return unsubscribe function from on()', () => {
    const listener = vi.fn();
    const unsubscribe = bus.on('test', listener);
    unsubscribe();
    bus.emit('test');
    expect(listener).not.toHaveBeenCalled();
  });

  it('should clear all listeners for a specific event', () => {
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('test', listener1);
    bus.on('other', listener2);
    bus.clear('test');
    bus.emit('test');
    bus.emit('other');
    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).toHaveBeenCalled();
  });

  it('should clear all listeners when no event specified', () => {
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('test', listener1);
    bus.on('other', listener2);
    bus.clear();
    bus.emit('test');
    bus.emit('other');
    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).not.toHaveBeenCalled();
  });

  it('should handle emitting event with no listeners', () => {
    expect(() => bus.emit('nonexistent')).not.toThrow();
  });

  it('should handle off() for non-existent event', () => {
    expect(() => bus.off('nonexistent', vi.fn())).not.toThrow();
  });
});

describe('parsePath', () => {
  it('should parse simple path', () => {
    const result = parsePath('/users');
    expect(result.paramNames).toEqual([]);
    expect(result.regex.test('/users')).toBe(true);
    expect(result.regex.test('/other')).toBe(false);
  });

  it('should parse path with single param', () => {
    const result = parsePath('/users/:id');
    expect(result.paramNames).toEqual(['id']);
    expect(result.regex.test('/users/123')).toBe(true);
    expect(result.regex.test('/users')).toBe(false);
  });

  it('should parse path with multiple params', () => {
    const result = parsePath('/users/:userId/posts/:postId');
    expect(result.paramNames).toEqual(['userId', 'postId']);
    expect(result.regex.test('/users/1/posts/42')).toBe(true);
  });

  it('should parse catch-all pattern', () => {
    const result = parsePath('*');
    expect(result.regex.test('/anything/here')).toBe(true);
    expect(result.regex.test('/')).toBe(true);
    expect(result.regex.test('')).toBe(true);
  });

  it('should parse root path', () => {
    const result = parsePath('/');
    expect(result.regex.test('/')).toBe(true);
    expect(result.regex.test('/other')).toBe(false);
  });
});

describe('extractParams', () => {
  it('should extract single param', () => {
    const { regex, paramNames } = parsePath('/users/:id');
    const params = extractParams('/users/123', regex, paramNames);
    expect(params).toEqual({ id: '123' });
  });

  it('should extract multiple params', () => {
    const { regex, paramNames } = parsePath('/users/:userId/posts/:postId');
    const params = extractParams('/users/1/posts/42', regex, paramNames);
    expect(params).toEqual({ userId: '1', postId: '42' });
  });

  it('should return null for non-matching path', () => {
    const { regex, paramNames } = parsePath('/users/:id');
    const params = extractParams('/posts/123', regex, paramNames);
    expect(params).toBeNull();
  });

  it('should decode URI components', () => {
    const { regex, paramNames } = parsePath('/search/:term');
    const params = extractParams('/search/hello%20world', regex, paramNames);
    expect(params).toEqual({ term: 'hello world' });
  });
});

describe('parseQuery', () => {
  it('should parse simple query string', () => {
    expect(parseQuery('foo=bar&baz=qux')).toEqual({ foo: 'bar', baz: 'qux' });
  });

  it('should handle leading ?', () => {
    expect(parseQuery('?foo=bar')).toEqual({ foo: 'bar' });
  });

  it('should handle empty string', () => {
    expect(parseQuery('')).toEqual({});
  });

  it('should handle key without value', () => {
    expect(parseQuery('key=')).toEqual({ key: '' });
  });

  it('should decode URI components', () => {
    expect(parseQuery('name=hello%20world')).toEqual({ name: 'hello world' });
  });

  it('should handle just ?', () => {
    expect(parseQuery('?')).toEqual({});
  });
});

describe('DOM helpers', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"><p class="text">Hello</p><p class="text">World</p></div>';
  });

  it('$ should select single element', () => {
    const el = $('#app');
    expect(el).not.toBeNull();
    expect(el?.id).toBe('app');
  });

  it('$ should return null for non-existent element', () => {
    expect($('#nonexistent')).toBeNull();
  });

  it('$$ should select all matching elements', () => {
    const els = $$('.text');
    expect(els).toHaveLength(2);
  });

  it('createElement should create element with attributes', () => {
    const el = createElement('div', { id: 'test', class: 'foo' });
    expect(el.id).toBe('test');
    expect(el.className).toBe('foo');
  });

  it('createElement should create element with text children', () => {
    const el = createElement('p', {}, 'Hello ', 'World');
    expect(el.textContent).toBe('Hello World');
  });

  it('createElement should create element with node children', () => {
    const child = createElement('span', {}, 'inner');
    const el = createElement('div', {}, child);
    expect(el.querySelector('span')?.textContent).toBe('inner');
  });
});
