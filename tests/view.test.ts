import { describe, it, expect, vi, beforeEach } from 'vitest';
import { View } from '../src/view.js';

describe('View', () => {
  let root: HTMLElement;
  let view: View;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    root = document.getElementById('app')!;
    view = new View(root);
  });

  describe('renderPage', () => {
    it('should render HTML to the root element', async () => {
      await view.renderPage('<h1>Hello</h1>');
      expect(root.innerHTML).toBe('<h1>Hello</h1>');
    });

    it('should replace existing content', async () => {
      root.innerHTML = '<p>Old</p>';
      await view.renderPage('<p>New</p>');
      expect(root.innerHTML).toBe('<p>New</p>');
    });

    it('should render with transition type "none" by default', async () => {
      await view.renderPage('<p>Content</p>');
      expect(root.innerHTML).toBe('<p>Content</p>');
    });
  });

  describe('renderSection', () => {
    it('should render to a named section', async () => {
      root.innerHTML = '<header>Header</header><div data-section="content">Old</div>';
      await view.renderSection('content', '<p>New content</p>');
      const section = root.querySelector('[data-section="content"]');
      expect(section?.innerHTML).toBe('<p>New content</p>');
    });

    it('should throw for non-existent section', async () => {
      root.innerHTML = '<div>No sections here</div>';
      await expect(view.renderSection('missing', 'html')).rejects.toThrow(
        'Section "missing" not found'
      );
    });

    it('should preserve other content when updating a section', async () => {
      root.innerHTML = '<header>Header</header><div data-section="main">Old</div><footer>Footer</footer>';
      await view.renderSection('main', '<p>Updated</p>');
      expect(root.querySelector('header')?.textContent).toBe('Header');
      expect(root.querySelector('footer')?.textContent).toBe('Footer');
      expect(root.querySelector('[data-section="main"]')?.innerHTML).toBe('<p>Updated</p>');
    });
  });

  describe('delegate', () => {
    it('should handle delegated click events', async () => {
      await view.renderPage('<button class="btn">Click me</button>');
      const handler = vi.fn();
      view.delegate('click', '.btn', handler);

      const btn = root.querySelector('.btn') as HTMLElement;
      btn.click();
      expect(handler).toHaveBeenCalled();
    });

    it('should work after innerHTML replacement', async () => {
      const handler = vi.fn();
      view.delegate('click', '.btn', handler);

      // Replace content - delegation should still work
      await view.renderPage('<button class="btn">New button</button>');
      const btn = root.querySelector('.btn') as HTMLElement;
      btn.click();
      expect(handler).toHaveBeenCalled();
    });

    it('should not fire for non-matching selectors', async () => {
      await view.renderPage('<button class="btn">Click</button><span class="other">Other</span>');
      const handler = vi.fn();
      view.delegate('click', '.btn', handler);

      const span = root.querySelector('.other') as HTMLElement;
      span.click();
      expect(handler).not.toHaveBeenCalled();
    });

    it('should return unsubscribe function', async () => {
      await view.renderPage('<button class="btn">Click</button>');
      const handler = vi.fn();
      const unsub = view.delegate('click', '.btn', handler);

      unsub();
      const btn = root.querySelector('.btn') as HTMLElement;
      btn.click();
      expect(handler).not.toHaveBeenCalled();
    });

    it('should support multiple delegated handlers for different selectors', async () => {
      await view.renderPage('<button class="a">A</button><button class="b">B</button>');
      const handlerA = vi.fn();
      const handlerB = vi.fn();
      view.delegate('click', '.a', handlerA);
      view.delegate('click', '.b', handlerB);

      (root.querySelector('.a') as HTMLElement).click();
      expect(handlerA).toHaveBeenCalled();
      expect(handlerB).not.toHaveBeenCalled();
    });

    it('should handle nested element clicks with closest matching', async () => {
      await view.renderPage('<button class="btn"><span>Inner text</span></button>');
      const handler = vi.fn();
      view.delegate('click', '.btn', handler);

      const span = root.querySelector('span') as HTMLElement;
      span.click();
      expect(handler).toHaveBeenCalled();
    });
  });

  describe('getRoot', () => {
    it('should return the root element', () => {
      expect(view.getRoot()).toBe(root);
    });
  });
});
