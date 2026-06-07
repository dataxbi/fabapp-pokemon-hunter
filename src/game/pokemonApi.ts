import { ENEMY_COUNT, ENEMY_SCORE_VALUES, POKEMON_POOL_MAX_ID } from '@/game/config';

const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2/pokemon';
const REQUEST_TIMEOUT_MS = 8000;
const ENEMY_TEXTURE_KEY_PREFIX = 'enemy-pokemon';

interface PokemonApiResponse {
  id: number;
  name: string;
  sprites: {
    front_default?: string | null;
    other?: {
      dream_world?: {
        front_default?: string | null;
      };
      ['official-artwork']?: {
        front_default?: string | null;
      };
    };
  };
}

export interface EnemyPokemon {
  id: number;
  name: string;
  points: number;
  textureKey: string;
  spriteUrl: string;
}

export function getEnemyTextureKey(index: number) {
  return `${ENEMY_TEXTURE_KEY_PREFIX}-${index}`;
}

export async function fetchRandomEnemyRoster(count = ENEMY_COUNT): Promise<EnemyPokemon[]> {
  if (count > POKEMON_POOL_MAX_ID) {
    throw new Error(`Requested ${count} Pokemon, but the pool only supports ${POKEMON_POOL_MAX_ID}.`);
  }

  const usedIds = new Set<number>();
  const pokemon: Array<Omit<EnemyPokemon, 'points' | 'textureKey'>> = [];
  let attempts = 0;

  while (pokemon.length < count && attempts < 8) {
    const needed = count - pokemon.length;
    const batchIds = pickRandomIds(Math.min(needed * 2, POKEMON_POOL_MAX_ID - usedIds.size), usedIds);
    if (!batchIds.length) break;

    const batch = await Promise.allSettled(batchIds.map(id => fetchPokemon(id)));
    for (const result of batch) {
      if (result.status !== 'fulfilled') continue;
      pokemon.push(result.value);
      if (pokemon.length === count) break;
    }

    attempts += 1;
  }

  if (pokemon.length < count) {
    throw new Error('PokeAPI did not return enough Pokemon with valid sprites for this match.');
  }

  return shuffle([...pokemon])
    .slice(0, count)
    .map((entry, index) => ({
      ...entry,
      points: ENEMY_SCORE_VALUES[index] ?? 10,
      textureKey: getEnemyTextureKey(index),
    }));
}

async function fetchPokemon(id: number): Promise<Omit<EnemyPokemon, 'points' | 'textureKey'>> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${POKEAPI_BASE_URL}/${id}`, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`PokeAPI returned ${response.status} for pokemon ${id}.`);
    }

    const data = await response.json() as PokemonApiResponse;
    const spriteUrl = pickSpriteUrl(data);
    if (!spriteUrl) {
      throw new Error(`Pokemon ${data.name} has no usable sprite in PokeAPI.`);
    }

    return {
      id: data.id,
      name: prettifyPokemonName(data.name),
      spriteUrl,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function pickSpriteUrl(data: PokemonApiResponse) {
  return data.sprites.other?.['official-artwork']?.front_default
    ?? data.sprites.other?.dream_world?.front_default
    ?? data.sprites.front_default
    ?? null;
}

function pickRandomIds(count: number, usedIds: Set<number>) {
  const ids: number[] = [];
  while (ids.length < count && usedIds.size < POKEMON_POOL_MAX_ID) {
    const id = Math.floor(Math.random() * POKEMON_POOL_MAX_ID) + 1;
    if (usedIds.has(id)) continue;
    usedIds.add(id);
    ids.push(id);
  }
  return ids;
}

function prettifyPokemonName(name: string) {
  return name
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function shuffle<T>(items: T[]) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}
