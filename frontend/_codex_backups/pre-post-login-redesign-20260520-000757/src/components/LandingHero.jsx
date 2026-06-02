import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { RobotCanvas, StaticRobot } from './TaskRobot.jsx';
import { useTextScramble } from '../hooks/useTextScramble.js';
import { scrollTo } from '../lib/scroll.js';
import './LandingHero.css';

function ParticleNetwork() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf;
    let width = 0;
    let height = 0;
    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      color: Math.random() > 0.5 ? '#00FFE0' : '#FF003C',
    }));
    const resize = () => {
      width = canvas.width = window.innerWidth * window.devicePixelRatio;
      height = canvas.height = window.innerHeight * window.devicePixelRatio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        p.x += p.vx / window.innerWidth;
        p.y += p.vy / window.innerHeight;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
      });
      particles.forEach((a, i) => {
        const ax = a.x * width;
        const ay = a.y * height;
        ctx.fillStyle = a.color;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(ax, ay, 2 * window.devicePixelRatio, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const bx = b.x * width;
          const by = b.y * height;
          const distance = Math.hypot(ax - bx, ay - by) / window.devicePixelRatio;
          if (distance < 130) {
            ctx.globalAlpha = (1 - distance / 130) * 0.22;
            ctx.strokeStyle = a.color;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    resize();
    draw();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-particles" aria-hidden="true" />;
}

export default function LandingHero() {
  const rootRef = useRef(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const micro = useTextScramble('MICRO', true);
  const task = useTextScramble('TASK', true);
  const hub = useTextScramble('HUB', true);

  useEffect(() => {
    const onPointerMove = (e) => setMouse({
      x: (e.clientX / window.innerWidth - 0.5) * 2,
      y: (e.clientY / window.innerHeight - 0.5) * -2,
    });
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useGSAP(() => {
    gsap.from('.hero-eyebrow', { y: 20, opacity: 0, duration: 0.7, delay: 0.1, ease: 'power3.out' });
    gsap.from('.hero-title span', { rotateX: 90, opacity: 0, transformOrigin: '50% 50% -80px', stagger: 0.2, duration: 0.85, ease: 'power3.out' });
    gsap.from('.hero-copy', { clipPath: 'inset(0 100% 0 0)', duration: 0.6, delay: 0.8, ease: 'power3.out' });
  }, { scope: rootRef });

  return (
    <section className="landing-hero" ref={rootRef}>
      <ParticleNetwork />
      <div className="hero-blobs" aria-hidden="true" />
      <div className="hero-grain" aria-hidden="true" />
      <div className="hero-copy-wrap">
        <p className="hero-eyebrow">AWWWARDS-WORTHY TASK MANAGEMENT</p>
        <h1 className="hero-title">
          <span>{micro}</span>
          <span className="cyan">{task}</span>
          <span className="outline">{hub}</span>
        </h1>
        <p className="hero-copy">Complete tasks. Track progress. Earn rewards. The smartest micro-task platform ever built.</p>
        <div className="hero-actions">
          <button className="cta-primary" onClick={() => scrollTo('#login')}>GET STARTED</button>
          <button className="cta-ghost" onClick={() => scrollTo('#features')}>WATCH DEMO</button>
        </div>
        <div className="hero-stats" aria-label="Platform stats">
          <div className="stat-card cyan-card"><b>10K+</b><span>Tasks</span></div>
          <div className="stat-card magenta-card"><b>98%</b><span>Rating</span></div>
          <div className="stat-card gold-card"><b>3x</b><span>Faster</span></div>
        </div>
      </div>
      <div className="robot-mobile"><StaticRobot /></div>
      <div className="robot-desktop"><RobotCanvas mouse={mouse} scrollY={scrollY} /></div>
      <div className={`scroll-indicator ${scrollY > 80 ? 'hidden' : ''}`}>
        <span>SCROLL</span>
        <i />
      </div>
    </section>
  );
}
