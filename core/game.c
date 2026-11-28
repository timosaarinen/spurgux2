/* SPDX-License-Identifier: MIT */
#include "game.h"
#include "locations.h"

_Static_assert(sizeof(unsigned) == 4, "The host ABI requires 32-bit unsigned");

#define WORLD_CELLS (GAME_WORLD_WIDTH * GAME_WORLD_HEIGHT)
#define VIEW_CELLS (GAME_VIEW_WIDTH * GAME_VIEW_HEIGHT)
#define DRUNK_MAX 100
#define DRINK_GAIN 55
#define DRINK_PRICE 3

enum Item { ITEM_NONE = 0, ITEM_DRINK, ITEM_MONEY, ITEM_WHISKY };

typedef struct {
    int x, y, zone, drunk, drinks, money, turns, outcome, event;
    int return_x, return_y;
    unsigned seed;
} GameState;

static GameState state;
static unsigned char streets[WORLD_CELLS];
static unsigned char street_items[WORLD_CELLS];
static unsigned char shop[VIEW_CELLS];
static unsigned char cellar[VIEW_CELLS];
static unsigned char cellar_items[VIEW_CELLS];
static unsigned frame[VIEW_CELLS];

static int absolute(int x) { return x < 0 ? -x : x; }
static int clamp(int n, int low, int high) {
    return n < low ? low : (n > high ? high : n);
}

static unsigned random_next(unsigned *rng) {
    unsigned x = *rng;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    *rng = x;
    return x;
}

static int width(int zone) {
    return zone == ZONE_STREET ? GAME_WORLD_WIDTH : GAME_VIEW_WIDTH;
}

static int height(int zone) {
    return zone == ZONE_STREET ? GAME_WORLD_HEIGHT : GAME_VIEW_HEIGHT;
}

static unsigned char *map_for(int zone) {
    return zone == ZONE_STREET ? streets : (zone == ZONE_SHOP ? shop : cellar);
}

static unsigned char *items_for(int zone) {
    return zone == ZONE_STREET ? street_items :
           (zone == ZONE_CELLAR ? cellar_items : (unsigned char *)0);
}

static int tile_at(int zone, int x, int y) {
    if (zone < ZONE_STREET || zone > ZONE_CELLAR ||
        x < 0 || y < 0 || x >= width(zone) || y >= height(zone)) return '#';
    return map_for(zone)[y * width(zone) + x];
}

static int walkable(int zone, int x, int y) {
    int tile = tile_at(zone, x, y);
    return tile == '.' || tile == '"' || tile == '+' || tile == ':';
}

static void set_street(int x, int y, int tile) {
    if (x > 0 && x < GAME_WORLD_WIDTH - 1 &&
        y > 0 && y < GAME_WORLD_HEIGHT - 1)
        streets[y * GAME_WORLD_WIDTH + x] = (unsigned char)tile;
}

static void rectangle(int x0, int y0, int x1, int y1, int tile) {
    int x, y;
    for (y = y0; y <= y1; ++y)
        for (x = x0; x <= x1; ++x) set_street(x, y, tile);
}

static void land_rectangle(int x0, int y0, int x1, int y1, int tile) {
    int x, y;
    for (y = y0; y <= y1; ++y)
        for (x = x0; x <= x1; ++x)
            if (tile_at(ZONE_STREET, x, y) != '~') set_street(x, y, tile);
}

static void lake(int cx, int cy, int rx, int ry) {
    int x, y;
    for (y = cy - ry; y <= cy + ry; ++y)
        for (x = cx - rx; x <= cx + rx; ++x)
            if ((x-cx)*(x-cx)*ry*ry + (y-cy)*(y-cy)*rx*rx <= rx*rx*ry*ry)
                set_street(x, y, '~');
}

/* Bresenham street strokes preserve water unless an explicit bridge is drawn. */
static void road(int x0, int y0, int x1, int y1, int radius) {
    int dx = absolute(x1 - x0), sx = x0 < x1 ? 1 : -1;
    int dy = -absolute(y1 - y0), sy = y0 < y1 ? 1 : -1;
    int err = dx + dy;
    for (;;) {
        int e2;
        land_rectangle(x0-radius, y0-radius, x0+radius, y0+radius, '.');
        if (x0 == x1 && y0 == y1) break;
        e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
    }
}

