import type { TransitionType } from './types.js';
/**
 * Apply enter transition classes to an element.
 * Adds the enter class, forces reflow, then adds enter-active for animation.
 */
export declare function enter(el: HTMLElement, type?: TransitionType): Promise<void>;
/**
 * Apply leave transition classes to an element.
 * Adds the leave class, forces reflow, then adds leave-active for animation.
 */
export declare function leave(el: HTMLElement, type?: TransitionType): Promise<void>;
/**
 * Swap content of an element with a leave/enter transition.
 * Leaves old content, replaces innerHTML, then enters new content.
 */
export declare function swap(el: HTMLElement, newHTML: string, type?: TransitionType): Promise<void>;
