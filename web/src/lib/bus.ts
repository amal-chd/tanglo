import type { CustomerOrder, Review } from './types';

/** Tiny event bus so the storefront can notify the admin panel without a circular import. */
type Cust = { name: string; email: string; phone: string };
type Events = {
  order: [CustomerOrder, Cust];
  returnRequest: [{ ref: string; reason: string; country: CustomerOrder['country'] }, Cust];
  ticket: [{ id: string; subject: string; message: string }, Cust];
  review: [Review, Cust];
};
const listeners: { [K in keyof Events]?: Set<(...a: Events[K]) => void> } = {};

export function on<K extends keyof Events>(k: K, fn: (...a: Events[K]) => void) {
  const set = (listeners[k] ??= new Set() as never) as Set<(...a: Events[K]) => void>;
  set.add(fn);
  return () => set.delete(fn);
}
export function emit<K extends keyof Events>(k: K, ...a: Events[K]) {
  (listeners[k] as Set<(...a: Events[K]) => void> | undefined)?.forEach((fn) => fn(...a));
}

export const onOrderPlaced = (fn: (...a: Events['order']) => void) => on('order', fn);
export const emitOrderPlaced = (...a: Events['order']) => emit('order', ...a);
