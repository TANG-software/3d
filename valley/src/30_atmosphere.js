// ── 30_atmosphere — sky, sun, fog ───────────────────────────────────────────
// The photographs are bright, slightly hazy summer light with a pale horizon.
// Sun colour, fog density and exposure together set that; they are the first
// thing to touch when the scene looks washed out or muddy.
//
// Owner: atmosphere.

/** Sky dome: vertical gradient plus a sun disc and a soft glow. */
function buildSky() {
	const geo = new THREE.SphereGeometry(800, 32, 16);
	const mat = new THREE.ShaderMaterial({
		side: THREE.BackSide, depthWrite: false, fog: false,
		uniforms: {
			topColor: { value: C(0x2e69ad) },
			bottomColor: { value: C(0xcfe0e6) },
			sunDir: { value: new THREE.Vector3(0.42, 0.66, 0.62).normalize() }
		},
		vertexShader: `varying vec3 vW;
			void main(){ vW = (modelMatrix*vec4(position,1.0)).xyz;
			gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
		fragmentShader: `
			uniform vec3 topColor; uniform vec3 bottomColor; uniform vec3 sunDir;
			varying vec3 vW;
			void main(){
				vec3 d = normalize(vW);
				float h = clamp(d.y * 1.9, 0.0, 1.0);
				vec3 col = mix(bottomColor, topColor, pow(h, 0.72));
				float sun = pow(max(dot(d, sunDir), 0.0), 320.0);
				col += vec3(1.0,0.95,0.86) * sun * 2.0;
				float glow = pow(max(dot(d, sunDir), 0.0), 8.0);
				col += vec3(1.0,0.93,0.80) * glow * 0.20;
				gl_FragColor = vec4(col, 1.0);
			}`
	});
	const sky = new THREE.Mesh(geo, mat);
	sky.frustumCulled = false;
	return sky;
}

/** Sun with soft shadows, sky/ground hemisphere fill, and a touch of ambient. */
function buildLights() {
	const sun = new THREE.DirectionalLight(C(0xfff0d6), 2.1);
	sun.position.set(70, 105, 95);
	sun.castShadow = SHADOWS;
	sun.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048);
	sun.shadow.camera.near = 1;
	sun.shadow.camera.far = 400;
	sun.shadow.camera.left = -85;
	sun.shadow.camera.right = 85;
	sun.shadow.camera.top = 85;
	sun.shadow.camera.bottom = -85;
	sun.shadow.bias = -0.0008;
	sun.shadow.normalBias = 0.06;

	const hemi = new THREE.HemisphereLight(C(0xa8c8dc), C(0x3d4a24), 0.75);
	const ambient = new THREE.AmbientLight(C(0xdbe8ee), 0.18);
	return { sun: sun, hemi: hemi, ambient: ambient };
}

/** Distance haze. Denser than a field, lighter than a fog bank. */
function buildFog() {
	return new THREE.FogExp2(C(0x9fb8c4), 0.0075);
}

VW.atmosphere = { buildSky, buildLights, buildFog };
