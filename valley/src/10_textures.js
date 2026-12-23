// ── 10_textures — every surface in the world, painted at runtime ────────────
// No image files: each texture is drawn on a 2D canvas and wrapped in a
// CanvasTexture. That keeps the repository free of binary assets while still
// giving the forest real bark grain, needles, leaves, grass and gravel.
//
// Owner: textures. Add a new texture as a function here and expose it on
// VW.tex at the bottom of the file.

const texCache = {};

function canvasTex(key, w, h, draw) {
	if (texCache[key]) return texCache[key];
	const cv = document.createElement('canvas');
	cv.width = w; cv.height = h;
	const ctx = cv.getContext('2d');
	draw(ctx, w, h);
	const tex = new THREE.CanvasTexture(cv);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.encoding = THREE.sRGBEncoding;
	tex.anisotropy = 8;
	texCache[key] = tex;
	return tex;
}

/** Draws a blob nine times so it wraps seamlessly across tile edges. */
function wrapBlob(ctx, x, y, r, w, h, color) {
	ctx.fillStyle = color;
	for (let dx = -1; dx <= 1; dx++) {
		for (let dy = -1; dy <= 1; dy++) {
			ctx.beginPath();
			ctx.arc(x + dx * w, y + dy * h, r, 0, Math.PI * 2);
			ctx.fill();
		}
	}
}

/** Bark: vertical fibres, deep cracks, moss creeping up from the base. */
function barkTexture(mossy, light) {
	return canvasTex('bark' + (mossy ? 1 : 0) + (light ? 1 : 0), 256, 512, (ctx, w, h) => {
		const rng = mulberry32(light ? 91 : 17);
		ctx.fillStyle = light ? '#cfcdc0' : '#3a2c22';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 900; i++) {
			const x = rng() * w, y0 = rng() * h, len = 20 + rng() * 200;
			const shade = rng(), a = 0.06 + rng() * 0.22;
			ctx.strokeStyle = light
				? (shade > 0.6 ? `rgba(120,118,110,${a})` : `rgba(255,255,255,${a})`)
				: (shade > 0.55 ? `rgba(18,13,10,${a})` : `rgba(120,95,70,${a})`);
			ctx.lineWidth = 1 + rng() * 3;
			ctx.beginPath();
			ctx.moveTo(x, y0);
			ctx.bezierCurveTo(x + (rng() - 0.5) * 6, y0 + len * 0.4, x + (rng() - 0.5) * 6, y0 + len * 0.7, x + (rng() - 0.5) * 4, y0 + len);
			ctx.stroke();
		}
		for (let i = 0; i < 26; i++) {
			const x = rng() * w;
			ctx.strokeStyle = light ? 'rgba(90,88,82,0.5)' : 'rgba(10,7,5,0.55)';
			ctx.lineWidth = 1 + rng() * 2.5;
			ctx.beginPath();
			ctx.moveTo(x, 0);
			let cx = x;
			for (let y = 0; y < h; y += 18) { cx += (rng() - 0.5) * 7; ctx.lineTo(cx, y); }
			ctx.stroke();
		}
		if (mossy) {
			for (let i = 0; i < 120; i++) {
				const x = rng() * w;
				const y = h - Math.pow(rng(), 0.6) * h * 0.85;
				const r = 3 + rng() * 16;
				wrapBlob(ctx, x, y, r, w, h,
					`rgba(${70 + rng() * 40 | 0},${95 + rng() * 45 | 0},${45 + rng() * 30 | 0},${0.10 + rng() * 0.25})`);
			}
		}
		if (light) {
			for (let i = 0; i < 90; i++) {
				ctx.fillStyle = `rgba(40,38,34,${0.25 + rng() * 0.5})`;
				ctx.fillRect(rng() * w, rng() * h, 8 + rng() * 26, 2 + rng() * 4);
			}
		}
	});
}

/** Spruce needles: a solid spray with a ragged, feathered silhouette.
 *  The body is opaque on purpose — thin strokes on a transparent background
 *  average away under mipmapping and alphaTest then deletes the whole tier. */
