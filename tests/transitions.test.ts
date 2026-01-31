import { describe, it, expect, beforeEach } from 'vitest';
import { enter, leave, swap } from '../src/transitions.js';

describe('Transitions', () => {
  let el: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '<div id="test"><p>Old content</p></div>';
    el = document.getElementById('test')!;
  });

  describe('enter', () => {
    it('should resolve immediately for type "none"', async () => {
      await enter(el, 'none');
      // Should not add any classes
      expect(el.classList.length).toBe(0);
    });

    it('should add enter-active class for fade', async () => {
      const promise = enter(el, 'fade');
      // The enter-active class should be present during transition
      expect(
        el.classList.contains('simplicity-fade-enter-active') ||
        el.classList.contains('simplicity-fade-enter')
      ).toBe(true);
      // Wait for timeout fallback
      await promise;
    });

    it('should clean up classes after transition', async () => {
      await enter(el, 'fade');
      expect(el.classList.contains('simplicity-fade-enter')).toBe(false);
      expect(el.classList.contains('simplicity-fade-enter-active')).toBe(false);
    });

    it('should work with slide-left transition', async () => {
      const promise = enter(el, 'slide-left');
      expect(
        el.classList.contains('simplicity-slide-left-enter-active') ||
        el.classList.contains('simplicity-slide-left-enter')
      ).toBe(true);
      await promise;
    });

    it('should work with slide-up transition', async () => {
      const promise = enter(el, 'slide-up');
      expect(
        el.classList.contains('simplicity-slide-up-enter-active') ||
        el.classList.contains('simplicity-slide-up-enter')
      ).toBe(true);
      await promise;
    });
  });

  describe('leave', () => {
    it('should resolve immediately for type "none"', async () => {
      await leave(el, 'none');
      expect(el.classList.length).toBe(0);
    });

    it('should add leave-active class for fade', async () => {
      const promise = leave(el, 'fade');
      expect(
        el.classList.contains('simplicity-fade-leave-active') ||
        el.classList.contains('simplicity-fade-leave')
      ).toBe(true);
      await promise;
    });

    it('should clean up classes after transition', async () => {
      await leave(el, 'fade');
      expect(el.classList.contains('simplicity-fade-leave')).toBe(false);
      expect(el.classList.contains('simplicity-fade-leave-active')).toBe(false);
    });
  });

  describe('swap', () => {
    it('should replace content instantly for type "none"', async () => {
      await swap(el, '<p>New content</p>', 'none');
      expect(el.innerHTML).toBe('<p>New content</p>');
    });

    it('should replace content with transition', async () => {
      await swap(el, '<p>New content</p>', 'fade');
      expect(el.innerHTML).toBe('<p>New content</p>');
    });

    it('should clean up all transition classes after swap', async () => {
      await swap(el, '<p>New content</p>', 'fade');
      expect(el.classList.length).toBe(0);
    });
  });
});
