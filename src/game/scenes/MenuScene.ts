import Phaser from 'phaser';

import { COLS, GAME_HEIGHT, GAME_WIDTH, ICON_SIZE, PLAYER_LIVES, ROWS, TOTAL_WAVES } from '@/game/config';
import { unlockGameAudio } from '@/game/audio';
import type { EnemyPokemon } from '@/game/pokemonApi';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Menu' });
  }

  create() {
    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05070f);
    this.addStars();

    // Logo dataxbi
    this.add.graphics()
      .lineStyle(2, 0xffffff, 1)
      .strokeRect((GAME_WIDTH - 190) / 2, 62 - 24, 190, 48);
    this.add.image(GAME_WIDTH / 2, 62, 'logo').setDisplaySize(190, 48).setAlpha(0.9);

    // Title
    this.add.text(GAME_WIDTH / 2, 148, 'POKEMON HUNTER', {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '44px',
      color: '#00ccff',
      stroke: '#003355',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 204, [
      'A rogue hunter is chasing the good Pokemon.',
      'Each match loads a fresh wild roster from PokeAPI.',
    ], {
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      color: '#7799bb',
      align: 'center',
      lineSpacing: 5,
    }).setOrigin(0.5);

    // Animated demo enemies
    this.showDemoEnemies();

    // Controls
    this.add.text(GAME_WIDTH / 2, 430, ['← → / A D   Move', 'SPACE / ↑    Fire'], {
      fontFamily: '"Courier New", monospace',
      fontSize: '15px',
      color: '#00ff88',
      align: 'center',
      lineSpacing: 6,
    }).setOrigin(0.5);

    // Stats
    this.add.text(GAME_WIDTH / 2, 490,
      `${TOTAL_WAVES} waves · ${COLS}×${ROWS} enemies · ${PLAYER_LIVES} lives`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: '#445566',
      }).setOrigin(0.5);

    // Blink ENTER
    const enterText = this.add.text(GAME_WIDTH / 2, 545, '[ PRESS  ENTER  TO  PLAY ]', {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '22px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.tweens.add({ targets: enterText, alpha: 0.1, duration: 500, yoyo: true, repeat: -1 });

    this.input.keyboard!.once('keydown-ENTER', () => {
      void unlockGameAudio();
      this.scene.start('Game', { wave: 1, score: 0, lives: PLAYER_LIVES });
    });
  }

  private addStars() {
    const g = this.add.graphics();
    for (let i = 0; i < 120; i++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH);
      const y = Phaser.Math.Between(0, GAME_HEIGHT);
      const r = Math.random() < 0.8 ? 1 : 1.5;
      g.fillStyle(0xffffff, Math.random() * 0.6 + 0.2);
      g.fillCircle(x, y, r);
    }
  }

  private showDemoEnemies() {
    const roster = this.registry.get('enemyRoster') as EnemyPokemon[] | undefined;
    if (!roster?.length) {
      console.error('Pokemon roster missing in MenuScene. Reloading Boot scene.');
      this.scene.start('Boot', { nextScene: 'Menu' });
      return;
    }

    const icons = roster.slice(0, 6);
    const spacing = 105;
    const startX = (GAME_WIDTH - spacing * (icons.length - 1)) / 2;

    icons.forEach((icon, i) => {
      const x = startX + i * spacing;
      const img = this.add.image(x, 310, icon.textureKey).setDisplaySize(ICON_SIZE, ICON_SIZE);
      this.tweens.add({
        targets: img,
        y: 318,
        duration: 880 + i * 110,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    });
  }
}
