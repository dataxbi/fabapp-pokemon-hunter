import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, PLAYER_LIVES, TOTAL_WAVES } from '@/game/config';
import { playGameSound } from '@/game/audio';

interface GameOverData {
  score: number;
  victory: boolean;
  wave: number;
}

export class GameOverScene extends Phaser.Scene {
  private score = 0;
  private victory = false;
  private wave = 1;

  constructor() {
    super({ key: 'GameOver' });
  }

  init(data: GameOverData) {
    this.score = data.score ?? 0;
    this.victory = data.victory ?? false;
    this.wave = data.wave ?? 1;
  }

  create() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05070f);
    this.addStars();

    // Logo (small)
    this.add.graphics()
      .lineStyle(2, 0xffffff, 1)
      .strokeRect((GAME_WIDTH - 160) / 2, 62 - 20, 160, 40);
    this.add.image(GAME_WIDTH / 2, 62, 'logo').setDisplaySize(160, 40).setAlpha(0.75);

    // Main message
    const mainText = this.victory ? 'HUNT COMPLETE' : 'POKEMON ESCAPED';
    const mainColor = this.victory ? '#00ff88' : '#ff4444';
    playGameSound(this.victory ? 'victory' : 'gameOver');
    this.add.text(GAME_WIDTH / 2, 158, mainText, {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '52px',
      color: mainColor,
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    const subMsg = this.victory
      ? 'The hunter pushed the good Pokemon back.'
      : `The Pokemon survived until wave ${this.wave} of ${TOTAL_WAVES}`;
    this.add.text(GAME_WIDTH / 2, 222, subMsg, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      color: this.victory ? '#aaffcc' : '#aaaaaa',
    }).setOrigin(0.5);

    // Score
    this.add.text(GAME_WIDTH / 2, 292, 'FINAL SCORE', {
      fontFamily: '"Courier New", monospace',
      fontSize: '15px',
      color: '#556677',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 336, this.score.toLocaleString(), {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '50px',
      color: '#ffcc00',
    }).setOrigin(0.5);

    // Play again
    const enterText = this.add.text(GAME_WIDTH / 2, 440, '[ PRESS  ENTER  TO  PLAY  AGAIN ]', {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '20px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.tweens.add({ targets: enterText, alpha: 0.1, duration: 500, yoyo: true, repeat: -1 });

    this.add.text(GAME_WIDTH / 2, 496, 'ESC → Main Menu', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#445566',
    }).setOrigin(0.5);

    this.input.keyboard!.once('keydown-ENTER', () => {
      this.scene.start('Boot', {
        nextScene: 'Game',
        gameData: { wave: 1, score: 0, lives: PLAYER_LIVES },
      });
    });
    this.input.keyboard!.once('keydown-ESC', () => {
      this.scene.start('Boot', { nextScene: 'Menu' });
    });
  }

  private addStars() {
    const g = this.add.graphics();
    for (let i = 0; i < 100; i++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH);
      const y = Phaser.Math.Between(0, GAME_HEIGHT);
      g.fillStyle(0xffffff, Math.random() * 0.5 + 0.2);
      g.fillCircle(x, y, Math.random() < 0.8 ? 1 : 1.5);
    }
  }
}