static void place_near(int x, int y, int item) {
    int r, dx, dy;
    for (r = 0; r < 8; ++r) {
        for (dy = -r; dy <= r; ++dy) {
            for (dx = -r; dx <= r; ++dx) {
                int px = x + dx, py = y + dy;
                if (px < 1 || py < 1 || px >= GAME_WORLD_WIDTH-1 ||
                    py >= GAME_WORLD_HEIGHT-1) continue;
                if (walkable(ZONE_STREET, px, py) &&
                    tile_at(ZONE_STREET, px, py) != '+' &&
                    !street_items[py * GAME_WORLD_WIDTH + px] &&
                    (px != START_X || py != START_Y)) {
                    street_items[py * GAME_WORLD_WIDTH + px] = (unsigned char)item;
                    return;
                }
            }
        }
    }
}

static void make_streets(unsigned seed) {
    int x, y, i;
    unsigned rng = seed ? seed : 1;
    /* Schematic shoreline: open sea east and south, with a southern peninsula. */
    for (y = 0; y < GAME_WORLD_HEIGHT; ++y) {
        int west = y < 60 ? 5 : 5 + (y - 60) / 2;
        int east = 143 - y / 7;
        if (y > 82) { west += (y-82)*3; east -= (y-82)*4; }
        for (x = 0; x < GAME_WORLD_WIDTH; ++x) {
            int land = y > 0 && y < 92 && x >= west && x <= east;
            streets[y * GAME_WORLD_WIDTH + x] = land ? '.' : '~';
            street_items[y * GAME_WORLD_WIDTH + x] = ITEM_NONE;
        }
    }
    /* City blocks are hand laid out on a coarse grid, then cut by named routes. */
    for (y = 5; y < 83; y += 8)
        for (x = 11; x < 134; x += 12)
            land_rectangle(x, y, x+8, y+4, '#');

    land_rectangle(26, 20, 43, 52, '"'); /* Hesperian puisto */
    land_rectangle(65, 48, 91, 59, '"'); /* Kaisaniemen puisto */
    land_rectangle(75, 9, 88, 17, '"');  /* Kallio church park */
    lake(55, 35, 12, 17);              /* Töölönlahti */
    lake(79, 33, 15, 9);               /* Eläintarhanlahti */
    lake(91, 44, 28, 7);               /* Kaisaniemenlahti */
    rectangle(116, 40, 143, 48, '~');   /* Siltavuorensalmi to sea */
    rectangle(94, 31, 112, 39, '.');    /* Siltasaari / Hakaniemi */
    rectangle(98, 39, 101, 54, ':');    /* Pitkäsilta, the main crossing */

    road(32, 10, 46, 61, 1);           /* Mannerheimintie */
    road(46, 61, 54, 82, 1);
    road(68, 19, 127, 19, 1);          /* Helsinginkatu */
    road(96, 36, 123, 12, 1);          /* Hämeentie */
    road(83, 11, 98, 30, 1);           /* Kallio to Hakaniemi */
    road(98, 29, 99, 39, 1);           /* Siltasaarenkatu */
    road(99, 52, 77, 66, 1);           /* Kaisaniemenkatu */
    road(105, 53, 105, 81, 1);         /* Unioninkatu */
    road(39, 66, 119, 66, 1);          /* Kaivokatu */
    road(45, 73, 122, 73, 1);          /* Aleksanterinkatu */
    road(62, 54, 62, 83, 1);

    land_rectangle(70, 63, 87, 68, '.'); /* Rautatientori */
    land_rectangle(104, 66, 119, 73, '.'); /* Senaatintori */
    land_rectangle(81, 76, 112, 79, '"'); /* Esplanadi */
    road(79, 78, 124, 78, 0);
    land_rectangle(110, 79, 124, 81, '.'); /* Kauppatori */
    rectangle(125, 74, 142, 87, '~');    /* Eteläsatama */
    rectangle(61, 59, 77, 64, '#');      /* station footprint */
    road(60, 65, 86, 65, 0);

    rectangle(52, 68, 63, 72, '#');      /* the first enterable shop */
    set_street(SHOP_DOOR_X, SHOP_DOOR_Y, '+');
    set_street(SHOP_DOOR_X, SHOP_DOOR_Y+1, '.');
    rectangle(112, 15, 126, 21, '#');    /* the second enterable building */
    set_street(CELLAR_DOOR_X, CELLAR_DOOR_Y, '+');
    land_rectangle(112, 22, 127, 23, '.');
    road(110, 23, 127, 23, 0);
    set_street(START_X, START_Y, '.');

    /* Useful supplies on the centre-to-north route; additional coins vary by seed. */
    place_near(80, 66, ITEM_DRINK);
    place_near(89, 58, ITEM_MONEY);
    place_near(99, 52, ITEM_DRINK);
    place_near(99, 37, ITEM_DRINK);
    place_near(106, 29, ITEM_MONEY);
    place_near(109, 23, ITEM_DRINK);
    place_near(43, 66, ITEM_DRINK);
    place_near(30, 48, ITEM_DRINK);
    place_near(106, 72, ITEM_MONEY);
    place_near(87, 78, ITEM_DRINK);
    for (i = 0; i < 18; ++i) {
        x = 21 + (int)(random_next(&rng) % 106);
        y = 11 + (int)(random_next(&rng) % 70);
        place_near(x, y, (i % 3) == 0 ? ITEM_DRINK : ITEM_MONEY);
    }
}

