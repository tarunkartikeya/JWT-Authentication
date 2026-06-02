import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useTextScramble } from '../hooks/useTextScramble.js';

gsap.registerPlugin(ScrollTrigger);

const steps = [
  ['01', 'Sign up and log in', 'Create an account, then sign in to enter the Micro-Task Hub dashboard.'],
  ['02', 'Check user role', 'Detect the logged-in user role and maintain dashboard data according to that access level.'],
  ['03', 'Review assigned tasks', 'Check the tasks assigned to the user and track their current status.'],
  ['04', 'Inspect roles and menus', 'Review available roles, menus, and how each role-menu mapping is configured.'],
  ['05', 'Verify mappings', 'Confirm whether every role and menu mapping was saved successfully.'],
];

function StepNumber({ number }) {
  const [active, setActive] = useState(false);
  const text = useTextScramble(number, active);
  return <span onMouseEnter={() => setActive(true)}>{text}</span>;
}

export default function HowItWorks() {
  const ref = useRef(null);
  useGSAP(() => {
    gsap.utils.toArray('.timeline-step').forEach((step) => {
      const left = step.classList.contains('step-left');
      gsap.from(step, {
        x: left ? -120 : 120,
        rotateY: left ? -20 : 20,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: step, start: 'top 75%', toggleActions: 'play none none reverse' },
      });
    });
  }, { scope: ref });

  useEffect(() => {
    ScrollTrigger.refresh();
  }, []);

  return (
    <section ref={ref} id="how-it-works" className="timeline-section">
      <h2>HOW IT WORKS</h2>
      <div className="timeline-line" />
      {steps.map(([number, title, body], index) => (
        <article key={number} className={`timeline-step ${index % 2 === 0 ? 'step-left' : 'step-right'}`}>
          <div className="timeline-dot"><StepNumber number={number} /></div>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
