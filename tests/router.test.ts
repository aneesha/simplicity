import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Router } from '../src/router.js';
import { eventBus } from '../src/utils.js';

describe('Router', () => {
  let router: Router;

  beforeEach(() => {
    router = new Router('hash');
    eventBus.clear();
  });

  afterEach(() => {
    router.stop();
  });

  describe('route registration', () => {
    it('should register routes', () => {
      router.add({ pattern: '/', template: 'home' });
      router.add({ pattern: '/about', template: 'about' });
      expect(router.getRoutes()).toHaveLength(2);
    });
  });

  describe('matching', () => {
    beforeEach(() => {
      router.add({ pattern: '/', template: 'home' });
      router.add({ pattern: '/users', template: 'users-list' });
      router.add({ pattern: '/users/:id', template: 'user-detail' });
      router.add({ pattern: '/users/:userId/posts/:postId', template: 'user-post' });
      router.add({ pattern: '*', template: '404' });
    });

    it('should match root path', () => {
      const match = router.match('/');
      expect(match).not.toBeNull();
      expect(match!.route.template).toBe('home');
      expect(match!.params).toEqual({});
    });

    it('should match simple path', () => {
      const match = router.match('/users');
      expect(match).not.toBeNull();
      expect(match!.route.template).toBe('users-list');
    });

    it('should match path with single param', () => {
      const match = router.match('/users/42');
      expect(match).not.toBeNull();
      expect(match!.route.template).toBe('user-detail');
      expect(match!.params).toEqual({ id: '42' });
    });

    it('should match path with multiple params', () => {
      const match = router.match('/users/1/posts/99');
      expect(match).not.toBeNull();
      expect(match!.route.template).toBe('user-post');
      expect(match!.params).toEqual({ userId: '1', postId: '99' });
    });

    it('should parse query parameters', () => {
      const match = router.match('/users?page=2&sort=name');
      expect(match).not.toBeNull();
      expect(match!.query).toEqual({ page: '2', sort: 'name' });
    });

    it('should match catch-all route', () => {
      const match = router.match('/nonexistent/path');
      // catch-all is last, but /nonexistent/path doesn't match any specific routes
      // so it should fall through to catch-all
      expect(match).not.toBeNull();
      expect(match!.route.template).toBe('404');
    });

    it('should return null when no routes registered', () => {
      const emptyRouter = new Router();
      const match = emptyRouter.match('/anything');
      expect(match).toBeNull();
    });
  });

  describe('getCurrentPath', () => {
    it('should return / when hash is empty', () => {
      window.location.hash = '';
      expect(router.getCurrentPath()).toBe('/');
    });

    it('should return path from hash', () => {
      window.location.hash = '#/users/42';
      expect(router.getCurrentPath()).toBe('/users/42');
    });
  });

  describe('navigation', () => {
    it('should navigate by changing hash', () => {
      router.navigate('/about');
      expect(window.location.hash).toBe('#/about');
    });
  });

  describe('programmatic navigation', () => {
    it('should emit route:change on start', () => {
      const listener = vi.fn();
      eventBus.on('route:change', listener);
      router.add({ pattern: '/', template: 'home' });
      window.location.hash = '';
      router.start();
      expect(listener).toHaveBeenCalled();
    });

    it('should not start twice', () => {
      const listener = vi.fn();
      eventBus.on('route:change', listener);
      router.add({ pattern: '/', template: 'home' });
      router.start();
      const callCount = listener.mock.calls.length;
      router.start();
      expect(listener.mock.calls.length).toBe(callCount);
    });
  });

  describe('history mode', () => {
    it('should create history mode router', () => {
      const historyRouter = new Router('history');
      historyRouter.add({ pattern: '/', template: 'home' });
      expect(historyRouter.getRoutes()).toHaveLength(1);
    });

    it('should navigate with pushState in history mode', () => {
      const historyRouter = new Router('history');
      historyRouter.add({ pattern: '/about', template: 'about' });
      const pushStateSpy = vi.spyOn(window.history, 'pushState');
      historyRouter.start();
      historyRouter.navigate('/about');
      expect(pushStateSpy).toHaveBeenCalledWith(null, '', '/about');
      historyRouter.stop();
      pushStateSpy.mockRestore();
    });
  });
});