static void make_rooms(void) {
    int x, y;
    for (y = 0; y < GAME_VIEW_HEIGHT; ++y) {
        for (x = 0; x < GAME_VIEW_WIDTH; ++x) {
            int wall = x == 23 || x == 57 || y == 3 || y == 21;
            int inside = x >= 23 && x <= 57 && y >= 3 && y <= 21;
            int t = inside ? (wall ? '#' : '.') : ' ';
            int at = y * GAME_VIEW_WIDTH + x;
            shop[at] = cellar[at] = (unsigned char)t;
            cellar_items[at] = ITEM_NONE;
        }
    }
    for (y = 8; y <= 15; ++y) {
        shop[y * GAME_VIEW_WIDTH + 29] = '#';
        shop[y * GAME_VIEW_WIDTH + 30] = '#';
        shop[y * GAME_VIEW_WIDTH + 36] = '#';
        shop[y * GAME_VIEW_WIDTH + 37] = '#';
    }
    for (x = 44; x <= 53; ++x) shop[8 * GAME_VIEW_WIDTH + x] = '=';
    for (y = 9; y < 18; ++y) cellar[y * GAME_VIEW_WIDTH + 44] = '#';
    for (x = 29; x < 40; ++x) cellar[12 * GAME_VIEW_WIDTH + x] = '#';
    shop[INTERIOR_DOOR_Y * GAME_VIEW_WIDTH + INTERIOR_DOOR_X] = '+';
    cellar[INTERIOR_DOOR_Y * GAME_VIEW_WIDTH + INTERIOR_DOOR_X] = '+';
    cellar_items[WHISKY_Y * GAME_VIEW_WIDTH + WHISKY_X] = ITEM_WHISKY;
}

GAME_API int game_abi_version(void) { return 1; }

GAME_API void game_init(unsigned seed) {
    state.x = START_X;
    state.y = START_Y;
    state.zone = ZONE_STREET;
    state.drunk = 70;
    state.drinks = 2;
    state.money = 6;
    state.turns = 0;
    state.outcome = OUTCOME_PLAYING;
    state.event = EVENT_START;
    state.return_x = START_X;
    state.return_y = START_Y;
    state.seed = seed;
    make_streets(seed);
    make_rooms();
}

static void advance_turn(void) {
    ++state.turns;
    if (state.drunk > 0) --state.drunk;
    /* Finding the bottle completes the turn, even on the final unit of meter. */
    if (state.drunk == 0 && state.outcome != OUTCOME_WON) {
        state.outcome = OUTCOME_DEAD;
        state.event = EVENT_SOBER;
    }
}

static void collect(void) {
    unsigned char *items = items_for(state.zone);
    int at, item;
    if (!items) return;
    at = state.y * width(state.zone) + state.x;
    item = items[at];
    if (item == ITEM_NONE) return;
    items[at] = ITEM_NONE;
    if (item == ITEM_DRINK) {
        ++state.drinks;
        state.event = EVENT_DRINK_FOUND;
    } else if (item == ITEM_MONEY) {
        state.money += 2;
        state.event = EVENT_MONEY_FOUND;
    } else if (item == ITEM_WHISKY) {
        state.outcome = OUTCOME_WON;
        state.event = EVENT_WHISKY_FOUND;
    }
}