function needleTexture() {
	return canvasTex('needle', 256, 256, (ctx, w, h) => {
		const rng = mulberry32(5);
		ctx.clearRect(0, 0, w, h);

		// Opaque body: a drooping fan that reaches the canvas edges.
		ctx.fillStyle = '#274a24';
		ctx.beginPath();
		ctx.moveTo(w * 0.5, 0);
		ctx.bezierCurveTo(w * 0.95, h * 0.15, w * 1.02, h * 0.75, w * 0.5, h * 0.98);
		ctx.bezierCurveTo(w * -0.02, h * 0.75, w * 0.05, h * 0.15, w * 0.5, 0);
		ctx.closePath();
		ctx.fill();

		// Needle detail: light and dark sprays across the body.
		for (let i = 0; i < 4200; i++) {
			const x = rng() * w;
			const y = Math.pow(rng(), 0.7) * h;
			const len = 5 + rng() * 13;
			const ang = (rng() - 0.5) * 1.4 + (x / w - 0.5) * 1.5;
			const g = 40 + rng() * 80;
			ctx.strokeStyle = `rgba(${14 + g * 0.26 | 0},${46 + g | 0},${22 + g * 0.4 | 0},${0.35 + rng() * 0.5})`;
			ctx.lineWidth = 1 + rng() * 1.6;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x + Math.cos(ang) * len * 0.6, y + Math.sin(ang) * len);
			ctx.stroke();
		}

		// Ragged edge: punch transparent bites out of the border so the
		// silhouette is not a smooth blob.
		ctx.globalCompositeOperation = 'destination-out';
		for (let i = 0; i < 900; i++) {
			const edge = rng();
			let x, y;
			if (edge < 0.5) { x = rng() * w; y = rng() < 0.5 ? rng() * h * 0.16 : h - rng() * h * 0.10; }
			else { x = rng() < 0.5 ? rng() * w * 0.16 : w - rng() * w * 0.16; y = rng() * h; }
			ctx.beginPath();
			ctx.arc(x, y, 2 + rng() * 9, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalCompositeOperation = 'source-over';
	});
}

/** Broadleaf cluster: a solid leafy mass with ragged edges. */
function leafTexture() {
	return canvasTex('leaf', 256, 256, (ctx, w, h) => {
		const rng = mulberry32(11);
		ctx.clearRect(0, 0, w, h);

		// Body: an irregular blob, opaque.
		ctx.fillStyle = '#2f5222';
		ctx.beginPath();
		for (let i = 0; i <= 40; i++) {
			const a = (i / 40) * Math.PI * 2;
			const r = w * (0.36 + vnoise(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10) * 0.12);
			const x = w / 2 + Math.cos(a) * r;
			const y = h / 2 + Math.sin(a) * r * 0.94;
			if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
		}
		ctx.closePath();
		ctx.fill();

		// Individual leaves over the body for depth.
		for (let i = 0; i < 420; i++) {
			const cx = w / 2 + (rng() - 0.5) * w * 0.86;
			const cy = h / 2 + (rng() - 0.5) * h * 0.86;
			const d = Math.hypot(cx - w / 2, cy - h / 2) / (w / 2);
			if (d > 1) continue;
			const r = 6 + rng() * 13, g = 55 + rng() * 80;
			ctx.save();
			ctx.translate(cx, cy);
			ctx.rotate(rng() * Math.PI * 2);
			ctx.fillStyle = `rgba(${18 + g * 0.3 | 0},${54 + g | 0},${24 + g * 0.4 | 0},${0.55 + rng() * 0.45})`;
			ctx.beginPath();
			ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}

		// Ragged edge.
		ctx.globalCompositeOperation = 'destination-out';
		for (let i = 0; i < 1100; i++) {
			const a = rng() * Math.PI * 2;
			const rr = w * (0.36 + rng() * 0.16);
			ctx.beginPath();
			ctx.arc(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr * 0.94, 2 + rng() * 8, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalCompositeOperation = 'source-over';
	});
}

/** A fern: several arching fronds, drawn solid with ragged tips. */
function fernTexture() {
	return canvasTex('fern', 256, 256, (ctx, w, h) => {
		const rng = mulberry32(23);
		ctx.clearRect(0, 0, w, h);
		const sx = w / 2, sy = h * 0.98;

		for (let f = 0; f < 7; f++) {
			const ang = -Math.PI / 2 + (f - 3) * 0.40;
			const len = h * (0.62 + rng() * 0.26);
			const ex = sx + Math.cos(ang) * len;
			const ey = sy + Math.sin(ang) * len;

			// Solid frond body: a tapering lens along the arc.
			ctx.beginPath();
			ctx.moveTo(sx, sy);
			ctx.quadraticCurveTo((sx + ex) / 2 + 18, (sy + ey) / 2 - 10, ex, ey);
			ctx.quadraticCurveTo((sx + ex) / 2 - 18, (sy + ey) / 2 + 10, sx, sy);
			ctx.closePath();
			ctx.fillStyle = '#2d5522';
			ctx.fill();

			// Pinnae.
			for (let i = 1; i <= 20; i++) {
				const t = i / 20;
				const px = sx + (ex - sx) * t;
				const py = sy + (ey - sy) * t - Math.sin(t * Math.PI) * 12;
				const ll = (1 - t) * 30 + 8;
				const g = 60 + rng() * 70;
				ctx.strokeStyle = `rgba(${22 + g * 0.3 | 0},${58 + g | 0},${26 + g * 0.4 | 0},${0.7 + rng() * 0.3})`;
				ctx.lineWidth = 2 + (1 - t) * 3;
				for (const sgn of [-1, 1]) {
					ctx.beginPath();
					ctx.moveTo(px, py);
					ctx.lineTo(px + sgn * ll, py + ll * 0.5);
					ctx.stroke();
				}
			}
		}

		// Ragged tips.
		ctx.globalCompositeOperation = 'destination-out';
		for (let i = 0; i < 700; i++) {
			const a = -Math.PI + rng() * Math.PI;
			const rr = h * (0.55 + rng() * 0.4);
			ctx.beginPath();
			ctx.arc(sx + Math.cos(a) * rr * 1.1, sy + Math.sin(a) * rr, 2 + rng() * 7, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalCompositeOperation = 'source-over';
	});
}

/** A grass tuft card: a solid fan of blades rising from one base. */
function grassTexture() {
	return canvasTex('grasscard', 256, 256, (ctx, w, h) => {
		const rng = mulberry32(31);
		ctx.clearRect(0, 0, w, h);

		// Solid fan from the base up, so the card never mipmaps to nothing.
		ctx.beginPath();
		ctx.moveTo(w * 0.5 - w * 0.30, h);
		ctx.quadraticCurveTo(w * 0.16, h * 0.35, w * 0.30, h * 0.06);
		ctx.quadraticCurveTo(w * 0.5, h * 0.30, w * 0.70, h * 0.04);
		ctx.quadraticCurveTo(w * 0.86, h * 0.40, w * 0.5 + w * 0.30, h);
		ctx.closePath();
		ctx.fillStyle = '#31501f';
		ctx.fill();

		// Blades.
		for (let i = 0; i < 190; i++) {
			const bx = w / 2 + (rng() - 0.5) * w * 0.5;
			const tipx = bx + (rng() - 0.5) * w * 0.85;
			const tipy = h * (0.03 + rng() * 0.55);
			const g = 55 + rng() * 75;
			ctx.strokeStyle = `rgba(${26 + g * 0.3 | 0},${60 + g | 0},${26 + g * 0.35 | 0},${0.55 + rng() * 0.45})`;
			ctx.lineWidth = 1.6 + rng() * 2.6;
			ctx.beginPath();
			ctx.moveTo(bx, h);
			ctx.quadraticCurveTo(bx + (tipx - bx) * 0.3, h * 0.5, tipx, tipy);
			ctx.stroke();
		}

		// Ragged tips.
		ctx.globalCompositeOperation = 'destination-out';
		for (let i = 0; i < 500; i++) {
			ctx.beginPath();
			ctx.arc(rng() * w, rng() * h * 0.35, 2 + rng() * 8, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalCompositeOperation = 'source-over';
	});
}

/** Forest floor: grass, moss and fallen leaves. Tileable. */
function groundTexture() {
	return canvasTex('ground', 512, 512, (ctx, w, h) => {
		const rng = mulberry32(41);
		ctx.fillStyle = '#2f4a1e';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 700; i++) {
			const g = rng();
			wrapBlob(ctx, rng() * w, rng() * h, 20 + rng() * 90, w, h, g > 0.5
				? `rgba(${52 + rng() * 30 | 0},${74 + rng() * 40 | 0},${28 + rng() * 22 | 0},0.16)`
				: `rgba(${40 + rng() * 26 | 0},${34 + rng() * 22 | 0},${18 + rng() * 14 | 0},0.20)`);
		}
		for (let i = 0; i < 5000; i++) {
			const x = rng() * w, y = rng() * h;
			const len = 4 + rng() * 13;
			const ang = -Math.PI / 2 + (rng() - 0.5) * 1.1;
			const g = 50 + rng() * 80;
			ctx.strokeStyle = `rgba(${24 + g * 0.3 | 0},${58 + g | 0},${24 + g * 0.34 | 0},${0.14 + rng() * 0.22})`;
			ctx.lineWidth = 0.9 + rng() * 1.3;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
			ctx.stroke();
		}
		for (let i = 0; i < 260; i++) {
			ctx.fillStyle = `rgba(${70 + rng() * 50 | 0},${52 + rng() * 34 | 0},${22 + rng() * 20 | 0},${0.25 + rng() * 0.4})`;
			ctx.save();
			ctx.translate(rng() * w, rng() * h);
			ctx.rotate(rng() * Math.PI);
			ctx.beginPath();
			ctx.ellipse(0, 0, 3 + rng() * 5, 1.5 + rng() * 2.5, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
	});
}

/** River gravel: pebbles of mixed size and warmth. */
function gravelTexture() {
	return canvasTex('gravel', 512, 512, (ctx, w, h) => {
		const rng = mulberry32(53);
		ctx.fillStyle = '#6f6a5f';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 2600; i++) {
			const x = rng() * w, y = rng() * h;
			const r = 1.5 + Math.pow(rng(), 2) * 11;
			const v = 90 + rng() * 110, warm = rng() * 26;
			wrapBlob(ctx, x, y, r, w, h, `rgb(${v + warm | 0},${v + warm * 0.8 | 0},${v * 0.9 | 0})`);
			ctx.fillStyle = `rgba(40,38,34,${0.15 + rng() * 0.25})`;
			ctx.beginPath();
			ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.75, 0, Math.PI * 2);
			ctx.fill();
		}
	});
}

/** Bare rock for steep faces. */
function rockTexture() {
	return canvasTex('rocktex', 256, 256, (ctx, w, h) => {
		const rng = mulberry32(67);
		ctx.fillStyle = '#585650';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 900; i++) {
			const v = 60 + rng() * 70;
			wrapBlob(ctx, rng() * w, rng() * h, 4 + rng() * 30, w, h,
				`rgba(${v | 0},${v * 0.98 | 0},${v * 0.92 | 0},${0.10 + rng() * 0.25})`);
		}
		for (let i = 0; i < 40; i++) {
			ctx.strokeStyle = `rgba(30,29,27,${0.2 + rng() * 0.4})`;
			ctx.lineWidth = 0.8 + rng() * 2;
			ctx.beginPath();
			let x = rng() * w, y = rng() * h;
			ctx.moveTo(x, y);
			for (let k = 0; k < 6; k++) { x += (rng() - 0.5) * 40; y += (rng() - 0.5) * 40; ctx.lineTo(x, y); }
			ctx.stroke();
		}
	});
}

/** Water ripple height field, used as a bump map. */
function waterTexture() {
	return canvasTex('water', 512, 512, (ctx, w, h) => {
		const rng = mulberry32(83);
		ctx.fillStyle = '#808080';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 1800; i++) {
			const v = rng() > 0.5 ? 255 : 0;
			wrapBlob(ctx, rng() * w, rng() * h, 8 + rng() * 44, w, h, `rgba(${v},${v},${v},0.045)`);
		}
	});
}

// Everything the rest of the project can ask for.
VW.tex = {
	bark: barkTexture(true, false),
	barkPine: barkTexture(false, false),
	birch: barkTexture(false, true),
	needle: needleTexture(),
	leaf: leafTexture(),
	fern: fernTexture(),
	grass: grassTexture(),
	ground: groundTexture(),
	gravel: gravelTexture(),
	rock: rockTexture(),
	water: waterTexture()
};
