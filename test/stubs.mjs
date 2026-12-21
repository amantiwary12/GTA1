// Browser stand-ins so factory3d.html's script can run headless in Node (no WebGL, no DOM).
// Anything not defined here is a "deep stub": every property and call returns another stub.
const stub = () => new Proxy(function () {}, {
  get(t, k) {
    if (k === Symbol.toPrimitive) return () => 0;
    if (k === Symbol.iterator) return function* () {};
    if (k === "then") return undefined;                     // not a promise
    if (k in t) return t[k];
    return (t[k] = stub());
  },
  apply() { return stub(); },
  construct() { return stub(); },
  set(t, k, v) { t[k] = v; return true; },
});
function element(tag = "div") {
  const el = stub();
  el.tagName = tag.toUpperCase(); el.style = {}; el.children = []; el.width = 300; el.height = 150;
  el.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
  el.addEventListener = () => {}; el.removeEventListener = () => {};
  // children are tracked so that `while (el.children.length > n) el.lastChild.remove()` (the message feed) ends
  el.appendChild = c => ((c.parentNode = el), el.children.push(c), c); el.prepend = c => ((c.parentNode = el), el.children.unshift(c));
  el.remove = () => { const p = el.parentNode, i = p ? p.children.indexOf(el) : -1; if (i >= 0) p.children.splice(i, 1); el.parentNode = null; };
  el.lastChild = null; Object.defineProperty(el, "lastChild", { get: () => el.children[el.children.length - 1] ?? null });
  el.querySelector = () => element(); el.querySelectorAll = () => [];
  el.closest = () => null; el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
  el.clientWidth = 1280; el.clientHeight = 720; el.dataset = {}; el.checked = true; el.value = "";
  el.getContext = () => stub();
  return el;
}
const els = new Map();
globalThis.document = {
  getElementById: id => els.get(id) ?? (els.set(id, element()), els.get(id)),
  createElement: tag => element(tag),
  createElementNS: (ns, tag) => element(tag),
  addEventListener() {}, removeEventListener() {},
  querySelector: () => element(), querySelectorAll: () => [],
  body: element("body"), documentElement: element("html"), activeElement: null,
};
globalThis.window = globalThis;
globalThis.innerWidth = 1280; globalThis.innerHeight = 720; globalThis.devicePixelRatio = 1;
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
globalThis.cancelAnimationFrame = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
if (!globalThis.navigator) globalThis.navigator = { userAgent: "node" };
globalThis.HTMLCanvasElement = class {}; globalThis.HTMLImageElement = class {}; globalThis.ImageBitmap = class {};
// a clock we drive by hand (one 1/60 s step per frame), so movement is the same as in the browser
let fakeNow = 1000;
Object.defineProperty(globalThis, "performance", { value: { now: () => fakeNow }, configurable: true, writable: true });
globalThis.__advance = ms => (fakeNow += ms);
// no files over the network in the test: every fetch fails (the page falls back to the built-in figure)
globalThis.Request = class { constructor(url) { this.url = String(url); } };
globalThis.fetch = () => Promise.reject(new Error("no network in the test"));
// the renderer: keeps the animation loop so the test can run frames
globalThis.__makeRenderer = () => {
  const r = stub();
  r.domElement = element("canvas"); r.shadowMap = {}; r.capabilities = { getMaxAnisotropy: () => 4 };
  r.setAnimationLoop = f => (globalThis.__loop = f);
  r.render = scene => scene?.updateMatrixWorld?.();       // (like a real render: world matrices are brought up to date) r.setRenderTarget = () => {}; r.setPixelRatio = () => {}; r.setSize = () => {};
  return r;
};
