import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ProgressBar from './ProgressBar.jsx';
import { useTextScramble } from '../hooks/useTextScramble.js';
import './Features.css';

gsap.registerPlugin(ScrollTrigger);

function ScrambleHeading({ text }) {
  const ref = useRef(null);
  const [trigger, setTrigger] = useState(false);
  const display = useTextScramble(text, trigger);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setTrigger(true);
    }, { threshold: 0.35 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <h2 ref={ref}>{display}</h2>;
}

function TaskCardScene() {
  const meshRef = useRef(null);
  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y = -0.18 + Math.sin(clock.elapsedTime) * 0.08;
    meshRef.current.rotation.x = 0.1;
  });
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[2, 3, 4]} color="#00FFE0" intensity={2} />
      <group ref={meshRef}>
        <mesh>
          <boxGeometry args={[2.6, 1.7, 0.12]} />
          <meshStandardMaterial color="#0A0A14" emissive="#00FFE0" emissiveIntensity={0.08} />
        </mesh>
        {[0.45, 0.08, -0.28].map((y, i) => (
          <mesh key={y} position={[0, y, 0.08]}>
            <boxGeometry args={[1.75 - i * 0.28, 0.08, 0.04]} />
            <meshStandardMaterial color={i === 2 ? '#FF003C' : '#00FFE0'} emissive={i === 2 ? '#FF003C' : '#00FFE0'} emissiveIntensity={0.5} />
          </mesh>
        ))}
      </group>
    </>
  );
}

function TorusScene() {
  const ref = useRef(null);
  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.x += 0.01;
      ref.current.rotation.y += 0.015;
    }
  });
  return (
    <>
      <ambientLight intensity={0.3} />
      <mesh ref={ref}>
        <torusGeometry args={[1.25, 0.08, 16, 100]} />
        <meshStandardMaterial wireframe color="#FF003C" emissive="#FF003C" emissiveIntensity={0.3} />
      </mesh>
    </>
  );
}

function BadgeScene() {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    refs.current.forEach((ref, i) => {
      if (!ref) return;
      ref.rotation.y += 0.01 + i * 0.004;
      ref.position.y = Math.sin(clock.elapsedTime + i) * 0.18;
    });
  });
  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 2, 3]} color="#FFD600" intensity={1.8} />
      {['#00FFE0', '#FF003C', '#FFD600'].map((color, i) => (
        <mesh key={color} ref={(el) => { refs.current[i] = el; }} position={[(i - 1) * 1.2, 0, 0]}>
          <octahedronGeometry args={[0.48, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} wireframe />
        </mesh>
      ))}
    </>
  );
}

export default function Features() {
  const featuresRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useGSAP(() => {
    const panels = gsap.utils.toArray('.feature-panel');
    panels.forEach((panel, index) => {
      ScrollTrigger.create({
        trigger: panel,
        start: 'top top',
        pin: true,
        pinSpacing: index === panels.length - 1,
      });
    });
    gsap.from('.feature-copy, .feature-visual', {
      opacity: 0,
      xPercent: 18,
      stagger: 0.1,
      scrollTrigger: {
        trigger: featuresRef.current,
        start: 'top center',
        end: 'bottom center',
        scrub: 1,
      },
    });

    const adminPanel = panels[panels.length - 1];
    const statsSection = document.querySelector('.stats-section');
    if (adminPanel && statsSection) {
      gsap.to(adminPanel, {
        autoAlpha: 0,
        scale: 0.94,
        yPercent: -7,
        filter: 'blur(12px)',
        ease: 'none',
        scrollTrigger: {
          trigger: statsSection,
          start: 'top 92%',
          end: 'top 34%',
          scrub: 0.8,
        },
      });
      gsap.fromTo(statsSection, {
        autoAlpha: 0.35,
        y: 72,
      }, {
        autoAlpha: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: statsSection,
          start: 'top 96%',
          end: 'top 42%',
          scrub: 0.8,
        },
      });
    }
  }, { scope: featuresRef });

  useEffect(() => {
    const onScroll = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(height > 0 ? window.scrollY / height : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section ref={featuresRef} className="features-section">
      <div className="feature-panel" id="features">
        <div className="feature-copy">
          <span>Roles and Menu Mapping</span>
          <ScrambleHeading text="ACCESS MAPPING" />
          <p>Configure which menus each role can access, keep role permissions organized, and make sure every user lands in the right workspace.</p>
          <ul><li>Role-based menu access</li><li>Clear permission structure</li><li>Mapping-ready admin controls</li></ul>
        </div>
        <div className="feature-visual"><Canvas><TaskCardScene /></Canvas></div>
      </div>
      <div className="feature-panel admin-control-panel">
        <div className="feature-copy">
          <span>Verifying Tasks Assigned and By Whom</span>
          <ScrambleHeading text="TASK OWNERSHIP" />
          <p>Review assigned tasks, see who assigned each item, confirm who owns it, and track the status before work moves forward.</p>
          <ul><li>Assigned-by visibility</li><li>Assigned-to verification</li><li>Status and priority tracking</li></ul>
        </div>
        <div className="feature-visual progress-demo">
          <Canvas className="torus-canvas"><TorusScene /></Canvas>
          {[
            ['Assigned', 78],
            ['In Progress', 45],
            ['Verified', 92],
          ].map(([label, value]) => (
            <div key={label} className="demo-progress-row"><b>{label}</b><ProgressBar isProgress mode="line-mode" value={value} inline /></div>
          ))}
        </div>
      </div>
      <div className="feature-panel">
        <div className="feature-copy">
          <span>Verifying Task Manager and User Manager</span>
          <ScrambleHeading text="ADMIN CONTROL" />
          <p>Check the Task Manager and User Manager screens to confirm task records, user details, roles, and system access are aligned.</p>
          <ul><li>Task manager review</li><li>User manager validation</li><li>Admin data consistency</li></ul>
        </div>
        <div className="feature-visual"><Canvas><BadgeScene /></Canvas></div>
      </div>
      <div className="scroll-progress" style={{ width: `${scrollProgress * 100}%` }} />
    </section>
  );
}
