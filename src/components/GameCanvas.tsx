import { useEffect, useRef } from 'react';

import { createGame } from '@/game/PokemonHunter';

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const game = createGame(el);
    return () => { game.destroy(true); };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
