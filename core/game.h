/* SPDX-License-Identifier: MIT
 * SpurguX 2: standalone, deterministic C11 simulation. ABI version 1.
 * No OS, allocator, floating point, imports, or host callbacks.
 */
#ifndef SPURGUX2_GAME_H
#define SPURGUX2_GAME_H

#define GAME_VIEW_WIDTH 80
#define GAME_VIEW_HEIGHT 24
#define GAME_WORLD_WIDTH 160
#define GAME_WORLD_HEIGHT 96

#if defined(__wasm__)
#define GAME_API __attribute__((visibility("default")))
#else
#define GAME_API
#endif

enum GameAction {
    ACTION_UP = 0, ACTION_RIGHT, ACTION_DOWN, ACTION_LEFT,
    ACTION_DRINK, ACTION_INTERACT, ACTION_WAIT
};

enum GameStat {
    STAT_X = 0, STAT_Y, STAT_ZONE, STAT_DRUNK, STAT_DRUNK_MAX,
    STAT_DRINKS, STAT_MONEY, STAT_TURNS, STAT_OUTCOME, STAT_EVENT,
    STAT_DISTRICT, STAT_SEED, STAT_VIEW_X, STAT_VIEW_Y,
    STAT_WORLD_WIDTH, STAT_WORLD_HEIGHT
};

enum GameZone { ZONE_STREET = 0, ZONE_SHOP, ZONE_CELLAR };
enum GameOutcome { OUTCOME_PLAYING = 0, OUTCOME_DEAD, OUTCOME_WON };

/* Numeric message IDs; all natural-language UI text lives in TypeScript. */
enum GameEvent {
    EVENT_START = 0, EVENT_MOVED, EVENT_BLOCKED, EVENT_DRINK_FOUND,
    EVENT_MONEY_FOUND, EVENT_DRANK, EVENT_NO_DRINK, EVENT_ENTER_SHOP,
    EVENT_ENTER_CELLAR, EVENT_EXIT, EVENT_BOUGHT, EVENT_NO_MONEY,
    EVENT_NOTHING, EVENT_WAITED, EVENT_SOBER, EVENT_WHISKY_FOUND
};

enum GameDistrict {
    DISTRICT_KLUUVI = 0, DISTRICT_KAMPPI, DISTRICT_KRUUNUNHAKA,
    DISTRICT_KAISANIEMI, DISTRICT_TOOLO, DISTRICT_HAKANIEMI,
    DISTRICT_KALLIO, DISTRICT_SORNAINEN, DISTRICT_KAARTINKAUPUNKI,
    DISTRICT_SHOP, DISTRICT_CELLAR
};

/* game_init preserves all 32 bits of seed. Read STAT_SEED as unsigned in JS.
 * Only accepted actions advance time; blocked movement/empty inventory/etc.
 * return 0, and may update STAT_EVENT. Successful actions return 1.
 * Once dead/won, every action returns 0 and leaves state unchanged.
 * Replaying the successful action sequence with the seed restores the run.
 */
GAME_API int game_abi_version(void);
GAME_API void game_init(unsigned seed);
GAME_API int game_action(int action);
GAME_API int game_stat(int key);

/* Static 80*24 u32 frame, row-major: ASCII in bits 0..7, DOS foreground
 * palette index in bits 8..15, background 0. Never write through this pointer.
 * overview=0: scrolling 1:1 viewport. overview=1: whole outdoor map (2x4 cells
 * per character); indoors, the current room is shown at 1:1 in either mode.
 * The host draws the 25th row; there is no screen-size-dependent simulation.
 */
GAME_API unsigned *game_render(int overview);

#ifdef GAME_TEST
/* Native-test introspection only, excluded from the WebAssembly build. */
int game_test_tile(int zone, int x, int y);
int game_test_walkable(int zone, int x, int y);
int game_test_item(int zone, int x, int y);
void game_test_set_position(int zone, int x, int y);
void game_test_set_drunk(int amount);
#endif

#endif
