/* ==== CINE START ==== (made from tools/cine by install.mjs: don't edit it in the page)
   The camera's work on the picture: soft shadows that grow softer with distance from what casts them (PCSS), with a second, sharp shadow
   map round you; darker corners where things meet (GTAO); sunlight caught in the haze (marched through the shadow map); a glow round
   everything that shines (bloom, from a mask the materials write into the alpha channel). The scene is drawn with the very same shaders
   as on the bare screen (an "XR" target), so a graphics level can switch all this on or off without building one shader. */
const CINE = {
  // per level: ao [slices, steps], rays (steps through the haze), bloom, near [map size, half width in metres, taps], far (taps of the wide map; 0: the plain soft filter)
  LV: { ultralow: null, low: null,
    lite: { ao: [1, 3], rays: 6, bloom: 5, near: [1024, 14, 6], far: 0, every: 3 },
    medium: { ao: [1, 4], rays: 9, bloom: 5, near: [1024, 17, 9], far: 0, every: 2 },
    high: { ao: [2, 4], rays: 14, bloom: 5, near: [2048, 24, 14], far: 12, every: 1 },
    ultra: { ao: [3, 5], rays: 24, bloom: 6, near: [3072, 30, 20], far: 18, every: 1 } },
  ok: false, key: null, lv: null, w: 0, h: 0, haze: 0.5, hazeK: 0, aoK: 1, bloomK: 1, n: 0, off: false, SOFT: 0.026,
};
{
  const C = THREE.ShaderChunk, must = (key, a, b) => { if (!C[key].includes(a)) console.warn("CINE: not found in", key, a.slice(0, 50)); C[key] = C[key].replace(a, () => b); };
  // ---- what shines writes how much into the alpha channel (opaque things only; the canvas lies on black, so without the bloom nothing changes) ----
  C.emissivemap_fragment += "\n#define CINE_GLOW\n";
  C.opaque_fragment += `
#if defined( OPAQUE ) && defined( CINE_GLOW )
  { vec3 cg = totalEmissiveRadiance; gl_FragColor.a = 1.0 - clamp( max( cg.r, max( cg.g, cg.b ) ) * 0.62 - 0.05, 0.0, 0.92 ); }
#endif
`;
  must("fog_fragment", "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );", "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n#ifdef OPAQUE\n  gl_FragColor.a = mix( gl_FragColor.a, 1.0, fogFactor );\n#endif");
  // ---- percentage-closer soft shadows: how far away the thing in the way is decides how soft the edge is. shadowRadius carries both numbers: whole part = taps, the rest = softness ----
  must("shadowmap_pars_fragment", "return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );", "return step( compare, unpackRGBAToDepth( textureLod( depths, uv, 0.0 ) ) );");
  must("shadowmap_pars_fragment", "float getShadow( sampler2D shadowMap,", `vec2 cineSpot( int i, float n, float a ) { float r = sqrt( ( float( i ) + 0.5 ) / n ), t = float( i ) * 2.39996323 + a; return vec2( cos( t ), sin( t ) ) * r; }
	// how the depth changes along the surface that's shaded (so that a steep wall doesn't shade itself)
	vec2 cineSlope( vec3 c ) { vec3 x = dFdx( c ), y = dFdy( c ); float d = x.x * y.y - x.y * y.x; return abs( d ) < 1e-14 ? vec2( 0.0 ) : vec2( y.y * x.z - x.y * y.z, x.x * y.z - y.x * x.z ) / d; }
	float cinePcss( sampler2D m, vec2 size, float bias, float how, vec3 c, vec2 g ) {
		float taps = floor( how ), K = how - taps, tx = 1.0 / size.x, a = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
		g *= min( 1.0, 0.16 / ( K * max( length( g ), 1e-6 ) ) ); c.z += bias - length( g ) * tx * 0.8; float R = clamp( K * 0.03, 2.5 * tx, 13.0 * tx ), nb = 0.0, zb = 0.0; int B = int( taps * 0.7 ), N = int( taps );
		for ( int i = 0; i < 32; i ++ ) { if ( i >= B ) break; vec2 o = cineSpot( i, float( B ), a ) * R; float z = c.z + dot( o, g ), d = unpackRGBAToDepth( textureLod( m, c.xy + o, 0.0 ) ); if ( d < z ) { zb += z - d; nb += 1.0; } }
		float w = nb < 0.5 ? 0.0 : clamp( zb / nb * K, 1.25 * tx, R * 1.6 ), s = 0.0;
		if ( nb < 0.5 ) s = taps; else
		for ( int i = 0; i < 32; i ++ ) { if ( i >= N ) break; vec2 o = cineSpot( i, taps, a + 2.0 ) * w; s += step( c.z + dot( o, g ), unpackRGBAToDepth( textureLod( m, c.xy + o, 0.0 ) ) ); }
		return s / taps;
	}
	float getShadow( sampler2D shadowMap,`);
  // the sun: the sharp map where it reaches, the wide one beyond, a soft change between them
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	float cineFar( vec2 g ) {
		DirectionalLightShadow s = directionalLightShadows[ 0 ]; vec4 c = vDirectionalShadowCoord[ 0 ]; float r = 1.0;
		if ( s.shadowRadius < 2.0 ) r = getShadow( directionalShadowMap[ 0 ], s.shadowMapSize, s.shadowBias, s.shadowRadius, c );
		else if ( c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0 && c.z < 1.0 ) r = cinePcss( directionalShadowMap[ 0 ], s.shadowMapSize, s.shadowBias, s.shadowRadius, c.xyz, g );
		return r;
	}
	float cineShadow() {
		float r = 1.0; vec2 g0 = cineSlope( vDirectionalShadowCoord[ 0 ].xyz );
		#if NUM_DIR_LIGHT_SHADOWS > 1
		DirectionalLightShadow s = directionalLightShadows[ 1 ]; vec3 c = vDirectionalShadowCoord[ 1 ].xyz; vec2 g1 = cineSlope( c ), e = abs( c.xy * 2.0 - 1.0 );
		float k = s.shadowRadius < 2.0 || c.z > 1.0 || c.z < 0.0 ? 0.0 : 1.0 - smoothstep( 0.82, 0.97, max( e.x, e.y ) );
		if ( k < 1.0 ) r = cineFar( g0 );
		if ( k > 0.0 ) r = mix( r, cinePcss( directionalShadowMap[ 1 ], s.shadowMapSize, s.shadowBias, s.shadowRadius, c, g1 ), k );
		#else
		r = cineFar( g0 );
		#endif
		return r;
	}
#endif
`;
  // one sun in the light loop (the second directional light is only there for its shadow map)
  const L = C.lights_fragment_begin, a = L.indexOf("#if ( NUM_DIR_LIGHTS > 0 )"), b = L.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )");
  if (a >= 0 && b > a) C.lights_fragment_begin = L.slice(0, a) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight = directionalLights[ 0 ];
	getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= vec3( 1.34, 1.27, 1.16 );
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	if ( receiveShadow ) directLight.color *= cineShadow();
	#endif
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + L.slice(b); else console.warn("CINE: no sun in the light loop");
}
// what covers less than about two pixels isn't drawn at all, and nothing smaller than a texel of a shadow map goes into it: thousands of handles, bolts and hooves
CINE.cut = 0; CINE.fogR = 1e9; CINE.eye = new THREE.Vector3();
{
  const _s = new THREE.Sphere();
  THREE.Frustum.prototype.intersectsObject = function (o) {
    if (o.lean !== undefined) return o.lean === 1 ? this.minR !== undefined : !this.sharp;
    if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); _s.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); } else { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); }
    if (this.minR !== undefined) { if (_s.radius < this.minR || _s.radius * _s.radius < 0.0006 * CINE.eye.distanceToSquared(_s.center)) return false; } else if (CINE.cut > 0) { const d2 = CINE.eye.distanceToSquared(_s.center), f = CINE.fogR + _s.radius; if (_s.radius * _s.radius < CINE.cut * d2) return false; if (d2 > f * f && o.material?.fog !== false && !Array.isArray(o.material)) return false; }
    return this.intersectsSphere(_s);
  };
}
// the sharp shadow map round you
const sunNear = new THREE.DirectionalLight(0xffffff, 0); sunNear.castShadow = true; sunNear.shadow.mapSize.set(1024, 1024); sunNear.shadow.autoUpdate = false; sunNear.shadow.radius = 0; Object.assign(sunNear.shadow.camera, { near: 10, far: 600 }); scene.add(sunNear, sunNear.target);
CINE.sun = sunNear; renderer.domElement.style && (renderer.domElement.style.background = "#000");
CINE.use = function () {
  const key = GFX.key, L = CINE.off ? null : CINE.LV[key]; CINE.key = key; CINE.lv = L; const s = sunNear.shadow, f = sun.shadow, W = f.camera.right - f.camera.left;
  f._frustum.minR = 0.9 * W / f.mapSize.x; f.autoUpdate = false; f.needsUpdate = true; f.radius = L?.far ? L.far + 590 * CINE.SOFT / W : 1;
  if (!L) { s.radius = 0; if (s.mapSize.x !== 16) { s.mapSize.set(16, 16); s.map?.dispose(); s.map = null; s.needsUpdate = true; } return; }
  const [size, box, taps] = L.near; if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; }
  Object.assign(s.camera, { left: -box, right: box, top: box, bottom: -box }); s.camera.updateProjectionMatrix(); s.radius = taps + 590 * CINE.SOFT / (2 * box); s.normalBias = 0.35 * 2 * box / size + 0.008; s.bias = -0.00006; s._frustum.minR = box / size * 1.5; s._frustum.sharp = true; s.needsUpdate = true;
};
// before the frame is drawn: where the sharp map lies (a little ahead of the camera, moved in whole texels so that edges don't crawl), and which maps are redrawn
const _cnD = new THREE.Vector3(), _cnX = new THREE.Vector3(), _cnY = new THREE.Vector3(), _cnC = new THREE.Vector3(), _cnV = new THREE.Vector3(), _cn2 = new THREE.Vector2();
CINE.light = function () {
  if (CINE.key !== GFX.key || CINE.wasOff !== CINE.off) { CINE.wasOff = CINE.off; CINE.use(); }
  const L = CINE.lv, r = renderer.shadowMap, every = Math.max(GFX.c.every, L ? 2 : 1); r.autoUpdate = true; CINE.n++; if (CINE.n % every === 0) sun.shadow.needsUpdate = true; if (!L) return;
  if (CINE.n % L.every) return;
  const s = sunNear.shadow, box = L.near[1], t = 2 * box / L.near[0];
  _cnD.subVectors(sun.position, sun.target.position).normalize(); camera.getWorldDirection(_cnV); _cnV.y *= 0.4; _cnC.copy(camera.position).addScaledVector(_cnV, box * 0.62); _cnC.y -= 1.2;
  _cnX.set(0, 1, 0).cross(_cnD).normalize(); _cnY.copy(_cnD).cross(_cnX); const u = _cnC.dot(_cnX), v = _cnC.dot(_cnY); _cnC.addScaledVector(_cnX, Math.round(u / t) * t - u).addScaledVector(_cnY, Math.round(v / t) * t - v);
  sunNear.target.position.copy(_cnC); sunNear.position.copy(_cnC).addScaledVector(_cnD, 300); sunNear.target.updateMatrixWorld(); sunNear.updateMatrixWorld(); s.needsUpdate = true;
};
/* ---- the passes after the scene ---- */
CINE.start = function () {
  if (CINE.made) return CINE.ok; CINE.made = true; const gl = renderer.getContext?.(); if (globalThis.process?.versions?.node || !gl?.getExtension || !renderer.capabilities.isWebGL2 || !gl.getExtension("EXT_color_buffer_float")) return false;
  const T = CINE.T = {}, geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = CINE.quad = new THREE.Mesh(geo, null); quad.frustumCulled = false; CINE.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const U = CINE.U = { tC: { value: null }, tD: { value: null }, tZ: { value: null }, tA: { value: null }, tR: { value: null }, tB: { value: null }, tS: { value: null }, uPx: { value: new THREE.Vector2() }, uQx: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector4() }, uAO: { value: new THREE.Vector3() },
    uM: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uRay: { value: new THREE.Vector4() }, uK: { value: new THREE.Vector4() }, uTime: { value: 0 } };
  const head = `precision highp float; precision highp sampler2D; varying vec2 vUv; uniform sampler2D tC, tD, tZ, tA, tR, tB, tS; uniform vec2 uPx, uQx; uniform vec4 uP, uRay, uK; uniform vec3 uAO, uSun, uSunC; uniform mat4 uM, uCam; uniform float uTime;
    float Z( vec2 u ) { return textureLod( tZ, u, 0.0 ).r; }
    vec3 pos( vec2 u, float z ) { return vec3( ( u * 2.0 - 1.0 ) * uP.zw * z, - z ); }
    float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }\n`;
  const mk = (name, main) => (CINE[name] = new THREE.ShaderMaterial({ name: "cine-" + name, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.NoBlending, vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }", fragmentShader: head + main }));
  // how far away everything is, in metres, at half size
  mk("mZ", `void main() { float d = textureLod( tD, vUv, 0.0 ).x; gl_FragColor = vec4( ( uP.x * uP.y ) / ( uP.y - ( uP.y - uP.x ) * d ), 0.0, 0.0, 1.0 ); }`);
  // ground-truth ambient occlusion: the highest things on both sides of a few lines through the pixel say how much sky it sees
  mk("mA", `void main() {
    float z = Z( vUv ); if ( z > 170.0 ) { gl_FragColor = vec4( 1.0 ); return; } vec3 p = pos( vUv, z ); vec2 X = vec2( uPx.x, 0.0 ), Y = vec2( 0.0, uPx.y );
    float l = Z( vUv - X ), r = Z( vUv + X ), b = Z( vUv - Y ), t = Z( vUv + Y );
    vec3 dx = abs( r - z ) < abs( z - l ) ? pos( vUv + X, r ) - p : p - pos( vUv - X, l ), dy = abs( t - z ) < abs( z - b ) ? pos( vUv + Y, t ) - p : p - pos( vUv - Y, b );
    vec3 n = normalize( cross( dx, dy ) ), v = normalize( - p ); float R = clamp( 0.55 + z * 0.045, 0.6, 5.0 ), pr = min( R / ( 2.0 * uP.z * z ), 0.11 ), asp = uP.z / uP.w, vis = 0.0;
    ivec2 q = ivec2( gl_FragCoord.xy ) & 3; float n1 = float( ( ( ( q.x + q.y ) & 3 ) << 2 ) + ( q.x & 3 ) ) / 16.0, n2 = float( ( q.y - q.x ) & 3 ) / 4.0; int S = int( uAO.x ), M = int( uAO.y );
    for ( int s = 0; s < 4; s ++ ) { if ( s >= S ) break;
      float f = ( float( s ) + n1 ) * 3.14159265 / uAO.x; vec2 om = vec2( cos( f ), sin( f ) ); vec3 d = vec3( om, 0.0 ), od = d - dot( d, v ) * v, ax = normalize( cross( od, v ) ), pn = n - ax * dot( n, ax );
      float pl = max( length( pn ), 1e-4 ), cn = clamp( dot( pn, v ) / pl, 0.0, 1.0 ), g = sign( dot( od, pn ) ) * acos( cn ); vec2 lo = vec2( cos( g + 1.5707963 ), cos( g - 1.5707963 ) ), h = lo;
      for ( int j = 0; j < 6; j ++ ) { if ( j >= M ) break;
        float k = ( float( j ) + n2 ) / uAO.y; vec2 o = om * vec2( 1.0, asp ) * ( k * k * pr + uPx.x * 1.4 ), ua = vUv + o, ub = vUv - o; vec3 da = pos( ua, Z( ua ) ) - p, db = pos( ub, Z( ub ) ) - p; float la = length( da ), lb = length( db );
        h = max( h, mix( lo, vec2( dot( da, v ) / la, dot( db, v ) / lb ), clamp( vec2( 1.6 ) - vec2( la, lb ) / R * 1.6, 0.0, 1.0 ) ) ); }
      float h0 = - acos( clamp( h.y, - 1.0, 1.0 ) ), h1 = acos( clamp( h.x, - 1.0, 1.0 ) ), sg = sin( g );
      vis += pl * ( 2.0 * cn + 2.0 * ( h0 + h1 ) * sg - cos( 2.0 * h0 - g ) - cos( 2.0 * h1 - g ) ) * 0.25; }
    gl_FragColor = vec4( mix( pow( clamp( vis / uAO.x, 0.0, 1.0 ), uAO.z ), 1.0, smoothstep( 90.0, 170.0, z ) ) ); }`);
  // the 4 x 4 pattern of the two passes blurred away, but never across an edge
  const blur = src => `void main() { float z = Z( vUv ), s = 0.0, w = 0.0; vec4 n = vec4( Z( vUv + vec2( uQx.x, 0.0 ) ) - z, z - Z( vUv - vec2( uQx.x, 0.0 ) ), Z( vUv + vec2( 0.0, uQx.y ) ) - z, z - Z( vUv - vec2( 0.0, uQx.y ) ) ); vec2 g = vec2( abs( n.x ) < abs( n.y ) ? n.x : n.y, abs( n.z ) < abs( n.w ) ? n.z : n.w ); for ( int y = - 2; y < 2; y ++ ) for ( int x = - 2; x < 2; x ++ ) { vec2 u = vUv + ( vec2( x, y ) + 0.5 ) * uQx; float k = 1.0 / ( 0.02 + abs( Z( u ) - z - dot( vec2( x, y ) + 0.5, g ) ) / ( 0.06 * z + 0.1 ) ); s += textureLod( ${src}, u, 0.0 ).r * k; w += k; } gl_FragColor = vec4( s / w ); }`;
  mk("mAb", blur("tA")); mk("mRb", blur("tR"));
  // the haze: from the camera to what the pixel shows, in steps, asking the sun's shadow map each time whether light gets there
  mk("mR", `float open( vec3 c ) { if ( c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 ) return 1.0; return step( c.z - 0.0012, dot( textureLod( tS, c.xy, 0.0 ), vec4( 255.0 / 256.0 / 16777216.0, 255.0 / 256.0 / 65536.0, 255.0 / 256.0 / 256.0, 255.0 / 256.0 ) ) ); }
    void main() { float z = min( Z( vUv ), 4000.0 ); vec3 v = pos( vUv, 1.0 ); float il = length( v ), far = min( z * il, uRay.y ); vec3 d = mat3( uCam ) * ( v / il ), c0 = uCam[ 3 ].xyz; int N = int( uRay.x ); ivec2 q = ivec2( gl_FragCoord.xy ) & 3; float j0 = float( ( ( ( q.x + q.y ) & 3 ) << 2 ) + ( q.x & 3 ) ) / 16.0 + ign( gl_FragCoord.xy ) / 16.0, s = 0.0;
      vec3 a = ( uM * vec4( c0, 1.0 ) ).xyz, b = ( uM * vec4( c0 + d * far, 1.0 ) ).xyz; float st = far / uRay.x;
      for ( int i = 0; i < 32; i ++ ) { if ( i >= N ) break; float k = ( float( i ) + j0 ) / uRay.x, t = k * far, y = c0.y + d.y * t - uRay.z; s += open( mix( a, b, k ) ) * exp( - max( y, 0.0 ) / 34.0 ) * ( 1.0 - smoothstep( uRay.y * 0.6, uRay.y, t ) ) * st; }
      float m = dot( d, uSun ), g = 0.72, ph = 0.1 + 0.55 * ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * m, 1.5 ) * 0.25; gl_FragColor = vec4( 1.0 - exp( - s * uRay.w * ph ) ); }`);
  // bloom: what shines (the mask) and the very brightest spots, halved again and again and added back up
  mk("mB0", `vec3 one( vec2 u ) { vec4 c = textureLod( tC, u, 0.0 ); if ( any( isnan( c ) ) || any( isinf( c ) ) ) return vec3( 0.0 ); float m = 1.0 - c.a, l = max( c.r, max( c.g, c.b ) ); return c.rgb * c.rgb * ( m * 1.25 + smoothstep( 0.9, 1.0, l ) * 0.16 ); }
    void main() { gl_FragColor = vec4( ( one( vUv + uQx * vec2( 0.5, 0.5 ) ) + one( vUv + uQx * vec2( - 0.5, 0.5 ) ) + one( vUv + uQx * vec2( 0.5, - 0.5 ) ) + one( vUv - uQx * 0.5 ) ) * 0.25, 1.0 ); }`);
  mk("mBd", `void main() { vec3 c = textureLod( tC, vUv, 0.0 ).rgb * 4.0; c += textureLod( tC, vUv + uQx, 0.0 ).rgb + textureLod( tC, vUv - uQx, 0.0 ).rgb + textureLod( tC, vUv + uQx * vec2( 1.0, - 1.0 ), 0.0 ).rgb + textureLod( tC, vUv + uQx * vec2( - 1.0, 1.0 ), 0.0 ).rgb; gl_FragColor = vec4( c / 8.0, 1.0 ); }`);
  mk("mBu", `void main() { vec2 q = uQx; vec3 c = ( textureLod( tB, vUv + q, 0.0 ).rgb + textureLod( tB, vUv - q, 0.0 ).rgb + textureLod( tB, vUv + q * vec2( 1.0, - 1.0 ), 0.0 ).rgb + textureLod( tB, vUv + q * vec2( - 1.0, 1.0 ), 0.0 ).rgb ) * 2.0
      + textureLod( tB, vUv + vec2( 2.0 * q.x, 0.0 ), 0.0 ).rgb + textureLod( tB, vUv - vec2( 2.0 * q.x, 0.0 ), 0.0 ).rgb + textureLod( tB, vUv + vec2( 0.0, 2.0 * q.y ), 0.0 ).rgb + textureLod( tB, vUv - vec2( 0.0, 2.0 * q.y ), 0.0 ).rgb; gl_FragColor = vec4( textureLod( tC, vUv, 0.0 ).rgb + c / 12.0 * 0.86, 1.0 ); }`);
  // all of it together
  mk("mF", `vec2 W; float up( sampler2D t, vec2 px, float z, float e ) { vec2 g = W / px - 0.5, f = fract( g ), b = ( floor( g ) + 0.5 ) * px; float s = 0.0, w = 0.0; for ( int i = 0; i < 4; i ++ ) { vec2 o = vec2( i & 1, i >> 1 ), u = b + o * px, m = mix( 1.0 - f, f, o ); float k = ( m.x * m.y + 0.001 ) / ( 0.01 + abs( Z( u ) - z ) / ( e * z + 0.05 ) ); s += textureLod( t, u, 0.0 ).r * k; w += k; } return s / w; }
    void main() { W = vUv; vec2 e2 = vUv * 2.0 - 1.0; float r2 = dot( e2, e2 ); if ( uK.w > 0.0 ) W = e2 * ( 1.0 + 0.02 * uK.w * r2 ) / ( 1.0 + 0.04 * uK.w ) * 0.5 + 0.5;      // (the body camera's bent lens)
      vec4 q = textureLod( tC, W, 0.0 ); vec3 c = q.rgb; { if ( uK.w > 0.0 ) { vec2 o = e2 * r2 * 0.0005 * uK.w; c.r = textureLod( tC, W + o, 0.0 ).r; c.b = textureLod( tC, W - o, 0.0 ).b; } vec2 px = 1.0 / vec2( textureSize( tC, 0 ) ); vec3 n1 = textureLod( tC, W + vec2( px.x, 0.0 ), 0.0 ).rgb, n2 = textureLod( tC, W - vec2( px.x, 0.0 ), 0.0 ).rgb, n3 = textureLod( tC, W + vec2( 0.0, px.y ), 0.0 ).rgb, n4 = textureLod( tC, W - vec2( 0.0, px.y ), 0.0 ).rgb; c = clamp( c + ( c - ( n1 + n2 + n3 + n4 ) * 0.25 ) * ( 0.55 + 0.35 * uK.w ), min( c, min( min( n1, n2 ), min( n3, n4 ) ) ), max( c, max( max( n1, n2 ), max( n3, n4 ) ) ) ); } /* (crisp: against the scaling to the screen and the bending) */ float d = textureLod( tD, W, 0.0 ).x, z = ( uP.x * uP.y ) / ( uP.y - ( uP.y - uP.x ) * d );
      if ( z > uP.y * 0.97 ) { vec2 h = 1.0 / vec2( textureSize( tC, 0 ) ); float n = 1.0; for ( int i = 0; i < 16; i ++ ) { if ( i == 5 ) continue; vec2 u = W + h * vec2( i % 4 - 1, i / 4 - 1 ); float e = step( d - 0.00002, textureLod( tD, u, 0.0 ).x ); c += textureLod( tC, u, 0.0 ).rgb * e; n += e; } c /= n; }      // (the clouds' pattern of 4 × 4 dots, averaged away)
      if ( uK.x > 0.0 && z < 170.0 ) { float a = up( tA, uPx, z, 0.06 ), l = dot( c, vec3( 0.3, 0.6, 0.1 ) ); a = mix( 1.0, a, uK.x * q.a * ( 1.0 - 0.55 * l * l ) ); c *= mix( vec3( a ), vec3( 1.0 ), c * 0.3 ); }
      if ( uK.y > 0.0 ) { vec3 r = uSunC * up( tR, uQx, min( z, 4000.0 ), 0.25 ) * uK.y; c = c + r * ( 1.0 - c * 0.75 ); }
      if ( uK.z > 0.0 ) { vec3 b = sqrt( max( textureLod( tB, W, 0.0 ).rgb * uK.z, 0.0 ) ); b = b * b / ( b + 0.12 ); c = c + b * ( 1.0 - c * 0.6 ); }
      gl_FragColor = vec4( c + ( ign( gl_FragCoord.xy + 7.0 ) - 0.5 ) / 255.0, 1.0 ); }`);
  return (CINE.ok = true);
};
CINE.size = function (w, h) {
  const T = CINE.T, aa = GFX.c.aa ? 4 : 0; if (CINE.w === w && CINE.h === h && CINE.aa === aa) return; CINE.w = w; CINE.h = h;
  const t = (k, W, H, o) => { if (T[k]) { T[k].setSize(W, H); return; } T[k] = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: false, ...o }); };
  if (T.rt && CINE.aa !== aa) { T.rt.depthTexture.dispose(); T.rt.dispose(); T.rt = null; } CINE.aa = aa;
  if (!T.rt) { const rt = T.rt = new THREE.WebGLRenderTarget(w, h, { samples: aa, depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.LinearFilter }); rt.isXRRenderTarget = true; rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.internalFormat = "RGBA8"; rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter; } else T.rt.setSize(w, h);
  const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), N = THREE.NearestFilter, L = THREE.LinearFilter;
  t("z", w2, h2, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: N, magFilter: N }); for (const k of ["a", "ab"]) t(k, w2, h2, { format: THREE.RedFormat, minFilter: N, magFilter: N }); for (const k of ["r", "rb"]) t(k, w4, h4, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: N, magFilter: N });
  for (let i = 0; i < 6; i++) { const W = Math.max(2, w >> (i + 1)), H = Math.max(2, h >> (i + 1)); t("d" + i, W, H, { type: THREE.HalfFloatType, minFilter: L, magFilter: L }); if (i < 5) t("u" + i, W, H, { type: THREE.HalfFloatType, minFilter: L, magFilter: L }); }
};
// draws the frame: the scene, then the passes this level has
CINE.render = function () { try { AQUA.update(); } catch (e) { CINE.oops ??= console.warn("AQUA:", e) ?? 1; } try { CINE.draw(); } finally { scene.matrixWorldAutoUpdate = true; } };
CINE.draw = function () {
  const L = CINE.lv, R = renderer; R.getDrawingBufferSize(_cn2); CINE.eye.copy(camera.position); const px = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, Math.min(_cn2.y, 1100)) * (GFX.c.near < 60 ? 1.25 : GFX.c.near > 120 ? 0.7 : 1); CINE.cut = px * px; CINE.fogR = scene.fog.far + 40;
  if (!L || !camera.isPerspectiveCamera || !(CINE.made ? CINE.ok : CINE.start())) { try { R.render(scene, camera); } finally { CINE.cut = 0; } return; }
  CINE.size(_cn2.x, _cn2.y); const T = CINE.T, U = CINE.U, w = CINE.w, h = CINE.h;
  R.setRenderTarget(T.rt); try { R.render(scene, camera); } finally { CINE.cut = 0; }
  const ac = R.autoClear, pass = (m, t) => { CINE.quad.material = m; R.setRenderTarget(t); R.render(CINE.quad, CINE.cam); }; R.autoClear = false;
  try {
    const P0 = camera.projectionMatrix.elements; U.uP.value.set(camera.near, camera.far, 1 / P0[0], 1 / P0[5]); U.tC.value = T.rt.texture; U.tD.value = T.rt.depthTexture; U.tZ.value = T.z.texture; U.uPx.value.set(1 / T.z.width, 1 / T.z.height); U.uQx.value.copy(U.uPx.value);
    pass(CINE.mZ, T.z);
    const ao = CINE.aoK; if (ao > 0) { U.uAO.value.set(L.ao[0], L.ao[1], 1.35); pass(CINE.mA, T.a); U.tA.value = T.a.texture; pass(CINE.mAb, T.ab); }
    // the haze, as strong as the sun, and only where there is a sun
    _cnD.subVectors(sun.position, sun.target.position).normalize(); const day = Math.min(1, sun.intensity / 1.5), low = 1 - Math.min(1, Math.max(0, (_cnD.y - 0.25) / 0.6)), k = CINE.haze * day * (0.55 + 0.75 * low), rays = k > 0.02 && sun.shadow.map; CINE.hazeK = rays ? k : 0;
    if (rays) { U.tS.value = sun.shadow.map.texture; U.uM.value.copy(sun.shadow.matrix); U.uCam.value.copy(camera.matrixWorld); U.uSun.value.copy(_cnD); U.uSunC.value.copy(sun.color).multiplyScalar(0.95); U.uRay.value.set(L.rays, 115, camera.position.y - 3, 0.03 * k); U.uQx.value.set(1 / T.r.width, 1 / T.r.height); pass(CINE.mR, T.r); U.tR.value = T.r.texture; pass(CINE.mRb, T.rb); }
    const bl = CINE.bloomK * (1.15 - 0.45 * day), n = L.bloom; if (bl > 0) { U.uQx.value.set(1 / T.d0.width, 1 / T.d0.height); pass(CINE.mB0, T.d0);
      for (let i = 1; i < n; i++) { const a = T["d" + (i - 1)]; U.tC.value = a.texture; U.uQx.value.set(0.5 / T["d" + i].width, 0.5 / T["d" + i].height); pass(CINE.mBd, T["d" + i]); }
      let b = T["d" + (n - 1)]; for (let i = n - 2; i >= 0; i--) { U.tC.value = T["d" + i].texture; U.tB.value = b.texture; U.uQx.value.set(0.5 / b.width, 0.5 / b.height); pass(CINE.mBu, T["u" + i]); b = T["u" + i]; } U.tB.value = b.texture; }
    U.tC.value = T.rt.texture; U.tA.value = T.ab.texture; U.tR.value = T.rb.texture; U.uQx.value.set(1 / T.r.width, 1 / T.r.height); U.uK.value.set(ao, rays ? 1 : 0, Math.max(0, bl) * 0.5, globalThis.__fpv?.k ?? 0); pass(CINE.mF, null);
  } finally { R.autoClear = ac; R.setRenderTarget(null); }
};
/* ==== CINE END ==== */
