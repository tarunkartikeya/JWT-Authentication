import { useEffect, useState } from 'react';
import { useTextScramble } from '../hooks/useTextScramble.js';
import { scrollTo } from '../lib/scroll.js';

const links = [
  ['Features', '#features'],
  ['How It Works', '#how-it-works'],
  ['JWT', '/jwt-token'],
  ['Login', '#login'],
];

export default function Navbar() {
  const [hover, setHover] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('#features');
  const logo = useTextScramble('MICRO-TASK HUB', hover);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      const current = links.find(([, href]) => {
        if (!href.startsWith('#')) return false;
        const el = document.querySelector(href);
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.top < window.innerHeight * 0.45 && rect.bottom > window.innerHeight * 0.35;
      });
      if (current) setActive(current[1]);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      <button className="nav-logo" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onClick={() => scrollTo(0)}>
        {logo}
      </button>
      <div className="nav-links">
        {links.map(([label, href]) => (
          <button
            key={href}
            className={active === href ? 'active' : ''}
            onClick={() => href.startsWith('#') ? scrollTo(href) : window.location.assign(href)}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
