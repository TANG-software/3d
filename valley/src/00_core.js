// ── 00_core — shared state and helpers ──────────────────────────────────────
// Every module in src/ is concatenated into one closure by tools/build.py, so
// they can all see each other's top-level declarations. Keep this file tiny and
// stable: everything else depends on it.

const QP = new URLSearchParams(location.search);
/** `?lite=1` renders a smaller, shadowless version (used by tools/shoot.py). */
const LITE = QP.has('lite');
const SHADOWS = !LITE || QP.has('shadows');

/** Convert an sRGB hex colour to the linear space the renderer works in. */
function C(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }

function mulberry32(a) {
	return function () {
		a |= 0; a = (a + 0x6D2B79F5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function hash2(x, y) {
	let h = x * 374761393 + y * 668265263;
	h = (h ^ (h >> 13)) * 1274126177;
	return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function smoothstep(a, b, x) {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
}

function vnoise(x, y) {
	const xi = Math.floor(x), yi = Math.floor(y);
	const xf = x - xi, yf = y - yi;
	const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
	const a = hash2(xi, yi), b = hash2(xi + 1, yi);
	const c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
	return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, y, oct) {
	let s = 0, a = 0.5, f = 1, n = 0;
	for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; }
	return s / n;
}

/** Shared registry — how the modules talk to each other without imports. */
const VW = { version: 2 };
