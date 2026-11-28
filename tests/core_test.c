/* SPDX-License-Identifier: MIT
 * Behavioral tests for the portable simulation. Run with -DGAME_TEST.
 */
#include <assert.h>
#include <stdio.h>
#include "../core/game.h"
#include "../core/locations.h"

#define MAX_CELLS (GAME_WORLD_WIDTH * GAME_WORLD_HEIGHT)
static int queue[MAX_CELLS], parent[MAX_CELLS], via[MAX_CELLS], route[MAX_CELLS];
static const int dx[4] = { 0, 1, 0, -1 };
static const int dy[4] = { -1, 0, 1, 0 };

/* Find a playable route on the actual terrain; doors other than the target are
 * excluded because entering them changes the coordinate space. */
static int find_route(int zone, int tx, int ty) {
    int w = zone == ZONE_STREET ? GAME_WORLD_WIDTH : GAME_VIEW_WIDTH;
    int h = zone == ZONE_STREET ? GAME_WORLD_HEIGHT : GAME_VIEW_HEIGHT;
    int start = game_stat(STAT_Y) * w + game_stat(STAT_X);
    int target = ty * w + tx, head = 0, tail = 0, i, n;
    for (i = 0; i < w*h; ++i) parent[i] = -1;
    queue[tail++] = start;
    parent[start] = start;
    while (head < tail && parent[target] == -1) {
        int p = queue[head++];
        for (i = 0; i < 4; ++i) {
            int x = p%w + dx[i], y = p/w + dy[i], q;
            if (x < 0 || y < 0 || x >= w || y >= h || !game_test_walkable(zone,x,y)) continue;
            q = y*w+x;
            if (parent[q] != -1 || (q != target && game_test_tile(zone,x,y) == '+')) continue;
            parent[q] = p;
            via[q] = i;
            queue[tail++] = q;
        }
    }
    assert(parent[target] != -1 && "Required location must be reachable");
    n = 0;
    for (i = target; i != start; i = parent[i]) route[n++] = via[i];
    return n;
}

static void walk_to(int zone, int tx, int ty) {
    int n = find_route(zone, tx, ty);
    while (n > 0) {
        if (game_stat(STAT_DRUNK) <= 20) {
            assert(game_stat(STAT_DRINKS) > 0 && "Route must be survivable with available supplies");
            assert(game_action(ACTION_DRINK) == 1);
        }
        assert(game_stat(STAT_OUTCOME) == OUTCOME_PLAYING);
        assert(game_action(route[--n]) == 1);
    }
}

static unsigned snapshot(void) {
    unsigned hash = 2166136261u;
    unsigned *pixels = game_render(0);
    int i;
    for (i = 0; i < 16; ++i) hash = (hash ^ (unsigned)game_stat(i)) * 16777619u;
    for (i = 0; i < GAME_VIEW_WIDTH*GAME_VIEW_HEIGHT; ++i)
        hash = (hash ^ pixels[i]) * 16777619u;
    return hash;
}

static void test_determinism(void) {
    int i;
    unsigned first;
    game_init(0xf1234567u);
    for (i = 0; i < 40; ++i) game_action((i*7+i/3)%7);
    first = snapshot();
    game_init(0xf1234567u);
    for (i = 0; i < 40; ++i) game_action((i*7+i/3)%7);
    assert(snapshot() == first);
    assert((unsigned)game_stat(STAT_SEED) == 0xf1234567u);
    game_init(0);
    first = snapshot();
    game_init(0);
    assert(snapshot() == first);
}

static void test_invalid_and_collision(void) {
    int before;
    game_init(1);
    before = game_stat(STAT_TURNS);
    assert(game_action(-1) == 0);
    assert(game_action(7) == 0);
    assert(game_stat(STAT_TURNS) == before);
    /* Station footprint is directly above its south pavement. */
    game_test_set_position(ZONE_STREET, 70, 65);
    assert(game_test_tile(ZONE_STREET,70,64) == '#');
    assert(game_action(ACTION_UP) == 0);
    assert(game_stat(STAT_TURNS) == before);
    assert(game_stat(STAT_DRUNK) == 70);
    assert(game_stat(STAT_EVENT) == EVENT_BLOCKED);
    assert(game_stat(STAT_X) == 70 && game_stat(STAT_Y) == 65);
    assert(game_action(ACTION_INTERACT) == 0);
    assert(game_stat(STAT_TURNS) == before);
    assert(game_stat(999) == -1);
}

