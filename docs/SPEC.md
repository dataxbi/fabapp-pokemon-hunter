# Pokemon Hunter — Especificación del juego

> **Autores:** Nelson López (especificación) · GitHub Copilot (implementación)

---

## 1. Visión general

**Pokemon Hunter** es un juego tipo Space Invaders embebido en la `HomePage` de una aplicación publicada en Microsoft Fabric.  
El juego es 100% cliente: no requiere backend propio y se ejecuta íntegramente en el navegador.

La aplicación base usa el framework **Rayfin** para autenticación con Microsoft Fabric (SSO).  
El juego solo es accesible a usuarios autenticados (el auth guard de Rayfin permanece intacto).

---

## 2. Stack técnico

| Elemento | Tecnología |
|---|---|
| Framework app | React 19 + Vite 7 + TypeScript |
| Auth | Rayfin (`@microsoft/rayfin-auth-provider-fabric`) |
| Motor de juego | **Phaser 3** |
| Estilos | Tailwind CSS 4 |
| Despliegue | Microsoft Fabric (Static Web App) |

---

## 3. Recursos gráficos

La imagen del hunter usada como personaje del jugador está en un archivo local:

```
src/assets/images/pokemon_hunter_j.png
```

Incluir este logo de dataXbi en l apantalla de inicio:

```
src/assets/images/logo.jpg
```

### 3.1 Pokemon usados como enemigos (~20 por partida)

En cada partida se seleccionan de forma aleatoria unos 20 Pokemon desde la [PokeAPI](https://pokeapi.co/). El juego usa sus sprites oficiales para mostrarlos en la oleada.

| Nombre | Puntos por kill |
|---|---|
| Pokemon aleatorio | 30 / 20 / 10 según su slot |

---

## 4. Mecánicas del juego

### 4.1 Jugador
- Imagen del hunter en la parte inferior de la pantalla.
- **Movimiento:** teclas de flecha izquierda/derecha o A/D.
- **Disparo:** barra espaciadora o flecha arriba. Máximo 2 balas activas simultáneas.
- **Vidas:** 3 vidas. Se pierde una vida al ser impactado por bala enemiga.

### 4.2 Enemigos (Pokemon desde PokeAPI)
- Formación en bloque de **5 columnas × 4 filas** (20 enemigos por oleada).
- El bloque se mueve horizontalmente; al tocar el borde, desciende un escalón y cambia de dirección.
- La velocidad de movimiento aumenta al reducirse el número de enemigos vivos.
- Los enemigos disparan de forma aleatoria hacia abajo.
- Si un enemigo llega al nivel del hunter, se pierde la partida.

### 4.3 Oleadas
| Oleada | Velocidad base | Cadencia disparos enemigos |
|---|---|---|
| 1 | Lenta | Baja |
| 2 | Media | Media |
| 3 | Rápida | Alta |

- Tras superar las 3 oleadas se muestra la pantalla de victoria.
- Entre oleadas se muestra un breve mensaje de "Oleada X / 3".

### 4.4 Puntuación
- Cada Pokemon eliminado suma puntos según la tabla del apartado 3.1.
- El score se muestra en el HUD durante la partida y en la pantalla de fin.

### 4.5 Condición de derrota
- El jugador pierde todas las vidas, **o**
- Un Pokemon alcanza la fila del hunter.

### 4.6 Sonido
- El juego incluye **solo efectos de sonido**; no hay música de fondo.
- Se reproducen SFX cortos para:
  - disparo del jugador,
  - impacto sobre enemigo,
  - impacto sobre el jugador,
  - limpieza de oleada,
  - victoria,
  - derrota.
- El audio se activa dentro de Phaser y arranca con la primera interacción del usuario para evitar bloqueos del navegador.

---

## 5. Pantallas

| Pantalla | Descripción |
|---|---|
| **Menú** | Logo dataxbi centrado arriba, título "POKEMON HUNTER", subtítulo temático del hunter frente a los Pokemon, instrucciones de controles, `[ENTER]` para iniciar |
| **Juego** | Canvas con HUD (score arriba izquierda, vidas arriba derecha) |
| **Game Over** | Mensaje de derrota o victoria acorde al tema Pokemon + score final, `[ENTER]` para reiniciar |

---

## 6. Arquitectura de código

### 6.1 Archivos nuevos

```
src/
  game/
    audio.ts                 # Carga y reproducción de efectos de sonido
    config.ts                # Phaser.Types.Core.GameConfig
    pokemonApi.ts            # Selección aleatoria de Pokemon y resolución de sprites desde PokeAPI
    PokemonHunter.ts         # Instancia Phaser.Game y gestiona su ciclo de vida
    scenes/
      BootScene.ts           # Carga assets locales y sprites Pokemon para la partida
      MenuScene.ts           # Pantalla de inicio
      GameScene.ts           # Lógica principal del juego
      GameOverScene.ts       # Pantalla de fin
    entities/
      Player.ts              # Sprite nave del jugador
      EnemyGrid.ts           # Gestión de la formación enemiga
      Bullet.ts              # Balas del jugador y enemigas
  components/
    GameCanvas.tsx           # Wrapper React: monta/desmonta Phaser.Game en un div
```

### 6.2 Archivos modificados

| Archivo | Cambio |
|---|---|
| `package.json` | Añadir `phaser` como dependencia de producción |
| `src/pages/HomePage.tsx` | Reemplazar placeholder por `<GameCanvas />` |
| `src/game/PokemonHunter.ts` | Habilitar audio en Phaser |
| `src/game/scenes/BootScene.ts` | Cargar sprites Pokemon, la imagen local del hunter y las texturas base |
| `src/game/scenes/GameScene.ts` | Disparar SFX en eventos de juego y consumir el roster Pokemon cargado |
| `src/game/scenes/MenuScene.ts` | Mostrar preview de Pokemon y copy temático |
| `src/game/scenes/GameOverScene.ts` | Reproducir sonido de victoria o derrota y copy temático |
| `AGENTS.md` | Referencia a este documento + convención de commits |

### 6.3 Archivos que NO se tocan

- Todo lo dentro de `rayfin/`
- `src/hooks/AuthContext.tsx`
- `src/services/`
- `src/components/AuthPage.tsx`
- `src/main.tsx`
- `src/App.tsx`
- `manifest.json`, `.env.local`, `.mcp.json`

---

## 7. Convención de commits

| Tipo de cambio | Autor | Co-autor |
|---|---|---|
| Especificación / docs escritos por el usuario | `Nelson López <nelson.lopez@dataxbi.com>` | `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>` |
| Código generado por Copilot sin edición del usuario | `Copilot <223556219+Copilot@users.noreply.github.com>` | — (sin co-autor) |

---

## 8. Consideraciones adicionales

- El canvas del juego ocupa toda la pantalla disponible en la `HomePage`.
- El juego se pausa automáticamente si la pestaña pierde el foco (`visibilitychange`).
- Se respeta el `signOut` button existente en la `HomePage`.
- No se necesita persistencia: no hay localStorage ni backend para scores.
