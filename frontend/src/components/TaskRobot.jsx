import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

const gridVertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
const gridFragmentShader = `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uCyan;
      uniform vec3 uMagenta;
      void main() {
        vec2 grid = abs(fract((vUv + vec2(0.0, uTime * 0.05)) * 8.0) - 0.5);
        float line = 1.0 - smoothstep(0.02, 0.07, min(grid.x, grid.y));
        vec3 color = mix(uMagenta, uCyan, vUv.y);
        gl_FragColor = vec4(color, line * 0.78);
      }
    `;

export function RobotModel({ mouse = { x: 0, y: 0 }, scrollY = 0 }) {
  const robotRef = useRef(null);
  const headRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);
  const gridMaterialRef = useRef(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uCyan: { value: new THREE.Color('#00FFE0') },
    uMagenta: { value: new THREE.Color('#FF003C') },
  }), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (gridMaterialRef.current?.uniforms) gridMaterialRef.current.uniforms.uTime.value = t;
    if (!robotRef.current) return;

    const fly = scrollY > 300;
    const mascot = scrollY > 800;
    const mouseLift = mouse.y * 1.15;
    const mouseSlide = mouse.x * 1.65;
    const float = Math.sin(t * 0.8) * 0.16;

    robotRef.current.position.y = lerp(robotRef.current.position.y, (fly ? 2 : 0) + mouseLift + float, 0.08);
    robotRef.current.position.x = lerp(robotRef.current.position.x, (fly ? 3 : 0) + mouseSlide, 0.08);
    robotRef.current.position.z = lerp(robotRef.current.position.z, Math.abs(mouse.x) * -0.45 + Math.abs(mouse.y) * -0.18, 0.08);
    robotRef.current.scale.setScalar(lerp(robotRef.current.scale.x, fly ? 0.3 : 1, 0.05));
    robotRef.current.rotation.x = lerp(robotRef.current.rotation.x, mouse.y * 0.5, 0.08);
    robotRef.current.rotation.y = lerp(robotRef.current.rotation.y, mouse.x * 0.72, 0.08);
    robotRef.current.rotation.z = lerp(robotRef.current.rotation.z, -mouse.x * 0.18, 0.08);

    if (headRef.current) {
      headRef.current.rotation.x = lerp(headRef.current.rotation.x, mouse.y * 0.16, 0.1);
      headRef.current.rotation.y = lerp(headRef.current.rotation.y, mouse.x * 0.2, 0.1);
      headRef.current.rotation.z = Math.sin(t * 1.2) * 0.05 - mouse.x * 0.08;
    }
    if (leftArmRef.current) leftArmRef.current.rotation.z = mascot ? Math.PI / 4 : Math.PI / 2 + Math.sin(t + 0.5) * 0.26;
    if (rightArmRef.current) rightArmRef.current.rotation.z = mascot ? -Math.PI / 4 : Math.PI / 2 - Math.sin(t + 0.5) * 0.26;
    const pulse = 1 + Math.sin(t * 3) * 0.5;
    if (leftEyeRef.current) leftEyeRef.current.material.emissiveIntensity = pulse;
    if (rightEyeRef.current) rightEyeRef.current.material.emissiveIntensity = pulse;
  });

  return (
    <group ref={robotRef}>
      <group ref={headRef} position={[0, 1.55, 0]}>
        <mesh>
          <boxGeometry args={[1.2, 1.2, 1.2]} />
          <meshStandardMaterial wireframe color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.3} />
        </mesh>
        <mesh ref={leftEyeRef} position={[-0.28, 0.12, 0.62]}>
          <sphereGeometry args={[0.12, 24, 24]} />
          <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={1} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.28, 0.12, 0.62]}>
          <sphereGeometry args={[0.12, 24, 24]} />
          <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={1} />
        </mesh>
        <mesh position={[0, -0.2, 0.64]}>
          <boxGeometry args={[0.8, 0.2, 0.05]} />
          <meshStandardMaterial color="#FF003C" emissive="#FF003C" emissiveIntensity={0.35} transparent opacity={0.72} />
        </mesh>
      </group>
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.3, 24]} />
        <meshStandardMaterial wireframe color="#ffffff" transparent opacity={0.35} />
      </mesh>
      <group position={[0, -0.2, 0]}>
        <mesh>
          <boxGeometry args={[1.4, 1.8, 0.8]} />
          <meshStandardMaterial wireframe color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.16} />
        </mesh>
        <mesh position={[0, 0.1, 0.42]}>
          <planeGeometry args={[0.8, 0.8]} />
          <shaderMaterial ref={gridMaterialRef} transparent uniforms={uniforms} vertexShader={gridVertexShader} fragmentShader={gridFragmentShader} />
        </mesh>
        {[-0.24, 0, 0.24].map((y) => (
          <mesh key={y} position={[0, -0.55 + y, 0.46]}>
            <boxGeometry args={[0.68, 0.035, 0.035]} />
            <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.5} />
          </mesh>
        ))}
      </group>
      <group ref={leftArmRef} position={[-1.1, 0.2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 1.2, 24]} />
          <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={[0, -0.72, 0]}>
          <sphereGeometry args={[0.15, 24, 24]} />
          <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.7} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[1.1, 0.2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 1.2, 24]} />
          <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={[0, -0.72, 0]}>
          <sphereGeometry args={[0.15, 24, 24]} />
          <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.7} />
        </mesh>
      </group>
      {[-0.3, 0.3].map((x) => (
        <group key={x} position={[x, -1.55, 0]}>
          <mesh>
            <cylinderGeometry args={[0.12, 0.15, 1, 24]} />
            <meshStandardMaterial wireframe color="#ffffff" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0, -0.58, 0.12]}>
            <boxGeometry args={[0.3, 0.15, 0.5]} />
            <meshStandardMaterial color="#00FFE0" emissive="#00FFE0" emissiveIntensity={0.18} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function TaskRobot(props) {
  return <RobotModel {...props} />;
}

export function StaticRobot() {
  return (
    <svg viewBox="0 0 240 260" className="static-robot" role="img" aria-label="Micro-Task robot">
      <rect x="72" y="24" width="96" height="84" fill="none" stroke="#00FFE0" strokeWidth="4" />
      <circle cx="102" cy="62" r="9" fill="#00FFE0" />
      <circle cx="138" cy="62" r="9" fill="#00FFE0" />
      <rect x="88" y="84" width="64" height="10" fill="#FF003C" />
      <rect x="62" y="124" width="116" height="92" fill="none" stroke="#00FFE0" strokeWidth="4" />
      <path d="M86 146h68M86 166h52M86 186h72" stroke="#FFD600" strokeWidth="5" />
      <path d="M62 148H24M178 148h38M92 216v34M148 216v34" stroke="#00FFE0" strokeWidth="8" />
    </svg>
  );
}

export function RobotCanvas({ mouse, scrollY }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 50 }}
      style={{ background: 'transparent', position: 'absolute', right: 0, top: 0, width: '50%', height: '100vh' }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={0.2} />
      <pointLight position={[3, 3, 3]} color="#00FFE0" intensity={2} />
      <pointLight position={[-3, -2, 2]} color="#FF003C" intensity={1.5} />
      <TaskRobot mouse={mouse} scrollY={scrollY} />
    </Canvas>
  );
}
