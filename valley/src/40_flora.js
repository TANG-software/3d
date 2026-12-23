// ── 40_flora — trees, ferns, grass, rocks ───────────────────────────────────
// Species are built from primitives, painted with the runtime textures, and
// drawn as InstancedMeshes.
//
// Two tricks carry the look:
//   * conifer tiers are cones wearing a ragged needle texture (alphaTest), so
//     the silhouette is feathered instead of a clean cone edge;
//   * broadleaf crowns are crossed alpha-tested leaf cards.
//
// Every species is split into TWO geometries — `bark` and `foliage` — because
// they need different materials (an alpha-tested needle texture would eat the
// trunk). Both are instanced with the same transform list.
//
// Owner: flora. New species go here and are registered in buildFlora().

// ── Geometry helpers ────────────────────────────────────────────────────────

function prep(geo, uvScale) {
	const g = geo.index ? geo.toNonIndexed() : geo;
	if (uvScale && g.attributes.uv) {
		const u = g.attributes.uv;
		for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * uvScale, u.getY(i) * uvScale);
	}
	if (!g.attributes.uv) {
		const n = g.attributes.position.count;
		g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
	}
	return g;
}

function mergeList(list) {
	let total = 0;
	for (const g of list) total += g.attributes.position.count;
	const hasColor = !!list[0].attributes.color;
	const pos = new Float32Array(total * 3);
	const nor = new Float32Array(total * 3);
	const uv = new Float32Array(total * 2);
	const col = hasColor ? new Float32Array(total * 3) : null;
	let o = 0;
	for (const g of list) {
		pos.set(g.attributes.position.array, o * 3);
		nor.set(g.attributes.normal.array, o * 3);
		uv.set(g.attributes.uv.array, o * 2);
		if (col) col.set(g.attributes.color.array, o * 3);
		o += g.attributes.position.count;
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
	out.computeBoundingSphere();
	return out;
}

const MOSS_TINT = C(0x4a5f30);

/** Vertex-colour a trunk so moss creeps up from the ground. */
function tintByHeight(geo, moss) {
	const p = geo.attributes.position;
	const col = new Float32Array(p.count * 3);
	let minY = Infinity, maxY = -Infinity;
	for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
	const span = Math.max(0.001, maxY - minY);
	for (let i = 0; i < p.count; i++) {
		const t = (p.getY(i) - minY) / span;
		const m = (1 - smoothstep(0.05, 0.55, t)) * 0.85;
		col[i * 3] = (1 - m) + moss.r * m;
		col[i * 3 + 1] = (1 - m) + moss.g * m;
		col[i * 3 + 2] = (1 - m) + moss.b * m;
	}
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	return geo;
}

function flatTint(geo, shade) {
	const p = geo.attributes.position;
	const col = new Float32Array(p.count * 3);
	for (let i = 0; i < p.count; i++) { col[i * 3] = shade; col[i * 3 + 1] = shade; col[i * 3 + 2] = shade; }
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	return geo;
}

// ── Species: each returns { bark, foliage } ─────────────────────────────────

/** Spruce: tall, narrow, ragged tiers over a bare mossy trunk. */
function buildSpruce(rng, detail) {
	const H = 16 + rng() * 8;
	const trunkH = H * 0.95;
	const trunk = new THREE.CylinderGeometry(0.13, 0.44, trunkH, detail ? 8 : 5, 1, true);
	trunk.translate(0, trunkH / 2, 0);
	const bark = tintByHeight(prep(trunk, 3), MOSS_TINT);

	const tiers = [];
	const count = detail ? 12 : 6;
	for (let i = 0; i < count; i++) {
		const t = i / (count - 1);
		const y = H * 0.10 + t * H * 0.86;
		const r = ((1 - t) * 2.9 + 0.45) * (0.85 + rng() * 0.32);
		const hh = H * 0.15 * (1 - t * 0.28) * (0.9 + rng() * 0.3);
		const cone = new THREE.ConeGeometry(r, hh, detail ? 9 : 6, 1, false);
		cone.translate((rng() - 0.5) * 0.4, y + hh * 0.2, (rng() - 0.5) * 0.4);
		tiers.push(flatTint(prep(cone, 1), 0.8 + rng() * 0.45));
	}
	return { bark: bark, foliage: mergeList(tiers) };
}

/** Pine: long bare trunk, crown of flat tiers at the very top. */
function buildPine(rng) {
	const H = 19 + rng() * 8;
	const trunkH = H * 0.8;
	const trunk = new THREE.CylinderGeometry(0.15, 0.48, trunkH, 7, 1, true);
	trunk.translate(0, trunkH / 2, 0);
	const bark = tintByHeight(prep(trunk, 4), MOSS_TINT);

	const tiers = [];
	for (let i = 0; i < 6; i++) {
		const t = i / 5;
		const y = H * 0.6 + t * H * 0.34;
		const r = (1 - t) * 2.3 + 0.5;
		const cone = new THREE.ConeGeometry(r, H * 0.11, 8, 1, false);
		cone.translate((rng() - 0.5) * 0.5, y, (rng() - 0.5) * 0.5);
		tiers.push(flatTint(prep(cone, 1), 0.85 + rng() * 0.35));
	}
	return { bark: bark, foliage: mergeList(tiers) };
}

/** Broadleaf (oak, birch): trunk and branches, plus crossed leaf cards. */
function buildBroadleaf(rng, detail, leafSize, height) {
	const H = height;
	const trunkH = H * 0.55;
	const trunk = new THREE.CylinderGeometry(0.22, 0.55, trunkH, 7, 1, true);
	trunk.translate(0, trunkH / 2, 0);
	const barkParts = [tintByHeight(prep(trunk, 3), MOSS_TINT)];

	for (let i = 0; i < (detail ? 5 : 2); i++) {
		const a = (i / 5) * Math.PI * 2 + rng();
		const len = H * (0.22 + rng() * 0.16);
		const br = new THREE.CylinderGeometry(0.04, 0.13, len, 4, 1, true);
		br.translate(0, len / 2, 0);
		br.rotateZ(0.55 + rng() * 0.3);
		br.rotateY(a);
		br.translate(0, trunkH * (0.75 + rng() * 0.2), 0);
		barkParts.push(tintByHeight(prep(br, 1), MOSS_TINT));
	}

	const cards = [];
	const clusters = detail ? 9 : 4;
	for (let i = 0; i < clusters; i++) {
		const a = rng() * Math.PI * 2;
		const rad = rng() * H * 0.20;
		const cy = H * (0.62 + rng() * 0.32);
		const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad;
		const s = leafSize * (0.75 + rng() * 0.6);
		for (let k = 0; k < 2; k++) {
			const card = new THREE.PlaneGeometry(s, s);
			card.rotateY(a + k * Math.PI * 0.5 + rng() * 0.6);
			card.rotateX((rng() - 0.5) * 0.6);
			card.translate(cx, cy, cz);
			cards.push(flatTint(prep(card, 1), 0.72 + rng() * 0.55));
		}
	}
	return { bark: mergeList(barkParts), foliage: mergeList(cards) };
}

/** Grass card: two crossed quads, pivot at the base. */
function grassCardGeo() {
	const parts = [];
	for (let i = 0; i < 2; i++) {
		const q = new THREE.PlaneGeometry(0.46, 0.52);
		q.translate(0, 0.26, 0);
		q.rotateY(i * Math.PI * 0.5);
		parts.push(prep(q, 1));
	}
	return mergeList(parts);
}

/** Fern card: three crossed quads wearing the frond texture. */
function fernCardGeo() {
	const parts = [];
	for (let i = 0; i < 3; i++) {
		const q = new THREE.PlaneGeometry(1.15, 1.0);
		q.translate(0, 0.42, 0);
		q.rotateY(i * Math.PI / 3);
		parts.push(prep(q, 1));
	}
	return mergeList(parts);
}

function rockGeo(rng) {
	const g = new THREE.IcosahedronGeometry(1, 1);
	const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const s = 0.75 + rng() * 0.5;
		p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.7, p.getZ(i) * s);
	}
	g.computeVertexNormals();
	return prep(g, 1);
}

