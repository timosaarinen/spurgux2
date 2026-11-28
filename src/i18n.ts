export type Language = 'fi' | 'en';

const fi = {
  country: 'Helsinki, Suomi', prototype: 'Ensimmäinen versio',
  language: 'Kieli', map: 'Kartta', closeMap: 'Takaisin', street: 'Katunäkymä',
  overview: 'Helsinki', mission: 'Tehtävä', quest: 'Legendaarinen suomalainen viski.',
  questHint: 'Jossain Helsingissä.',
  drunk: 'Humala', drinks: 'Oluet', money: 'Raha', turn: 'Vuoro',
  drink: 'Juo olut', interact: 'Käytä', buy: 'Osta olut', wait: 'Odota',
  move: 'Liiku', north: 'Pohjoiseen', east: 'Itään', south: 'Etelään', west: 'Länteen',
  player: 'Sinä', door: 'Ovi', beer: 'Olut', whisky: 'Viski', water: 'Vesi',
  recent: 'Tapahtumat', newGame: 'Uusi peli', saved: 'Tallennettu', unsaved: 'Ei tallennettu',
  localGame: 'Yksinpeli', loading: 'Ladataan',
  initialTitle: 'Valitse kieli', initialSubtitle: 'Choose language',
  newTitle: 'Aloita alusta?', newBody: 'Nykyinen peli korvataan.',
  cancel: 'Peruuta', start: 'Aloita',
  deadTitle: 'Humala loppui.', deadBody: 'Peli päättyi.',
  winTitle: 'Löysit viskin.', winBody: 'Peli läpi.',
  errorTitle: 'Peli ei latautunut.', errorBody: 'Tarkista yhteys ja päivitä sivu.', retry: 'Yritä uudelleen',
  storageUnavailable: 'Tallennus ei ole käytettävissä.', invalidSave: 'Tallennusta ei voitu palauttaa. Uusi peli aloitettu.',
  saveLimit: 'Tallennusraja saavutettu. Voit jatkaa tätä peliä.',
  mapHelp: 'Kartta on kaavio. Liikkuminen sulkee kartan.',
  keyboardHelp: 'WASD / nuolet: liiku · Q: juo · E: käytä · M: kartta',
  touchHelp: 'Astu ovesta (+) sisään.',
  screenReaderMap: 'Pelikartta. Liiku nuolinäppäimillä tai WASD-näppäimillä.',
  low: 'Humala vähissä.',
  overflow: 'Sori, ilmaiset serverit ylikuormittui - ja devaaja on PA eikä pysty maksamaan servereistä, että tää skaalais, et vituiks män.',
  districts: ['Kluuvi', 'Kamppi', 'Kruununhaka', 'Kaisaniemi', 'Töölö', 'Hakaniemi', 'Kallio', 'Sörnäinen', 'Kaartinkaupunki', 'Kauppa', 'Kellari'],
  events: ['', '', 'Tie tukossa.', 'Olut +1.', 'Rahaa löytyi.', 'Joit oluen.', 'Ei olutta.', 'Kauppa.', 'Kellari.', 'Ulkona.', 'Olut ostettu.', 'Rahat eivät riitä.', 'Ei käytettävää.', 'Odotit.', 'Humala loppui.', 'Viski löytyi.'],
};

type Translation = { [K in keyof typeof fi]: typeof fi[K] extends string[] ? string[] : string };

const en: Translation = {
  country: 'Helsinki, Finland', prototype: 'First version',
  language: 'Language', map: 'Map', closeMap: 'Back', street: 'Street view',
  overview: 'Helsinki', mission: 'Objective', quest: 'The legendary Finnish whisky.',
  questHint: 'Somewhere in Helsinki.',
  drunk: 'Intoxication', drinks: 'Beers', money: 'Money', turn: 'Turn',
  drink: 'Drink beer', interact: 'Use', buy: 'Buy beer', wait: 'Wait',
  move: 'Move', north: 'North', east: 'East', south: 'South', west: 'West',
  player: 'You', door: 'Door', beer: 'Beer', whisky: 'Whisky', water: 'Water',
  recent: 'Events', newGame: 'New game', saved: 'Saved', unsaved: 'Not saved',
  localGame: 'Single player', loading: 'Loading',
  initialTitle: 'Valitse kieli', initialSubtitle: 'Choose language',
  newTitle: 'Start again?', newBody: 'Your current game will be replaced.',
  cancel: 'Cancel', start: 'Start',
  deadTitle: 'Sober.', deadBody: 'Game over.',
  winTitle: 'You found the whisky.', winBody: 'Game complete.',
  errorTitle: 'Could not load the game.', errorBody: 'Check your connection and reload.', retry: 'Try again',
  storageUnavailable: 'Saving is unavailable.', invalidSave: 'Could not restore the save. A new game has started.',
  saveLimit: 'Save limit reached. You can continue this game.',
  mapHelp: 'Schematic map. Moving returns to street view.',
  keyboardHelp: 'WASD / arrows: move · Q: drink · E: use · M: map',
  touchHelp: 'Walk through doors (+) to enter.',
  screenReaderMap: 'Game map. Move with the arrow keys or WASD.',
  low: 'Intoxication is low.',
  overflow: 'Sorry, the free servers have overloaded - and the developer has no money to run paid servers.',
  districts: ['Kluuvi', 'Kamppi', 'Kruununhaka', 'Kaisaniemi', 'Töölö', 'Hakaniemi', 'Kallio', 'Sörnäinen', 'Kaartinkaupunki', 'Shop', 'Cellar'],
  events: ['', '', 'Blocked.', 'Beer +1.', 'Found money.', 'Drank a beer.', 'No beer.', 'Shop.', 'Cellar.', 'Outside.', 'Beer purchased.', 'Not enough money.', 'Nothing to use.', 'Waited.', 'Intoxication reached zero.', 'Found the whisky.'],
};

export const translations: Record<Language, Translation> = { fi, en };
export type TextKey = Exclude<keyof Translation, 'districts' | 'events'>;
