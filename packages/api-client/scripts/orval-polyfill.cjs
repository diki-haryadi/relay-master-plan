// orval 7.x uses ES2023 Array methods (toSorted/toReversed/toSpliced/with) that
// only exist on Node 20+. This monorepo's box runs Node 18 — preload polyfills
// via NODE_OPTIONS="--require ./scripts/orval-polyfill.cjs" so `pnpm gen:api` works.
// Harmless on Node 20+ (guards before defining).
const def = (name, fn) => {
  if (!Array.prototype[name]) {
    Object.defineProperty(Array.prototype, name, { configurable: true, writable: true, value: fn });
  }
};
def("toSorted", function (cmp) {
  return Array.prototype.slice.call(this).sort(cmp);
});
def("toReversed", function () {
  return Array.prototype.slice.call(this).reverse();
});
def("with", function (i, v) {
  const a = Array.prototype.slice.call(this);
  a[i < 0 ? a.length + i : i] = v;
  return a;
});
def("toSpliced", function (...args) {
  const a = Array.prototype.slice.call(this);
  a.splice(...args);
  return a;
});