GAME_API int game_action(int action) {
    static const int dx[4] = { 0, 1, 0, -1 };
    static const int dy[4] = { -1, 0, 1, 0 };
    if (state.outcome != OUTCOME_PLAYING) return 0;
    if (action >= ACTION_UP && action <= ACTION_LEFT) {
        int nx = state.x + dx[action], ny = state.y + dy[action];
        if (!walkable(state.zone, nx, ny)) {
            state.event = EVENT_BLOCKED;
            return 0;
        }
        if (tile_at(state.zone, nx, ny) == '+') {
            if (state.zone == ZONE_STREET) {
                state.return_x = state.x;
                state.return_y = state.y;
                state.zone = (nx == SHOP_DOOR_X && ny == SHOP_DOOR_Y) ?
                             ZONE_SHOP : ZONE_CELLAR;
                state.x = INTERIOR_DOOR_X;
                state.y = INTERIOR_DOOR_Y - 1;
                state.event = state.zone == ZONE_SHOP ? EVENT_ENTER_SHOP : EVENT_ENTER_CELLAR;
            } else {
                state.zone = ZONE_STREET;
                state.x = state.return_x;
                state.y = state.return_y;
                state.event = EVENT_EXIT;
            }
        } else {
            state.x = nx;
            state.y = ny;
            state.event = EVENT_MOVED;
            collect();
        }
        advance_turn();
        return 1;
    }
    if (action == ACTION_DRINK) {
        if (state.drinks <= 0) {
            state.event = EVENT_NO_DRINK;
            return 0;
        }
        --state.drinks;
        state.drunk = clamp(state.drunk + DRINK_GAIN, 0, DRUNK_MAX);
        state.event = EVENT_DRANK;
    } else if (action == ACTION_INTERACT) {
        if (state.zone != ZONE_SHOP) {
            state.event = EVENT_NOTHING;
            return 0;
        }
        if (state.money < DRINK_PRICE) {
            state.event = EVENT_NO_MONEY;
            return 0;
        }
        state.money -= DRINK_PRICE;
        ++state.drinks;
        state.event = EVENT_BOUGHT;
    } else if (action == ACTION_WAIT) {
        state.event = EVENT_WAITED;
    } else {
        return 0;
    }
    advance_turn();
    return 1;
}

static int district(void) {
    if (state.zone == ZONE_SHOP) return DISTRICT_SHOP;
    if (state.zone == ZONE_CELLAR) return DISTRICT_CELLAR;
    if (state.y < 30) return state.x > 108 ? DISTRICT_SORNAINEN :
        (state.x > 68 ? DISTRICT_KALLIO : DISTRICT_TOOLO);
    if (state.y < 47) return state.x >= 90 ? DISTRICT_HAKANIEMI : DISTRICT_TOOLO;
    if (state.y < 60) return state.x >= 65 ? DISTRICT_KAISANIEMI : DISTRICT_TOOLO;
    if (state.y >= 76) return DISTRICT_KAARTINKAUPUNKI;
    if (state.x < 64) return DISTRICT_KAMPPI;
    return state.x > 102 ? DISTRICT_KRUUNUNHAKA : DISTRICT_KLUUVI;
}

static int view_x(void) {
    return state.zone == ZONE_STREET ?
        clamp(state.x - GAME_VIEW_WIDTH / 2, 0, GAME_WORLD_WIDTH - GAME_VIEW_WIDTH) : 0;
}

static int view_y(void) {
    return state.zone == ZONE_STREET ?
        clamp(state.y - GAME_VIEW_HEIGHT / 2, 0, GAME_WORLD_HEIGHT - GAME_VIEW_HEIGHT) : 0;
}

GAME_API int game_stat(int key) {
    switch (key) {
    case STAT_X: return state.x;
    case STAT_Y: return state.y;
    case STAT_ZONE: return state.zone;
    case STAT_DRUNK: return state.drunk;
    case STAT_DRUNK_MAX: return DRUNK_MAX;
    case STAT_DRINKS: return state.drinks;
    case STAT_MONEY: return state.money;
    case STAT_TURNS: return state.turns;
    case STAT_OUTCOME: return state.outcome;
    case STAT_EVENT: return state.event;
    case STAT_DISTRICT: return district();
    case STAT_SEED: return (int)state.seed;
    case STAT_VIEW_X: return view_x();
    case STAT_VIEW_Y: return view_y();
    case STAT_WORLD_WIDTH: return GAME_WORLD_WIDTH;
    case STAT_WORLD_HEIGHT: return GAME_WORLD_HEIGHT;
    default: return -1;
    }
}

static unsigned pixel(int character, unsigned color) {
    return ((unsigned)character & 255u) | ((color & 15u) << 8);
}

static unsigned terrain_pixel(int tile, int wx, int wy) {
    if (tile == '~') return pixel('~', ((wx + wy * 3) % 11) < 2 ? 9 : 1);
    if (tile == '#') return pixel('#', ((wx + wy) % 5) == 0 ? 7 : 8);
    if (tile == '"') return pixel('"', ((wx*3 + wy) % 5) == 0 ? 10 : 2);
    if (tile == '+') return pixel('+', 14);
    if (tile == ':') return pixel(':', 11);
    if (tile == '=') return pixel('=', 6);
    if (tile == '.') return pixel('.', 8);
    return pixel(' ', 0);
}

