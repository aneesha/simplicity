import type { TransitionType } from './types.js';
import { swap, enter } from './transitions.js';

/**
 * View manager responsible for rendering HTML to the DOM.
 * Manages a root element, named sections for partial updates,
 * and event delegation that survives innerHTML replacements.
 */
export class View {
  private root: HTMLElement;
  private delegatedEvents: Map<string, Map<string, (e: Event) => void>> = new Map();

  constructor(root: HTMLElement) {
    this.root = root;
  }

  /** Render full page HTML to the root element with optional transition */
  async renderPage(html: string, transition: TransitionType = 'none'): Promise<void> {
    await swap(this.root, html, transition);
  }

  /** Render HTML to a named section (element with data-section attribute) */
  async renderSection(
    name: string,
    html: string,
    transition: TransitionType = 'none'
  ): Promise<void> {
    const section = this.root.querySelector(`[data-section="${name}"]`) as HTMLElement | null;
    if (!section) {
      throw new Error(`Section "${name}" not found`);
    }
    await swap(section, html, transition);
  }

  /**
   * Set up event delegation on the root element.
   * Events are delegated so they survive innerHTML replacements.
   *
   * @param eventType - DOM event type (click, submit, input, etc.)
   * @param selector - CSS selector for target elements
   * @param handler - Event handler function
   */
  delegate(eventType: string, selector: string, handler: (e: Event) => void): () => void {
    if (!this.delegatedEvents.has(eventType)) {
      this.delegatedEvents.set(eventType, new Map());

      // Add a single root listener per event type
      this.root.addEventListener(eventType, (e: Event) => {
        const handlers = this.delegatedEvents.get(eventType);
        if (!handlers) return;

        for (const [sel, fn] of handlers) {
          const target = (e.target as Element)?.closest(sel);
          if (target && this.root.contains(target)) {
            fn(e);
          }
        }
      });
    }

    this.delegatedEvents.get(eventType)!.set(selector, handler);

    // Return unsubscribe function
    return () => {
      this.delegatedEvents.get(eventType)?.delete(selector);
    };
  }

  /** Get the root element */
  getRoot(): HTMLElement {
    return this.root;
  }

  /** Apply enter transition to the root element */
  async enterTransition(transition: TransitionType = 'fade'): Promise<void> {
    await enter(this.root, transition);
  }
}
