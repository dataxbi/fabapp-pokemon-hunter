import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH } from '@/game/config';
import { BootScene } from '@/game/scenes/BootScene';
import { GameOverScene } from '@/game/scenes/GameOverScene';
import { GameScene } from '@/game/scenes/GameScene';
import { MenuScene } from '@/game/scenes/MenuScene';

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#05070f',
    parent,
    scene: [BootScene, MenuScene, GameScene, GameOverScene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    audio: { noAudio: false },
    render: { pixelArt: false, antialias: true },
  });
}
