import { useEffect, useState } from 'react';

const CHARS = '!<>-_\\/[]{}-=+*^?#01ABCDEF';

export function useTextScramble(finalText, trigger = true) {
  const [display, setDisplay] = useState(finalText);

  useEffect(() => {
    if (!trigger) {
      return undefined;
    }

    let frame = 0;
    const totalFrames = Math.max(1, finalText.length * 3);
    const interval = setInterval(() => {
      setDisplay(
        finalText
          .split('')
          .map((char, i) => {
            if (char === ' ') return ' ';
            if (frame > i * 3) return char;
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join('')
      );
      frame += 1;
      if (frame > totalFrames) {
        setDisplay(finalText);
        clearInterval(interval);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [finalText, trigger]);

  return display;
}
