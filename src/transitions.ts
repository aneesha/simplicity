import type { TransitionType } from './types.js';

const PREFIX = 'simplicity';

/**
 * Apply enter transition classes to an element.
 * Adds the enter class, forces reflow, then adds enter-active for animation.
 */
export function enter(el: HTMLElement, type: TransitionType = 'fade'): Promise<void> {
  if (type === 'none') return Promise.resolve();

  return new Promise((resolve) => {
    const enterClass = `${PREFIX}-${type}-enter`;
    const activeClass = `${PREFIX}-${type}-enter-active`;

    el.classList.add(enterClass);

    // Force reflow to ensure the initial state is applied
    void el.offsetHeight;

    el.classList.add(activeClass);
    el.classList.remove(enterClass);

    const onEnd = () => {
      el.classList.remove(activeClass);
      el.removeEventListener('transitionend', onEnd);
      resolve();
    };

    el.addEventListener('transitionend', onEnd, { once: true });

    // Fallback timeout in case transitionend doesn't fire
    setTimeout(() => {
      el.classList.remove(activeClass);
      resolve();
    }, 500);
  });
}

/**
 * Apply leave transition classes to an element.
 * Adds the leave class, forces reflow, then adds leave-active for animation.
 */
export function leave(el: HTMLElement, type: TransitionType = 'fade'): Promise<void> {
  if (type === 'none') return Promise.resolve();

  return new Promise((resolve) => {
    const leaveClass = `${PREFIX}-${type}-leave`;
    const activeClass = `${PREFIX}-${type}-leave-active`;

    el.classList.add(leaveClass);

    // Force reflow
    void el.offsetHeight;

    el.classList.add(activeClass);
    el.classList.remove(leaveClass);

    const onEnd = () => {
      el.classList.remove(activeClass);
      el.removeEventListener('transitionend', onEnd);
      resolve();
    };

    el.addEventListener('transitionend', onEnd, { once: true });

    // Fallback timeout
    setTimeout(() => {
      el.classList.remove(activeClass);
      resolve();
    }, 500);
  });
}

/**
 * Swap content of an element with a leave/enter transition.
 * Leaves old content, replaces innerHTML, then enters new content.
 */
export async function swap(
  el: HTMLElement,
  newHTML: string,
  type: TransitionType = 'fade'
): Promise<void> {
  if (type === 'none') {
    el.innerHTML = newHTML;
    return;
  }

  await leave(el, type);
  el.innerHTML = newHTML;
  await enter(el, type);
}