// ── Materials ───────────────────────────────────────────────────────────────

function floraMaterials() {
	return {
		bark: new THREE.MeshStandardMaterial({ map: VW.tex.bark, vertexColors: true, roughness: 0.95 }),
		birch: new THREE.MeshStandardMaterial({ map: VW.tex.birch, vertexColors: true, roughness: 0.9 }),
		needle: new THREE.MeshStandardMaterial({
			map: VW.tex.needle, vertexColors: true, roughness: 0.88,
			alphaTest: 0.45, side: THREE.DoubleSide
		}),
		leaf: new THREE.MeshStandardMaterial({
			map: VW.tex.leaf, vertexColors: true, roughness: 0.85,
			alphaTest: 0.45, side: THREE.DoubleSide
		}),
		fern: new THREE.MeshStandardMaterial({
			map: VW.tex.fern, roughness: 0.9, alphaTest: 0.4, side: THREE.DoubleSide
		}),
		grass: new THREE.MeshStandardMaterial({
			map: VW.tex.grass, color: C(0xb9c9a4), roughness: 0.92, alphaTest: 0.35, side: THREE.DoubleSide
		}),
		rock: new THREE.MeshStandardMaterial({ map: VW.tex.rock, roughness: 0.92 })
	};
}

function instanced(geo, mat, mats, cast) {
	if (!mats.length) return null;
	const m = new THREE.InstancedMesh(geo, mat, mats.length);
	for (let i = 0; i < mats.length; i++) m.setMatrixAt(i, mats[i]);
	m.instanceMatrix.needsUpdate = true;
	m.castShadow = cast;
	m.receiveShadow = false;
	m.frustumCulled = false;
	return m;
}

