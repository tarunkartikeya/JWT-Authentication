import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { defaultRoles } from '../lib';

gsap.registerPlugin(ScrollTrigger);

const roleNames = defaultRoles.map((role) => role.rolename);
const menuNames = ['Dashboard', 'Task Manager', 'User Manager', 'Roles', 'My Profile'];

const stats = [
  {
    value: '10000',
    suffix: '+',
    label: 'MICRO-TASKS COMPLETED',
    source: 'Task Manager',
    signal: 'Live task records',
    nodes: ['Assigned', 'In Progress', 'Verified'],
  },
  {
    value: String(roleNames.length),
    suffix: '',
    label: 'CORE ROLES',
    source: roleNames.join(' / '),
    signal: 'Role access layer',
    nodes: roleNames,
  },
  {
    value: String(menuNames.length),
    suffix: '',
    label: 'ACTIVE MENUS',
    source: 'Dashboard navigation',
    signal: 'Mapped workspaces',
    nodes: menuNames.slice(0, 3),
  },
  {
    value: '98',
    suffix: '%',
    label: 'ADMIN VISIBILITY',
    source: 'Users + tasks',
    signal: 'Ready for review',
    nodes: ['Users', 'Menus', 'Access'],
  },
];

const marqueeText = 'USERS - ADMIN - ROLES - MENUS - TASK MANAGER - USER MANAGER - DASHBOARD - PROFILE - ACCESS TASKS - ROLE ACCESS - MENU MAPPING - TASK STATUS -';

export default function Stats() {
  const ref = useRef(null);

  useGSAP(() => {
    gsap.utils.toArray('.stat-number').forEach((counter) => {
      const target = Number(counter.dataset.target);
      gsap.to(counter, {
        textContent: target,
        duration: 2,
        ease: 'power2.out',
        snap: { textContent: 1 },
        scrollTrigger: { trigger: counter, start: 'top 80%' },
      });
    });
    gsap.from('.stats-item', {
      y: 56,
      opacity: 0,
      rotateX: -18,
      transformOrigin: '50% 100%',
      stagger: 0.12,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 70%' },
    });
    gsap.to('.stats-orbit', {
      rotate: 360,
      duration: 18,
      ease: 'none',
      repeat: -1,
    });
  }, { scope: ref });

  return (
    <section ref={ref} className="stats-section">
      <div className="marquee">
        <div>{marqueeText} {marqueeText}</div>
      </div>
      <div className="stats-grid">
        {stats.map(({ value, suffix, label, source, signal, nodes }) => (
          <div className="stats-item" key={label}>
            <div className="stats-scan" aria-hidden="true" />
            <div className="stats-orbit" aria-hidden="true">
              {nodes.map((node, index) => <i key={node} style={{ '--node': index }} />)}
            </div>
            <label>{source}</label>
            <strong><span className="stat-number" data-target={value}>0</span>{suffix}</strong>
            <span>{label}</span>
            <p>{signal}</p>
            <div className="stats-node-row">
              {nodes.map((node) => <b key={node}>{node}</b>)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
