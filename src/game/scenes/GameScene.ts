import Phaser from 'phaser';

import {
  CELL_H,
  CELL_W,
  COLS,
  ENEMY_BULLET_SPEED,
  PLAYER_HEIGHT,
  PLAYER_HITBOX_HALF_HEIGHT,
  PLAYER_HITBOX_HALF_WIDTH,
  ENEMY_DESCEND_STEP,
  GAME_HEIGHT,
  GAME_WIDTH,
  GRID_MARGIN_X,
  GRID_START_Y,
  ICON_SIZE,
  INVINCIBILITY_MS,
  MAX_PLAYER_BULLETS,
  PLAYER_BULLET_SPEED,
  PLAYER_SPEED,
  PLAYER_WIDTH,
  ROWS,
  TOTAL_WAVES,
  WAVE_BASE_SPEED,
  WAVE_FIRE_INTERVAL,
} from '@/game/config';
import { playGameSound } from '@/game/audio';
import type { EnemyPokemon } from '@/game/pokemonApi';

interface GameData {
  wave: number;
  score: number;
  lives: number;
}

export class GameScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image;
  private enemies: Phaser.GameObjects.Image[] = [];
  private playerBullets: Phaser.GameObjects.Image[] = [];
  private enemyBullets: Phaser.GameObjects.Image[] = [];
  private enemyRoster: EnemyPokemon[] = [];

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private aKey!: Phaser.Input.Keyboard.Key;
  private dKey!: Phaser.Input.Keyboard.Key;
  private spaceKey!: Phaser.Input.Keyboard.Key;

  private wave = 1;
  private score = 0;
  private lives = 3;

  private gridStartX = 0;
  private gridOffsetX = 0;
  private gridOffsetY = 0;
  private enemyDir = 1;
  private enemySpeed = 0;
  private fireTimer = 0;
  private fireInterval = 0;

  private isInvincible = false;
  private invincibleTimer = 0;
  private gameActive = false;

  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'Game' });
  }

  init(data: GameData) {
    this.wave = data.wave ?? 1;
    this.score = data.score ?? 0;
    this.lives = data.lives ?? 3;
    this.gridOffsetX = 0;
    this.gridOffsetY = 0;
    this.enemyDir = 1;
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.isInvincible = false;
    this.invincibleTimer = 0;
    this.gameActive = false;
  }

  create() {
    this.enemyRoster = (this.registry.get('enemyRoster') as EnemyPokemon[] | undefined) ?? [];
    if (!this.enemyRoster.length) {
      console.error('Pokemon roster missing in GameScene. Reloading Boot scene.');
      this.scene.start('Boot', {
        nextScene: 'Game',
        gameData: { wave: this.wave, score: this.score, lives: this.lives },
      });
      return;
    }

    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05070f);
    this.addStars();

    // HUD
    this.scoreText = this.add.text(14, 8, `SCORE: ${this.score}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '17px',
      color: '#00ffcc',
    });

    this.add.text(GAME_WIDTH / 2, 8, `WAVE ${this.wave}/${TOTAL_WAVES}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '17px',
      color: '#ffcc00',
    }).setOrigin(0.5, 0);

    this.livesText = this.add.text(GAME_WIDTH - 14, 8, '♥ ♥ ♥', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '17px',
      color: '#ff4444',
    }).setOrigin(1, 0);

    // Player
    this.player = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT - 42, 'player')
      .setDisplaySize(PLAYER_WIDTH, PLAYER_HEIGHT)
      .setDepth(2);

    // Enemies
    this.spawnEnemyGrid();

    // Wave difficulty
    const wi = Math.min(this.wave - 1, 2) as 0 | 1 | 2;
    this.enemySpeed = WAVE_BASE_SPEED[wi];
    this.fireInterval = WAVE_FIRE_INTERVAL[wi];
    this.fireTimer = this.fireInterval;

    // Keys
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.aKey = this.input.keyboard!.addKey('A');
    this.dKey = this.input.keyboard!.addKey('D');
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.showWaveIntro();
  }

  private addStars() {
    const g = this.add.graphics();
    for (let i = 0; i < 80; i++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH);
      const y = Phaser.Math.Between(0, GAME_HEIGHT);
      g.fillStyle(0xffffff, Math.random() * 0.5 + 0.2);
      g.fillCircle(x, y, Math.random() < 0.8 ? 1 : 1.5);
    }
  }

  private spawnEnemyGrid() {
    const gridW = COLS * CELL_W;
    this.gridStartX = (GAME_WIDTH - gridW) / 2 + CELL_W / 2;
    const startY = GRID_START_Y + CELL_H / 2;

    const icons = Phaser.Math.RND.shuffle([...this.enemyRoster]).slice(0, COLS * ROWS);

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const { name, points, textureKey } = icons[row * COLS + col];
        const x = this.gridStartX + col * CELL_W;
        const y = startY + row * CELL_H;

        const enemy = this.add.image(x, y, textureKey)
          .setDisplaySize(ICON_SIZE + 10, ICON_SIZE + 10)
          .setDepth(1)
          .setData({ col, row, iconName: name, points });

        this.enemies.push(enemy);
      }
    }
  }

  private showWaveIntro() {
    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, `WAVE ${this.wave}`, {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '52px',
      color: '#ffcc00',
      stroke: '#663300',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(10);

    this.time.delayedCall(1100, () => {
      this.tweens.add({
        targets: text,
        alpha: 0,
        duration: 350,
        onComplete: () => { text.destroy(); this.gameActive = true; },
      });
    });
  }

  update(_time: number, delta: number) {
    if (!this.gameActive) return;
    const dt = delta / 1000;

    this.movePlayer(dt);
    this.handleShoot();
    this.movePlayerBullets(dt);
    this.moveEnemyBullets(dt);
    this.moveEnemies(dt);
    this.tickEnemyFire(delta);
    this.tickInvincibility(delta);
    this.checkBulletEnemyCollisions();
    if (!this.isInvincible) this.checkEnemyBulletPlayer();
    this.checkEnemyReachBottom();

    this.scoreText.setText(`SCORE: ${this.score}`);
    this.livesText.setText('♥ '.repeat(Math.max(0, this.lives)).trimEnd());
  }

  // ── movement ──────────────────────────────────────────────────────────────

  private movePlayer(dt: number) {
    const left = this.cursors.left!.isDown || this.aKey.isDown;
    const right = this.cursors.right!.isDown || this.dKey.isDown;
    const hw = PLAYER_WIDTH / 2;
    if (left)  this.player.x = Math.max(hw + GRID_MARGIN_X, this.player.x - PLAYER_SPEED * dt);
    if (right) this.player.x = Math.min(GAME_WIDTH - hw - GRID_MARGIN_X, this.player.x + PLAYER_SPEED * dt);
  }

  private handleShoot() {
    const firePressed =
      Phaser.Input.Keyboard.JustDown(this.spaceKey) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up!);
    if (firePressed && this.playerBullets.filter(b => b.active).length < MAX_PLAYER_BULLETS) {
      const b = this.add.image(this.player.x, this.player.y - 30, 'bullet-player').setDepth(3);
      this.playerBullets.push(b);
      playGameSound('shoot');
    }
  }

  private movePlayerBullets(dt: number) {
    this.playerBullets = this.playerBullets.filter(b => b.active);
    for (const b of this.playerBullets) {
      b.y -= PLAYER_BULLET_SPEED * dt;
      if (b.y < 0) b.destroy();
    }
  }

  private moveEnemyBullets(dt: number) {
    this.enemyBullets = this.enemyBullets.filter(b => b.active);
    for (const b of this.enemyBullets) {
      b.y += ENEMY_BULLET_SPEED * dt;
      if (b.y > GAME_HEIGHT) b.destroy();
    }
  }

  private moveEnemies(dt: number) {
    const alive = this.enemies.filter(e => e.active);
    if (!alive.length) return;

    const speedMultiplier = (COLS * ROWS) / Math.max(1, alive.length);
    const speed = this.enemySpeed * speedMultiplier;
    const newOffsetX = this.gridOffsetX + this.enemyDir * speed * dt;

    const cols = alive.map(e => e.getData('col') as number);
    const minCol = Math.min(...cols);
    const maxCol = Math.max(...cols);
    const leftmost  = this.gridStartX + minCol * CELL_W + newOffsetX - CELL_W / 2;
    const rightmost = this.gridStartX + maxCol * CELL_W + newOffsetX + CELL_W / 2;

    if (leftmost < GRID_MARGIN_X || rightmost > GAME_WIDTH - GRID_MARGIN_X) {
      this.gridOffsetY += ENEMY_DESCEND_STEP;
      this.enemyDir *= -1;
    } else {
      this.gridOffsetX = newOffsetX;
    }

    for (const enemy of alive) {
      const col = enemy.getData('col') as number;
      const row = enemy.getData('row') as number;
      enemy.setPosition(
        this.gridStartX + col * CELL_W + this.gridOffsetX,
        GRID_START_Y + CELL_H / 2 + row * CELL_H + this.gridOffsetY,
      );
    }
  }

  // ── enemy fire ────────────────────────────────────────────────────────────

  private tickEnemyFire(delta: number) {
    this.fireTimer -= delta;
    if (this.fireTimer <= 0) {
      this.enemyFire();
      this.fireTimer = this.fireInterval * (0.5 + Math.random());
    }
  }

  private enemyFire() {
    const alive = this.enemies.filter(e => e.active);
    if (!alive.length) return;

    // bottom enemy of a random column
    const byCol = new Map<number, Phaser.GameObjects.Image>();
    for (const e of alive) {
      const col = e.getData('col') as number;
      const row = e.getData('row') as number;
      const cur = byCol.get(col);
      if (!cur || (cur.getData('row') as number) < row) byCol.set(col, e);
    }

    const shooter = Phaser.Math.RND.pick([...byCol.values()]);
    const b = this.add.image(shooter.x, shooter.y + CELL_H / 2, 'bullet-enemy').setDepth(3);
    this.enemyBullets.push(b);
  }

  // ── collisions ────────────────────────────────────────────────────────────

  private checkBulletEnemyCollisions() {
    const activeBullets = this.playerBullets.filter(b => b.active);
    const hw = (ICON_SIZE + 10) / 2;

    for (const bullet of activeBullets) {
      if (!bullet.active) continue;
      const bx = bullet.x, by = bullet.y;

      for (const enemy of this.enemies) {
        if (!enemy.active) continue;
        if (
          bx + 2 > enemy.x - hw && bx - 2 < enemy.x + hw &&
          by + 6 > enemy.y - hw && by - 6 < enemy.y + hw
        ) {
          this.hitEnemy(enemy, bullet);
          break;
        }
      }
    }
  }

  private hitEnemy(enemy: Phaser.GameObjects.Image, bullet: Phaser.GameObjects.Image) {
    if (!enemy.active) return;
    enemy.setActive(false); // prevent double-hit

    const points = enemy.getData('points') as number;
    const name = enemy.getData('iconName') as string;
    this.score += points;
    playGameSound('enemyHit');

    // score popup
    const popup = this.add.text(enemy.x, enemy.y - 4, `+${points}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '16px',
      color: '#ffff00',
    }).setOrigin(0.5).setDepth(10);
    this.tweens.add({
      targets: popup, y: enemy.y - 38, alpha: 0, duration: 650,
      onComplete: () => popup.destroy(),
    });

    // name flash
    const label = this.add.text(enemy.x, enemy.y + 14, name, {
      fontFamily: 'Arial, sans-serif', fontSize: '10px', color: '#aaaaff',
    }).setOrigin(0.5).setDepth(10);
    this.tweens.add({
      targets: label, y: enemy.y + 32, alpha: 0, duration: 800,
      onComplete: () => label.destroy(),
    });

    // explosion
    this.tweens.add({
      targets: enemy, scaleX: 1.7, scaleY: 1.7, alpha: 0, duration: 280,
      onComplete: () => { enemy.destroy(); this.checkWaveCleared(); },
    });

    bullet.destroy();
  }

  private checkEnemyBulletPlayer() {
    const px = this.player.x, py = this.player.y;
    for (const bullet of this.enemyBullets) {
      if (!bullet.active) continue;
      if (
        bullet.x + 2 > px - PLAYER_HITBOX_HALF_WIDTH && bullet.x - 2 < px + PLAYER_HITBOX_HALF_WIDTH &&
        bullet.y + 6 > py - PLAYER_HITBOX_HALF_HEIGHT && bullet.y - 6 < py + PLAYER_HITBOX_HALF_HEIGHT
      ) {
        bullet.destroy();
        this.playerHit();
        break;
      }
    }
  }

  private checkEnemyReachBottom() {
    const dangerY = this.player.y - PLAYER_HITBOX_HALF_HEIGHT - 8;
    for (const enemy of this.enemies) {
      if (enemy.active && enemy.y + CELL_H / 2 >= dangerY) {
        this.endGame(false);
        return;
      }
    }
  }

  // ── player hit / game flow ────────────────────────────────────────────────

  private tickInvincibility(delta: number) {
    if (!this.isInvincible) return;
    this.invincibleTimer -= delta;
    if (this.invincibleTimer <= 0) {
      this.isInvincible = false;
      this.player.setAlpha(1);
    } else {
      this.player.setAlpha(Math.sin(this.invincibleTimer / 140) > 0 ? 1 : 0.2);
    }
  }

  private playerHit() {
    this.lives = Math.max(0, this.lives - 1);
    playGameSound('playerHit');
    this.isInvincible = true;
    this.invincibleTimer = INVINCIBILITY_MS;

    const flash = this.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xff0000, 0.4,
    ).setDepth(20);
    this.tweens.add({
      targets: flash, alpha: 0, duration: 280,
      onComplete: () => flash.destroy(),
    });

    if (this.lives <= 0) this.endGame(false);
  }

  private checkWaveCleared() {
    if (!this.gameActive) return;
    if (this.enemies.filter(e => e.active).length > 0) return;

    this.gameActive = false;

    if (this.wave >= TOTAL_WAVES) {
      this.time.delayedCall(700, () => this.endGame(true));
      return;
    }

    playGameSound('waveClear');
    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'WAVE CLEARED!', {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '36px',
      color: '#00ff88',
      stroke: '#004422',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(10);

    this.time.delayedCall(1400, () => {
      text.destroy();
      this.scene.start('Game', { wave: this.wave + 1, score: this.score, lives: this.lives });
    });
  }

  private endGame(victory: boolean) {
    if (!this.gameActive && !victory) return;
    this.gameActive = false;
    for (const b of [...this.playerBullets, ...this.enemyBullets]) {
      if (b.active) b.destroy();
    }
    this.time.delayedCall(600, () => {
      this.scene.start('GameOver', { score: this.score, victory, wave: this.wave });
    });
  }
}