/** Builds every plant in the world and adds the InstancedMeshes to `group`. */
function buildFlora(rng, group, view, stats) {
	const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
	const UP = new THREE.Vector3(0, 1, 0);
	const mats = floraMaterials();

	const spruceHi = buildSpruce(rng, true);
	const spruceLo = buildSpruce(rng, false);
	const pineHi = buildPine(rng);
	const birchHi = buildBroadleaf(rng, true, 2.1, 15);
	const oakHi = buildBroadleaf(rng, true, 2.6, 11);
	const broadLo = buildBroadleaf(rng, false, 2.6, 12);

	const buckets = { spruceHi: [], spruceLo: [], pine: [], birch: [], oak: [], broadLo: [] };

	function place(x, z, scale, near) {
		const y = terrainHeight(x, z);
		P.set(x, y - 0.15, z);
		Q.setFromAxisAngle(UP, rng() * Math.PI * 2);
		S.set(scale, scale * (0.94 + rng() * 0.16), scale);
		M.compose(P, Q, S);
		const r = rng();
		if (near) {
			if (r < 0.5) buckets.spruceHi.push(M.clone());
			else if (r < 0.7) buckets.pine.push(M.clone());
			else if (r < 0.87) buckets.birch.push(M.clone());
			else buckets.oak.push(M.clone());
		} else {
			if (r < 0.72) buckets.spruceLo.push(M.clone());
			else buckets.broadLo.push(M.clone());
		}
	}

	function scatterTrees(count, rMin, rMax, nearRadius) {
		let placed = 0, guard = 0;
		while (placed < count && guard < count * 14) {
			guard++;
			const a = rng() * Math.PI * 2;
			const rr = Math.sqrt(rng() * (rMax * rMax - rMin * rMin) + rMin * rMin);
			const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
			if (riverDistance(x, z) < 14) continue;
			if (Math.hypot(x - view.pos.x, z - view.pos.z) < 7) continue;
			if (terrainHeight(x, z) < 1.0) continue;
			if (1 - terrainNormal(x, z).y > 0.6) continue;
			place(x, z, 0.8 + rng() * 0.5, rr < nearRadius);
			placed++;
		}
	}

	const nearR = LITE ? 70 : 90;
	scatterTrees(LITE ? 420 : 2100, 6, 115, nearR);
	scatterTrees(LITE ? 120 : 1100, 115, 190, nearR);

	// Two meshes per species: bark, then foliage, sharing the same transforms.
	const species = [
		{ geo: spruceHi, barkMat: mats.bark, leafMat: mats.needle, list: buckets.spruceHi, cast: true },
		{ geo: spruceLo, barkMat: mats.bark, leafMat: mats.needle, list: buckets.spruceLo, cast: false },
		{ geo: pineHi, barkMat: mats.bark, leafMat: mats.needle, list: buckets.pine, cast: true },
		{ geo: birchHi, barkMat: mats.birch, leafMat: mats.leaf, list: buckets.birch, cast: true },
		{ geo: oakHi, barkMat: mats.bark, leafMat: mats.leaf, list: buckets.oak, cast: true },
		{ geo: broadLo, barkMat: mats.bark, leafMat: mats.leaf, list: buckets.broadLo, cast: false }
	];
	for (const s of species) {
		if (!s.list.length) continue;
		const b = instanced(s.geo.bark, s.barkMat, s.list, s.cast);
		if (b) group.add(b);
		const f = instanced(s.geo.foliage, s.leafMat, s.list, s.cast);
		if (f) group.add(f);
	}

	// ── Understory ─────────────────────────────────────────────────────────
	const ferns = [], grass = [], rocks = [];
	const R = 105;

	for (let i = 0; i < (LITE ? 500 : 3200); i++) {
		const x = (rng() - 0.5) * R * 2, z = (rng() - 0.5) * R * 2;
		const y = terrainHeight(x, z);
		if (y < 0.7 || riverDistance(x, z) < 7) continue;
		if (Math.hypot(x - view.pos.x, z - view.pos.z) < 2.4) continue;
		P.set(x, y - 0.03, z);
		Q.setFromAxisAngle(UP, rng() * Math.PI * 2);
		const s = 0.75 + rng() * 0.85;
		S.set(s, s * (0.85 + rng() * 0.5), s);
		M.compose(P, Q, S);
		ferns.push(M.clone());
	}

	for (let i = 0; i < (LITE ? 2200 : 16000); i++) {
		const a = rng() * Math.PI * 2;
		const rr = Math.sqrt(rng()) * 72;
		const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
		const y = terrainHeight(x, z);
		if (y < 0.6 || riverDistance(x, z) < 6) continue;
		P.set(x, y - 0.02, z);
		Q.setFromAxisAngle(UP, rng() * Math.PI * 2);
		const s = 0.75 + rng() * 0.7;
		S.set(s, s * (0.8 + rng() * 0.55), s);
		M.compose(P, Q, S);
		grass.push(M.clone());
	}

	for (let i = 0; i < (LITE ? 90 : 260); i++) {
		const x = (rng() - 0.5) * WORLD * 0.8, z = (rng() - 0.5) * WORLD * 0.8;
		const y = terrainHeight(x, z);
		if (y < WATER_Y) continue;
		const nearRiver = riverDistance(x, z) < 30;
		if (!nearRiver && rng() > 0.3) continue;
		P.set(x, y - 0.15, z);
		Q.setFromAxisAngle(UP, rng() * Math.PI * 2);
		const s = (0.4 + rng() * 1.4) * (nearRiver ? 0.55 : 1.0);
		S.set(s * (0.8 + rng() * 0.6), s * (0.5 + rng() * 0.5), s * (0.8 + rng() * 0.6));
		M.compose(P, Q, S);
		rocks.push(M.clone());
	}

	const fernM = instanced(fernCardGeo(), mats.fern, ferns, false); if (fernM) group.add(fernM);
	const grassM = instanced(grassCardGeo(), mats.grass, grass, false); if (grassM) group.add(grassM);
	const rockM = instanced(rockGeo(rng), mats.rock, rocks, true); if (rockM) group.add(rockM);

	stats.trees = buckets.spruceHi.length + buckets.spruceLo.length + buckets.pine.length
		+ buckets.birch.length + buckets.oak.length + buckets.broadLo.length;
	stats.plants = ferns.length + grass.length;
	stats.rocks = rocks.length;
	return stats;
}

VW.flora = { buildFlora, buildSpruce, buildPine, buildBroadleaf, floraMaterials, instanced };
