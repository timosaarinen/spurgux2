/* SPDX-License-Identifier: MIT
 * Hand-authored schematic, north at the top. Coordinates are game tiles,
 * not a street-map dataset. No third-party map data or assets are embedded.
 */
#ifndef SPURGUX2_LOCATIONS_H
#define SPURGUX2_LOCATIONS_H

enum { SHOP_DOOR_X = 57, SHOP_DOOR_Y = 72,
       CELLAR_DOOR_X = 118, CELLAR_DOOR_Y = 21,
       INTERIOR_DOOR_X = 40, INTERIOR_DOOR_Y = 21,
       WHISKY_X = 49, WHISKY_Y = 6,
       START_X = 76, START_Y = 66 };

typedef struct {
    const char *name;
    int x, y;
    int district;
    unsigned color;
} MapLabel;

static const MapLabel street_labels[] = {
    { "TOOLO", 25, 24, DISTRICT_TOOLO, 10 },
    { "KALLIO", 79, 15, DISTRICT_KALLIO, 10 },
    { "SORNAINEN", 116, 10, DISTRICT_SORNAINEN, 10 },
    { "HAKANIEMI", 92, 35, DISTRICT_HAKANIEMI, 11 },
    { "KAISANIEMI", 74, 55, DISTRICT_KAISANIEMI, 10 },
    { "RAUTATIEASEMA", 62, 61, DISTRICT_KLUUVI, 7 },
    { "KAMPPI", 28, 67, DISTRICT_KAMPPI, 10 },
    { "KLUUVI", 83, 69, DISTRICT_KLUUVI, 10 },
    { "SENAATINTORI", 106, 70, DISTRICT_KRUUNUNHAKA, 11 },
    { "ESPLANADI", 83, 77, DISTRICT_KAARTINKAUPUNKI, 10 },
    { "KAUPPATORI", 110, 80, DISTRICT_KAARTINKAUPUNKI, 11 }
};

static const MapLabel overview_labels[] = {
    { "TOOLO", 10, 5, DISTRICT_TOOLO, 10 },
    { "KALLIO", 37, 3, DISTRICT_KALLIO, 10 },
    { "SORNAINEN", 59, 1, DISTRICT_SORNAINEN, 10 },
    { "HAKANIEMI", 45, 8, DISTRICT_HAKANIEMI, 11 },
    { "KAISANIEMI", 32, 13, DISTRICT_KAISANIEMI, 10 },
    { "KAMPPI", 9, 17, DISTRICT_KAMPPI, 10 },
    { "KLUUVI", 37, 17, DISTRICT_KLUUVI, 10 },
    { "KRUUNUNHAKA", 55, 15, DISTRICT_KRUUNUNHAKA, 10 },
    { "ESPLANADI", 38, 20, DISTRICT_KAARTINKAUPUNKI, 10 }
};

#endif
