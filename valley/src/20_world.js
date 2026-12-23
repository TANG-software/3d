// ── 20_world — the land: river valley, terrain mesh, water ──────────────────
// Everything here is a pure function of (x, z) plus the seed, so the flora and
// the player can ask for ground height anywhere without a raycast.
//
// Owner: world. Change the shape of the land in terrainHeight(); change what it
// looks like in buildTerrain()'s splat weights.

const WATER_Y = -0.55;
const WORLD = 420;

/** Centre line of the river at a given z — two sines, so it meanders. */
function riverCenterX(z) {
	return Math.sin(z * 0.017) * 30 + Math.sin(z * 0.0065 + 1.9) * 14;
}

function riverDistance(x, z) { return Math.abs(x - riverCenterX(z)); }

/** Ground height in metres. Floodplain first, then the channel cut into it. */
function terrainHeight(x, z) {
	let h = 4.5 + fbm(x * 0.0055 + 11, z * 0.0055 + 7, 4) * 28
		+ fbm(x * 0.021, z * 0.021, 3) * 3.0
		+ fbm(x * 0.09, z * 0.09, 2) * 0.45;
	const d = riverDistance(x, z);
	const flood = smoothstep(20, 4, d);
	h = h + (0.35 - h) * flood * 0.95;
	const channel = smoothstep(9, 2, d);
	h = h + (-2.5 - h) * channel * 0.97;
	return h;
}

function terrainNormal(x, z) {
	const e = 0.9;
	const n = new THREE.Vector3(
		terrainHeight(x - e, z) - terrainHeight(x + e, z), 2 * e,
		terrainHeight(x, z - e) - terrainHeight(x, z + e));
	return n.normalize();
}

/**
 * Terrain mesh. Vertex colours are a splat weight (grass, gravel, rock) and the
 * shader mixes three tiled textures by those weights, so the same mesh gets
 * forest floor, river pebbles and bare rock without a texture atlas.
 */
function buildTerrain() {
	const seg = LITE ? 110 : 300;
	const geo = new THREE.PlaneGeometry(WORLD, WORLD, seg, seg);
	geo.rotateX(-Math.PI / 2);
	const pos = geo.attributes.position;
	const colors = new Float32Array(pos.count * 3);

	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i), z = pos.getZ(i);
		const y = terrainHeight(x, z);
		pos.setY(i, y);

		const slope = 1 - terrainNormal(x, z).y;
		const flood = smoothstep(20, 4, riverDistance(x, z));

		let gGravel = Math.min(1, flood * 1.15) * smoothstep(1.8, 0.3, y);
		const gRock = smoothstep(0.28, 0.62, slope);
		gGravel = Math.min(1, gGravel + smoothstep(0.9, -0.3, y) * 0.6);
		const gGrass = Math.max(0, 1 - gGravel - gRock);

		const tot = gGrass + gGravel + gRock;
		colors[i * 3] = gGrass / tot;
		colors[i * 3 + 1] = gGravel / tot;
		colors[i * 3 + 2] = gRock / tot;
	}
	// A dedicated attribute, not vertex colours: three multiplies vertex colours
	// into diffuseColor *after* the map chunk, which would tint the ground with
	// the weights themselves.
	geo.setAttribute('splat', new THREE.BufferAttribute(colors, 3));
	geo.computeVertexNormals();

	const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.0 });
	mat.onBeforeCompile = function (shader) {
		shader.uniforms.uGrass = { value: VW.tex.ground };
		shader.uniforms.uGravel = { value: VW.tex.gravel };
		shader.uniforms.uRock = { value: VW.tex.rock };
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec3 splat; varying vec3 vWPos; varying vec3 vSplat;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz; vSplat = splat;');
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>
				uniform sampler2D uGrass; uniform sampler2D uGravel; uniform sampler2D uRock;
				varying vec3 vWPos; varying vec3 vSplat;`)
			.replace('#include <map_fragment>', `
				vec3 tGrass = texture2D(uGrass, vWPos.xz * 0.075).rgb;
				vec3 tGrass2 = texture2D(uGrass, vWPos.xz * 0.021).rgb;
				tGrass = mix(tGrass, tGrass2, 0.45);
				vec3 tGravel = texture2D(uGravel, vWPos.xz * 0.18).rgb;
				vec3 tRock = texture2D(uRock, vWPos.xz * 0.10).rgb;
				vec3 tex = tGrass * vSplat.r + tGravel * vSplat.g + tRock * vSplat.b;
				diffuseColor.rgb *= tex * 1.55;
			`);
	};
	const mesh = new THREE.Mesh(geo, mat);
	mesh.receiveShadow = true;
	return mesh;
}

/** Clear, shallow river water with a ripple bump. */
function buildWater() {
	const geo = new THREE.PlaneGeometry(WORLD, WORLD, 1, 1);
	geo.rotateX(-Math.PI / 2);
	const mat = new THREE.MeshStandardMaterial({
		color: C(0x2d4a44), roughness: 0.07, metalness: 0.2,
		transparent: true, opacity: 0.82,
		bumpMap: VW.tex.water, bumpScale: 0.35
	});
	mat.bumpMap.repeat.set(24, 24);
	const mesh = new THREE.Mesh(geo, mat);
	mesh.position.y = WATER_Y;
	return mesh;
}

VW.world = { WATER_Y, WORLD, riverCenterX, riverDistance, terrainHeight, terrainNormal, buildTerrain, buildWater };
