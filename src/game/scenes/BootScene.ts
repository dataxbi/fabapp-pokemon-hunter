import Phaser from 'phaser';

import hunterUrl from '@/assets/images/pokemon_hunter_j.png';
import logoUrl from '@/assets/images/logo.jpg';
import { PLAYER_LIVES } from '@/game/config';
import { fetchRandomEnemyRoster, getEnemyTextureKey, type EnemyPokemon } from '@/game/pokemonApi';

interface BootSceneData {
  nextScene?: 'Menu' | 'Game';
  gameData?: {
    wave: number;
    score: number;
    lives: number;
  };
}

export class BootScene extends Phaser.Scene {
  private nextScene: 'Menu' | 'Game' = 'Menu';
  private nextSceneData: BootSceneData['gameData'];

  constructor() {
    super({ key: 'Boot' });
  }

  init(data: BootSceneData) {
    this.nextScene = data.nextScene ?? 'Menu';
    this.nextSceneData = data.gameData;
  }

  preload() {
    if (!this.textures.exists('logo')) {
      this.load.image('logo', logoUrl);
    }
    if (!this.textures.exists('player')) {
      this.load.image('player', hunterUrl);
    }
  }

  create() {
    this.add.rectangle(400, 300, 800, 600, 0x05070f);
    const title = this.add.text(400, 214, 'LOADING POKEMON', {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '34px',
      color: '#ffcc00',
      stroke: '#2b1a00',
      strokeThickness: 5,
    }).setOrigin(0.5);
    const status = this.add.text(400, 274, 'Connecting to PokeAPI...', {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#c9d7ff',
      align: 'center',
    }).setOrigin(0.5);

    this.createBulletTextures();
    void this.prepareMatch(title, status);
  }

  private async prepareMatch(title: Phaser.GameObjects.Text, status: Phaser.GameObjects.Text) {
    try {
      const roster = await fetchRandomEnemyRoster();
      status.setText('Loading match sprites...');
      await this.loadEnemyTextures(roster);
      this.registry.set('enemyRoster', roster);
      status.setText('Ready!');

      this.time.delayedCall(120, () => {
        this.scene.start(this.nextScene, this.getNextSceneData());
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load Pokemon from PokeAPI.';
      console.error('Failed to prepare Pokemon roster:', error);
      title.setText('POKEMON LOAD FAILED').setColor('#ff6677');
      status.setText(message);
      this.showRetryPrompt();
    }
  }

  private createBulletTextures() {
    if (this.textures.exists('bullet-player') && this.textures.exists('bullet-enemy')) {
      return;
    }

    const g = this.add.graphics();
    // player bullet (cyan)
    g.fillStyle(0x00ffff);
    g.fillRect(1, 0, 3, 12);
    g.fillStyle(0xffffff);
    g.fillRect(2, 0, 1, 3);
    g.generateTexture('bullet-player', 5, 12);
    g.clear();
    // enemy bullet (orange-red)
    g.fillStyle(0xff3300);
    g.fillRect(1, 0, 3, 12);
    g.fillStyle(0xffaa00);
    g.fillRect(2, 9, 1, 3);
    g.generateTexture('bullet-enemy', 5, 12);
    g.destroy();
  }

  private async loadEnemyTextures(roster: EnemyPokemon[]) {
    for (let index = 0; index < roster.length; index += 1) {
      const textureKey = getEnemyTextureKey(index);
      if (this.textures.exists(textureKey)) {
        this.textures.remove(textureKey);
      }
    }

    await new Promise<void>((resolve, reject) => {
      const failedKeys: string[] = [];

      const onComplete = () => {
        cleanup();
        if (failedKeys.length > 0) {
          reject(new Error(`Some Pokemon sprites failed to load (${failedKeys.length}/${roster.length}).`));
          return;
        }
        resolve();
      };
      const onError = (file: Phaser.Loader.File) => {
        failedKeys.push(String(file.key));
      };
      const cleanup = () => {
        this.load.off('complete', onComplete);
        this.load.off('loaderror', onError);
      };

      this.load.on('complete', onComplete);
      this.load.on('loaderror', onError);
      for (const pokemon of roster) {
        this.load.image(pokemon.textureKey, pokemon.spriteUrl);
      }
      this.load.start();
    });
  }

  private getNextSceneData() {
    if (this.nextScene === 'Game') {
      return this.nextSceneData ?? { wave: 1, score: 0, lives: PLAYER_LIVES };
    }
    return undefined;
  }

  private showRetryPrompt() {
    this.add.text(400, 344, '[ R ] Retry PokeAPI load', {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5);
    this.add.text(400, 382, '[ ESC ] Back to menu preview', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#9fb0d8',
    }).setOrigin(0.5);

    this.input.keyboard!.once('keydown-R', () => {
      this.scene.restart({ nextScene: this.nextScene, gameData: this.nextSceneData });
    });
    this.input.keyboard!.once('keydown-ESC', () => {
      this.scene.restart({ nextScene: 'Menu' });
    });
  }
}
