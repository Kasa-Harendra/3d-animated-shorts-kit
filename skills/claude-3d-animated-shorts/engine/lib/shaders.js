import * as THREE from 'three';

const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise2(p);
    p = rot * p * 2.04 + vec2(13.7, 9.2);
    a *= 0.5;
  }
  return v;
}
`;

export function createAtmosphereMat({
  color = '#ffd49e',
  power = 3.2,
  intensity = 1.45,
  sunDir = new THREE.Vector3(-0.7, 0.35, 0.5).normalize()
} = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPower: { value: power },
      uIntensity: { value: intensity },
      uSunDir: { value: sunDir.clone().normalize() }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uIntensity;
      uniform vec3 uSunDir;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 v = normalize(vViewDir);
        float rim = pow(clamp(1.0 - max(dot(-n, v), 0.0), 0.0, 1.0), uPower);
        float day = smoothstep(-0.35, 0.55, dot(n, uSunDir));
        gl_FragColor = vec4(uColor * uIntensity * rim * (0.25 + 0.85 * day), rim * 0.85);
      }
    `
  });
}

export function createVortexMat({
  colDark = '#52220d',
  colMid = '#d9965b',
  colBright = '#fff0d4',
  swirlSpeed = 1.6,
  twist = 7.5,
  coreGlow = 0.25,
  side = THREE.DoubleSide
} = {}) {
  return new THREE.ShaderMaterial({
    side,
    uniforms: {
      uTime: { value: 0 },
      uColDark: { value: new THREE.Color(colDark) },
      uColMid: { value: new THREE.Color(colMid) },
      uColBright: { value: new THREE.Color(colBright) },
      uSwirlSpeed: { value: swirlSpeed },
      uTwist: { value: twist },
      uCoreGlow: { value: coreGlow }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColDark;
      uniform vec3 uColMid;
      uniform vec3 uColBright;
      uniform float uSwirlSpeed;
      uniform float uTwist;
      uniform float uCoreGlow;
      varying vec2 vUv;
      varying vec3 vPos;
      ${NOISE_GLSL}
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float ang = atan(p.y, p.x);
        float spin = ang + uTwist / (r + 0.16) - uTime * uSwirlSpeed;
        vec2 sw = vec2(cos(spin) * r * 2.6, sin(spin) * r * 2.6 + uTime * 0.35);
        float n1 = fbm(sw * 1.45);
        float n2 = fbm(sw * 3.1 - vec2(uTime * 0.5, n1 * 1.8));
        float bands = sin(r * 14.0 - uTime * 1.8 + n1 * 5.2) * 0.5 + 0.5;
        float t = clamp(n1 * 0.55 + n2 * 0.3 + bands * 0.25, 0.0, 1.0);
        vec3 col = mix(uColDark, uColMid, smoothstep(0.15, 0.62, t));
        col = mix(col, uColBright, smoothstep(0.58, 0.96, t));
        float eye = smoothstep(0.26, 0.0, r);
        col = mix(col, uColDark * 0.35 + uColBright * uCoreGlow, eye * 0.9);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

export function createOceanMat({
  deep = '#04334d',
  mid = '#0f9ec2',
  crest = '#9ff6ff',
  horizon = '#0c6b8c'
} = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deep) },
      uMid: { value: new THREE.Color(mid) },
      uCrest: { value: new THREE.Color(crest) },
      uHorizon: { value: new THREE.Color(horizon) }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vElev;
      varying float vDist;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w1 = sin(p.x * 1.1 + p.z * 0.85 + uTime * 2.1) * cos(p.z * 1.05 - p.x * 0.65 + uTime * 1.6) * 0.34;
        float w2 = sin(p.x * 2.4 - p.z * 1.8 + uTime * 3.1) * 0.16;
        float w3 = cos(p.z * 3.6 + p.x * 1.4 - uTime * 2.6) * 0.09;
        p.y += w1 + w2 + w3;
        vElev = w1 + w2 + w3;

        float dx = 1.1 * cos(p.x * 1.1 + p.z * 0.85 + uTime * 2.1) * cos(p.z * 1.05 - p.x * 0.65 + uTime * 1.6) * 0.34
                 + 2.4 * cos(p.x * 2.4 - p.z * 1.8 + uTime * 3.1) * 0.16;
        float dz = -1.05 * sin(p.x * 1.1 + p.z * 0.85 + uTime * 2.1) * sin(p.z * 1.05 - p.x * 0.65 + uTime * 1.6) * 0.34
                 - 1.8 * cos(p.x * 2.4 - p.z * 1.8 + uTime * 3.1) * 0.16;
        vec3 n = normalize(vec3(-dx, 1.0, -dz));

        vec4 wp = modelMatrix * vec4(p, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * n);
        vViewDir = normalize(cameraPosition - wp.xyz);
        vDist = length(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uCrest;
      uniform vec3 uHorizon;
      varying vec2 vUv;
      varying float vElev;
      varying float vDist;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      ${NOISE_GLSL}
      void main() {
        float r1 = fbm(vUv * 32.0 + vec2(uTime * 0.35, -uTime * 0.25));
        float r2 = fbm(vUv * 60.0 - vec2(uTime * 0.4, uTime * 0.3));
        vec3 n = normalize(vNormalW + vec3((r1 - 0.5) * 0.55, 0.0, (r2 - 0.5) * 0.55));
        vec3 v = normalize(vViewDir);
        float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        float crest = smoothstep(-0.18, 0.42, vElev + (r1 - 0.5) * 0.45);
        vec3 col = mix(uDeep, uMid, clamp(0.2 + crest * 0.82, 0.0, 1.0));
        col = mix(col, uCrest, smoothstep(0.58, 1.0, crest + fr * 0.45));
        vec3 ldir = normalize(vec3(-0.35, 0.75, 0.45));
        vec3 h = normalize(ldir + v);
        float spec = pow(max(dot(n, h), 0.0), 110.0);
        col += uCrest * spec * 0.45;
        float fog = smoothstep(5.5, 22.0, vDist);
        col = mix(col, uHorizon, fog);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

export function createCloudMat({
  baseColor = '#f4ebd9',
  shadowColor = '#7d6b58',
  rimColor = '#fff6df'
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(baseColor) },
      uShadow: { value: new THREE.Color(shadowColor) },
      uRim: { value: new THREE.Color(rimColor) },
      uSunDir: { value: new THREE.Vector3(0.25, 0.9, 0.35).normalize() },
      uFlash: { value: 0.0 },
      uFlashCol: { value: new THREE.Color('#c8a8ff') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 disp = position + normal * (
          0.16 * sin(position.x * 3.7 + position.y * 2.9) +
          0.10 * cos(position.y * 5.3 - position.z * 4.1)
        );
        vec4 wp = modelMatrix * instanceMatrix * vec4(disp, 1.0);
        #ifndef USE_INSTANCING
          wp = modelMatrix * vec4(disp, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
        #else
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #endif
        vWorldPos = wp.xyz;
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase;
      uniform vec3 uShadow;
      uniform vec3 uRim;
      uniform vec3 uSunDir;
      uniform float uFlash;
      uniform vec3 uFlashCol;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      ${NOISE_GLSL}
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(vViewDir);
        float tex = fbm(vWorldPos.xy * 0.55 + vWorldPos.yz * 0.42);
        float ndl = dot(n, normalize(uSunDir)) * 0.5 + 0.5;
        float shade = smoothstep(0.16, 0.88, ndl + (tex - 0.5) * 0.32);
        vec3 col = mix(uShadow, uBase, shade);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 2.3);
        col += uRim * rim * (0.24 + 0.42 * shade);
        col += uFlashCol * uFlash * (0.35 + 0.55 * rim);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

export function createStreakMat(color = '#ffd29e') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 0.75 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float edge = sin(vUv.x * 3.14159);
        float tail = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float pulse = 0.65 + 0.35 * sin(uTime * 16.0 + vUv.y * 6.0);
        gl_FragColor = vec4(uColor * 1.3, edge * tail * pulse * uOpacity);
      }
    `
  });
}
