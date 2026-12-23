// ── 50_scene — renderer, camera, controls, HUD, main loop ───────────────────
// The orchestrator. It owns the renderer and the scene graph and calls the
// other modules in order. Keep this file thin: new features belong in their own
// module (see COORDINATION.md), not here.
//
// Owner: scene.

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = SHADOWS;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = VW.atmosphere.buildFog();

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.08, 1500);

scene.add(VW.atmosphere.buildSky());

const lights = VW.atmosphere.buildLights();
scene.add(lights.sun);
scene.add(lights.sun.target);
scene.add(lights.hemi);
scene.add(lights.ambient);

const group = new THREE.Group();
scene.add(group);

/** Where the camera stands: on the river bank, a couple of metres up. */
function bankView() {
	const z = 58;
	const x = riverCenterX(z) - 19;
	return {
		pos: new THREE.Vector3(x, terrainHeight(x, z) + 2.4, z),
		target: new THREE.Vector3(riverCenterX(4) + 4, 2.6, 4)
	};
}

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 1.5;
controls.maxDistance = 200;
controls.maxPolarAngle = Math.PI * 0.497;

const stats = { trees: 0, plants: 0, rocks: 0 };
const hud = document.getElementById('stats');
const fpsEl = document.getElementById('fps');

function disposeGroup() {
	while (group.children.length) {
		const c = group.children[0];
		group.remove(c);
		if (c.geometry) c.geometry.dispose();
		if (c.isInstancedMesh) c.dispose();
	}
}

let view = bankView();
let seed = 20241223;

function build(newSeed) {
	disposeGroup();
	const rng = mulberry32(newSeed);
	group.add(buildTerrain());
	group.add(buildWater());
	buildFlora(rng, group, view, stats);
	if (hud) hud.textContent = stats.trees + ' trees · ' + stats.plants + ' plants · ' + stats.rocks + ' rocks';
}

document.getElementById('btn-forest').addEventListener('click', function () {
	const v = bankView();
	camera.position.copy(v.pos);
	controls.target.copy(v.target);
	controls.update();
});

document.getElementById('btn-tree').addEventListener('click', function () {
	const tx = riverCenterX(-34) - 12;
	camera.position.set(tx + 7, terrainHeight(tx, -34) + 11, -34 + 19);
	controls.target.set(tx, terrainHeight(tx, -34) + 9, -34);
	controls.update();
});

document.getElementById('btn-regen').addEventListener('click', function () {
	seed = (Math.random() * 100000) | 0;
	view = bankView();
	build(seed);
});

window.addEventListener('resize', function () {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});

camera.position.copy(view.pos);
controls.target.copy(view.target);
controls.update();
build(seed);

let frames = 0, last = performance.now(), settled = 0;
function adapt(fps) {
	if (settled || !SHADOWS) return;
	settled = 1;
	if (fps < 30) {
		renderer.shadowMap.enabled = false;
		renderer.setPixelRatio(1);
		lights.sun.castShadow = false;
	}
}

function animate() {
	requestAnimationFrame(animate);
	controls.update();
	renderer.render(scene, camera);
	frames++;
	const now = performance.now();
	if (now - last > 500) {
		const fps = Math.round(frames * 1000 / (now - last));
		if (fpsEl) fpsEl.textContent = fps + ' fps';
		adapt(fps);
		frames = 0;
		last = now;
	}
}
animate();
