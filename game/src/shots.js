// Emberwood screenshot presets: deterministic scenes for the maker's own shots.
// The game reads ?shot=title|day|night|camp and sets the scene up; play still works.
import { TUNING } from './config.js';

export function applyShotPreset(game, shot) {
  const world = game.world;
  const player = game.player;
  if (shot === 'title') {
    game.state = 'title';
    return;
  }
  game.state = 'playing';
  player.x = TUNING.worldWidth / 2;
  player.y = TUNING.worldHeight / 2;
  if (shot === 'day') {
    world.time = 0.2;
    world.day = 1;
    player.pack = { wood: 6, stone: 4, berries: 5 };
    player.health = 92;
    player.hunger = 78;
    game.hud.say('Chop trees, mine stone, pick berries — press E to gather');
  } else if (shot === 'night') {
    world.time = 0.68;
    world.day = 1;
    player.pack = { wood: 9, stone: 6, berries: 3 };
    player.health = 64;
    player.hunger = 41;
    game.threats.spawnWolfNear(player, world);
    game.threats.spawnWolfNear(player, world);
    game.threats.spawnWolfNear(player, world);
    game.hud.flash('🌙 Night falls — the wolves are hunting!');
  } else if (shot === 'camp') {
    world.time = 0.6;
    world.day = 2;
    player.pack = { wood: 12, stone: 8, berries: 6 };
    player.health = 88;
    player.hunger = 66;
    world.build('campfire', player.x + 90, player.y + 40, player.pack, { wood: 0, stone: 0 });
    world.build('campfire', player.x - 140, player.y - 90, player.pack, { wood: 0, stone: 0 });
    world.build('wall', player.x + 170, player.y - 60, player.pack, { wood: 0 });
    world.build('wall', player.x + 170, player.y + 10, player.pack, { wood: 0 });
    world.build('wall', player.x + 170, player.y + 80, player.pack, { wood: 0 });
    world.build('torch', player.x - 60, player.y + 120, player.pack, { wood: 0, berries: 0 });
    game.hud.say('Your camp holds — fire, walls and light against the dark');
  }
}
