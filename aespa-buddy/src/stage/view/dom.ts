/** Small helpers shared by the parts of the stage page. */

export const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Whether the viewer asked for reduced motion. */
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Make an element with a class and what goes in it. */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

/** Show an element until its own animation ends. */
export function showOnce(parent: HTMLElement, node: HTMLElement, done?: () => void): void {
  node.addEventListener("animationend", (event) => {
    // The animations of what is inside it end too, and bubble.
    if (event.target === node) {
      node.remove();
      done?.();
    }
  });
  parent.append(node);
}