static void text_at(int x, int y, const char *text, unsigned color) {
    int i;
    if (y < 0 || y >= GAME_VIEW_HEIGHT) return;
    for (i = 0; text[i]; ++i)
        if (x+i >= 0 && x+i < GAME_VIEW_WIDTH)
            frame[y * GAME_VIEW_WIDTH + x+i] = pixel(text[i], color);
}

static void put_at(int x, int y, int character, unsigned color) {
    if (x >= 0 && x < GAME_VIEW_WIDTH && y >= 0 && y < GAME_VIEW_HEIGHT)
        frame[y * GAME_VIEW_WIDTH + x] = pixel(character, color);
}

GAME_API unsigned *game_render(int overview) {
    int x, y, i;
    int vx = view_x(), vy = view_y();
    if (overview && state.zone == ZONE_STREET) {
        for (y = 0; y < GAME_VIEW_HEIGHT; ++y) {
            for (x = 0; x < GAME_VIEW_WIDTH; ++x) {
                int water = 0, trees = 0, walls = 0, dx, dy;
                for (dy = 0; dy < 4; ++dy) {
                    for (dx = 0; dx < 2; ++dx) {
                        int t = tile_at(ZONE_STREET, x*2+dx, y*4+dy);
                        water += t == '~'; trees += t == '"'; walls += t == '#';
                    }
                }
                frame[y * GAME_VIEW_WIDTH+x] = terrain_pixel(
                    water >= 4 ? '~' : (trees >= 3 ? '"' : (walls >= 4 ? '#' : '.')), x, y);
            }
        }
        for (i = 0; i < (int)(sizeof(overview_labels)/sizeof(overview_labels[0])); ++i)
            text_at(overview_labels[i].x, overview_labels[i].y,
                    overview_labels[i].name, overview_labels[i].color);
        put_at(49, 11, ':', 11); /* show the narrow bridge despite downsampling */
        put_at(50, 12, ':', 11);
        put_at(SHOP_DOOR_X/2, SHOP_DOOR_Y/4, '+', 14);
        put_at(CELLAR_DOOR_X/2, CELLAR_DOOR_Y/4, '+', 14);
        put_at(state.x/2, state.y/4, '@', 14);
        return frame;
    }

    for (y = 0; y < GAME_VIEW_HEIGHT; ++y)
        for (x = 0; x < GAME_VIEW_WIDTH; ++x)
            frame[y * GAME_VIEW_WIDTH+x] = terrain_pixel(tile_at(state.zone, vx+x, vy+y), vx+x, vy+y);

    if (state.zone == ZONE_STREET) {
        for (i = 0; i < (int)(sizeof(street_labels)/sizeof(street_labels[0])); ++i)
            text_at(street_labels[i].x-vx, street_labels[i].y-vy,
                    street_labels[i].name, street_labels[i].color);
    } else if (state.zone == ZONE_SHOP) {
        text_at(46, 6, "!  3 EUR", 13);
    }
    /* Dynamic items and doors are drawn over labels; the player is always last. */
    for (y = 0; y < GAME_VIEW_HEIGHT; ++y) {
        for (x = 0; x < GAME_VIEW_WIDTH; ++x) {
            unsigned char *items = items_for(state.zone);
            int wx = vx+x, wy = vy+y;
            int item = items ? items[wy * width(state.zone) + wx] : ITEM_NONE;
            if (tile_at(state.zone, wx, wy) == '+') put_at(x, y, '+', 14);
            if (item == ITEM_DRINK) put_at(x, y, '!', 13);
            else if (item == ITEM_MONEY) put_at(x, y, '$', 14);
            else if (item == ITEM_WHISKY) put_at(x, y, '&', 15);
        }
    }
    put_at(state.x-vx, state.y-vy, '@', state.outcome == OUTCOME_DEAD ? 12 : 14);
    return frame;
}

#ifdef GAME_TEST
int game_test_tile(int zone, int x, int y) { return tile_at(zone, x, y); }
int game_test_walkable(int zone, int x, int y) { return walkable(zone, x, y); }
int game_test_item(int zone, int x, int y) {
    unsigned char *items;
    if (zone < 0 || zone > ZONE_CELLAR || x < 0 || y < 0 ||
        x >= width(zone) || y >= height(zone)) return -1;
    items = items_for(zone);
    return items ? items[y * width(zone) + x] : ITEM_NONE;
}
void game_test_set_position(int zone, int x, int y) {
    state.zone = zone; state.x = x; state.y = y;
}
void game_test_set_drunk(int amount) { state.drunk = clamp(amount, 0, DRUNK_MAX); }
#endif
