import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollTo } from '../lib/scroll.js';

const COUNT = 300;

function seeded(index, offset = 0) {
  const x = Math.sin(index * 127.1 + offset * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makeTargets(shape) {
  const arr = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i += 1) {
    const ix = i * 3;
    if (shape === 'grid') {
      arr[ix] = (i % 30) / 3 - 5;
      arr[ix + 1] = Math.floor(i / 30) / 1.2 - 4;
      arr[ix + 2] = 0;
    } else if (shape === 'circle') {
      const a = (i / COUNT) * Math.PI * 2;
      arr[ix] = Math.cos(a) * 3.4;
      arr[ix + 1] = Math.sin(a) * 2.2;
      arr[ix + 2] = Math.sin(a * 3) * 0.8;
    } else if (shape === 'triangle') {
      const side = i % 3;
      const t = (i / COUNT) * 2 - 1;
      arr[ix] = side === 0 ? t * 4 : side === 1 ? -3 + t * 2 : 3 - t * 2;
      arr[ix + 1] = side === 0 ? -2.4 : side === 1 ? t * 3 : t * 3;
      arr[ix + 2] = 0;
    } else {
      arr[ix] = (seeded(i, 1) - 0.5) * 10;
      arr[ix + 1] = (seeded(i, 2) - 0.5) * 6;
      arr[ix + 2] = (seeded(i, 3) - 0.5) * 5;
    }
  }
  return arr;
}

function ParticleField({ formation }) {
  const pointsRef = useRef(null);
  const velocities = useMemo(() => Array.from({ length: COUNT }, (_, i) => new THREE.Vector3(
    (seeded(i, 4) - 0.5) * 0.004,
    (seeded(i, 5) - 0.5) * 0.004,
    (seeded(i, 6) - 0.5) * 0.004
  )), []);
  const positions = useMemo(() => makeTargets('cloud'), []);
  const targets = useMemo(() => makeTargets(formation), [formation]);
  const colors = useMemo(() => {
    const colorArray = new Float32Array(COUNT * 3);
    const cyan = new THREE.Color('#00FFE0');
    const magenta = new THREE.Color('#FF003C');
    for (let i = 0; i < COUNT; i += 1) {
      const mixed = cyan.clone().lerp(magenta, seeded(i, 7));
      mixed.toArray(colorArray, i * 3);
    }
    return colorArray;
  }, []);

  useFrame(() => {
    const geometry = pointsRef.current?.geometry;
    if (!geometry) return;
    const arr = geometry.attributes.position.array;
    for (let i = 0; i < COUNT; i += 1) {
      const ix = i * 3;
      arr[ix] += (targets[ix] - arr[ix]) * 0.025 + velocities[i].x;
      arr[ix + 1] += (targets[ix + 1] - arr[ix + 1]) * 0.025 + velocities[i].y;
      arr[ix + 2] += (targets[ix + 2] - arr[ix + 2]) * 0.025 + velocities[i].z;
    }
    geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <shaderMaterial
        vertexColors
        transparent
        depthWrite={false}
        vertexShader={`
          attribute vec3 color;
          varying vec3 vColor;
          void main() {
            vColor = color;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = 36.0 / -mvPosition.z;
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          varying vec3 vColor;
          void main() {
            float d = distance(gl_PointCoord, vec2(0.5));
            float alpha = smoothstep(0.5, 0.1, d);
            gl_FragColor = vec4(vColor, alpha);
          }
        `}
      />
    </points>
  );
}

export default function ParticleFooter() {
  const [formation, setFormation] = useState('cloud');
  return (
    <footer className="particle-footer">
      <div className="footer-canvas">
        <Canvas camera={{ position: [0, 0, 8], fov: 55 }}>
          <ParticleField formation={formation} />
        </Canvas>
      </div>
      <div className="footer-links">
        <button onMouseEnter={() => setFormation('grid')} onMouseLeave={() => setFormation('cloud')} onClick={() => scrollTo('#features')}>Features</button>
        <button onMouseEnter={() => setFormation('circle')} onMouseLeave={() => setFormation('cloud')} onClick={() => scrollTo('#login')}>Login</button>
        <button onMouseEnter={() => setFormation('triangle')} onMouseLeave={() => setFormation('cloud')}>GitHub</button>
      </div>
    </footer>
  );
}