static void test_drinking_and_death(void) {
    int i;
    game_init(1);
    assert(game_action(ACTION_DRINK) == 1);
    assert(game_stat(STAT_DRUNK) == 99 && game_stat(STAT_DRINKS) == 1);
    assert(game_action(ACTION_DRINK) == 1);
    assert(game_action(ACTION_DRINK) == 0);
    assert(game_stat(STAT_TURNS) == 2);
    assert(game_stat(STAT_EVENT) == EVENT_NO_DRINK);
    game_init(1);
    for (i = 0; i < 70; ++i) assert(game_action(ACTION_WAIT) == 1);
    assert(game_stat(STAT_DRUNK) == 0 && game_stat(STAT_OUTCOME) == OUTCOME_DEAD);
    assert(game_stat(STAT_EVENT) == EVENT_SOBER);
    for (i = -2; i < 9; ++i) assert(game_action(i) == 0);
    assert(game_stat(STAT_TURNS) == 70 && game_stat(STAT_EVENT) == EVENT_SOBER);
}

static void test_shop_and_exit(void) {
    int drinks, money, x, y;
    game_init(42);
    walk_to(ZONE_STREET, SHOP_DOOR_X, SHOP_DOOR_Y+1);
    x = game_stat(STAT_X); y = game_stat(STAT_Y);
    assert(game_action(ACTION_UP) == 1);
    assert(game_stat(STAT_ZONE) == ZONE_SHOP);
    assert(game_stat(STAT_EVENT) == EVENT_ENTER_SHOP);
    drinks = game_stat(STAT_DRINKS); money = game_stat(STAT_MONEY);
    assert(game_action(ACTION_INTERACT) == 1);
    assert(game_stat(STAT_DRINKS) == drinks+1 && game_stat(STAT_MONEY) == money-3);
    while (game_stat(STAT_MONEY) >= 3) assert(game_action(ACTION_INTERACT) == 1);
    drinks = game_stat(STAT_TURNS);
    assert(game_action(ACTION_INTERACT) == 0);
    assert(game_stat(STAT_TURNS) == drinks && game_stat(STAT_EVENT) == EVENT_NO_MONEY);
    assert(game_action(ACTION_DOWN) == 1);
    assert(game_stat(STAT_ZONE) == ZONE_STREET);
    assert(game_stat(STAT_X) == x && game_stat(STAT_Y) == y);
    assert(game_stat(STAT_EVENT) == EVENT_EXIT);
}

static void test_complete_run(void) {
    unsigned seeds[] = {0,1,42,2026,0xffffffffu};
    int s;
    for (s = 0; s < (int)(sizeof(seeds)/sizeof(seeds[0])); ++s) {
        game_init(seeds[s]);
        walk_to(ZONE_STREET, CELLAR_DOOR_X, CELLAR_DOOR_Y);
        assert(game_stat(STAT_ZONE) == ZONE_CELLAR);
        assert(game_stat(STAT_EVENT) == EVENT_ENTER_CELLAR);
        /* Exit and re-enter to verify both doors retain their outdoor return. */
        assert(game_action(ACTION_DOWN) == 1);
        assert(game_stat(STAT_ZONE) == ZONE_STREET);
        assert(game_action(ACTION_UP) == 1);
        assert(game_stat(STAT_ZONE) == ZONE_CELLAR);
        walk_to(ZONE_CELLAR, WHISKY_X, WHISKY_Y);
        assert(game_stat(STAT_OUTCOME) == OUTCOME_WON);
        assert(game_stat(STAT_EVENT) == EVENT_WHISKY_FOUND);
        assert(game_test_item(ZONE_CELLAR,WHISKY_X,WHISKY_Y) == 0);
        assert(game_action(ACTION_LEFT) == 0);
        printf("  seed %u: won in %d turns, meter %d, drinks %d\n", seeds[s],
               game_stat(STAT_TURNS),game_stat(STAT_DRUNK),game_stat(STAT_DRINKS));
    }
}

static void test_render_and_boundaries(void) {
    int zone, x, y, i;
    game_init(42);
    for (zone = ZONE_STREET; zone <= ZONE_CELLAR; ++zone) {
        if (zone == ZONE_STREET) game_test_set_position(zone, 1, 1);
        else game_test_set_position(zone, 40, 20);
        for (i = 0; i < 2; ++i) {
            unsigned *pixels = game_render(i);
            int players = 0;
            for (y = 0; y < GAME_VIEW_HEIGHT; ++y) {
                for (x = 0; x < GAME_VIEW_WIDTH; ++x) {
                    unsigned p = pixels[y * GAME_VIEW_WIDTH + x];
                    assert((p & 255u) >= 32 && (p & 255u) < 127);
                    assert((p >> 8) <= 15);
                    players += (p & 255u) == '@';
                }
            }
            assert(players == 1);
        }
    }
}

int main(void) {
    assert(game_abi_version() == 1);
    test_determinism();
    test_invalid_and_collision();
    test_drinking_and_death();
    test_shop_and_exit();
    test_complete_run();
    test_render_and_boundaries();
    puts("Core tests passed.");
    return 0;
}
