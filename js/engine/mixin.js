// PARAXITICAL — big classes are written in several files, one per feature (js/battle/*.js for Battle, js/ui/*.js for
// UI). Each feature file holds a plain class of methods; mixin() copies those methods (getters included) onto the
// main class, so `this` inside them is the battle or the UI as usual.
export function mixin(target, ...sources) {
  for (const src of sources) {
    for (const key of Object.getOwnPropertyNames(src.prototype)) {
      if (key === 'constructor') continue;
      if (Object.prototype.hasOwnProperty.call(target.prototype, key)) throw new Error(`mixin: ${target.name}.${key} is defined twice`);
      Object.defineProperty(target.prototype, key, Object.getOwnPropertyDescriptor(src.prototype, key));
    }
  }
  return target;
}
