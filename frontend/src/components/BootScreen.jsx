import { useEffect, useMemo, useState } from 'react';
import ProgressBar from './ProgressBar.jsx';

const BOOT_TEXT = 'MICRO-TASK HUB';
const BOOT_MESSAGE = 'Welcome to the unique UI/UX created by Mr.Kartikeya in guidance of Mr.Elangovan Sir';
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!<>-_\\/[]{}';
const STATUSES = [
  'LOADING TASK ENGINE...',
  'SYNCING MODULES...',
  'CALIBRATING REWARDS...',
  'SYSTEM READY',
];

function easeOutExpo(t) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export default function BootScreen({ onComplete }) {
  const [decoded, setDecoded] = useState('');
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [flash, setFlash] = useState(false);

  const statusIndex = useMemo(() => {
    if (progress >= 100) return 3;
    if (progress >= 75) return 2;
    if (progress >= 50) return 1;
    if (progress >= 25) return 0;
    return -1;
  }, [progress]);

  useEffect(() => {
    let tick = 0;
    const interval = setInterval(() => {
      const next = BOOT_TEXT.split('').map((char, index) => {
        if (char === ' ') return ' ';
        if (tick > index * 2) return char;
        return CHARS[Math.floor(Math.random() * CHARS.length)];
      }).join('');
      setDecoded(next);
      tick += 1;
      if (tick > BOOT_TEXT.length * 2 + 4) {
        setDecoded(BOOT_TEXT);
        clearInterval(interval);
      }
    }, 60);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const start = performance.now();
    let raf;
    const update = (now) => {
      const elapsed = Math.max(0, now - start - 800);
      const p = Math.min(1, elapsed / 1400);
      setProgress(Math.round(easeOutExpo(p) * 100));
      if (p < 1) raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setExiting(true);
      setFlash(true);
    }, 3000);
    const doneTimer = setTimeout(() => onComplete?.(), 3500);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <>
      <div className={`boot-screen ${exiting ? 'boot-screen-exit' : ''}`}>
        <div className="boot-cinema" aria-hidden="true">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div className="boot-grid">
          <div className="boot-kicker">INITIALIZING</div>
          <h1>{decoded || BOOT_TEXT.replace(/\S/g, '0')}</h1>
          <p className="boot-credit">{BOOT_MESSAGE}</p>
          <div className="boot-progress-shell">
            <ProgressBar isProgress mode="line-mode" value={progress} inline />
            <span>{String(progress).padStart(3, '0')}%</span>
          </div>
          <div className="boot-status">
            {STATUSES.map((status, index) => (
              <p key={status} className={index === statusIndex ? 'active' : ''}>{status}</p>
            ))}
          </div>
        </div>
      </div>
      {flash && <div className="boot-flash" />}
    </>
  );
}
