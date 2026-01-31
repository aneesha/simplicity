import type { TransitionType } from './types.js';
/**
 * View manager responsible for rendering HTML to the DOM.
 * Manages a root element, named sections for partial updates,
 * and event delegation that survives innerHTML replacements.
 */
export declare class View {
    private root;
    private delegatedEvents;
    constructor(root: HTMLElement);
    /** Render full page HTML to the root element with optional transition */
    renderPage(html: string, transition?: TransitionType): Promise<void>;
    /** Render HTML to a named section (element with data-section attribute) */
    renderSection(name: string, html: string, transition?: TransitionType): Promise<void>;
    /**
     * Set up event delegation on the root element.
     * Events are delegated so they survive innerHTML replacements.
     *
     * @param eventType - DOM event type (click, submit, input, etc.)
     * @param selector - CSS selector for target elements
     * @param handler - Event handler function
     */
    delegate(eventType: string, selector: string, handler: (e: Event) => void): () => void;
    /** Get the root element */
    getRoot(): HTMLElement;
    /** Apply enter transition to the root element */
    enterTransition(transition?: TransitionType): Promise<void>;
}
