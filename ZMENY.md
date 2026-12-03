# ORMS Layout Generator – změny

## 3. 12. 2026 – otevření stanice SignalCraftu

- **Otevřít** (i přetažením) načte soubor stanice: stažený `.json` i stanici zkopírovanou ve hře z přístroje v DK
  nebo na stavědle (JSON na jednom řádku, např. uložený jako `.txt`).
- res/station-import.js: koleje, výhybky, návěstidla, předvěsti a přejezdy se nakreslí podle souřadnic ve stanici;
  popisky tratí, čísel kolejí a stavědel se umístí k jejich koleji / prvku tak, aby je export četl stejně. Nastavení
  SignalCraftu se dopočítá porovnáním s tím, co export z kolejiště odhadne sám (druh, stavědlo a platnost návěstidel,
  záměna + / −, rychlost, spřažení, nedopravní koleje, texty tratí, pořadí a názvy stavědel, vypnuté / přidané cesty,
  „přes“). Nakonec se kolejiště znovu vyexportuje a porovná se stanicí; rozdíly ukáže okno po načtení.

## 3. 12. 2026 – zelené výhybky, hrot výhybky

- Výhybka, která je úplně v pořádku (všechny tři konce navazují na kolej, kontrola ani v režimu SignalCraft export
  u ní nic nehlásí), má v mřížce neprůhledné světle zelené pozadí (v tmavém vzhledu tmavě zelené).
- Na straně hrotu výhybky je v mřížce i v paletě klínek, jeho špička ukazuje směr hrotu.
- res/emzz-model.js: cesta skupinového návěstidla z koleje („z“) nezahrnuje výchozí kolej do konfliktů a přejezdů
  (stejně jako vlastní kolej běžného odjezdového návěstidla), takže vjezd na kolej a odjezd z ní přes skupinové
  návěstidlo se nevylučují (průjezd). Stejně počítá SignalCraft (Route.runSegments).

## 25. 11. 2026 – rychlosti výhybek

- Rychlost do odbočky u výhybky (40 výchozí, 50, 60, 80, 100, 120 km/h) v panelu Buňka i v režimu ORMS; jedno nastavení pro
  ORMS i SignalCraft (EMZZ).
- config.lua: 7. položka výhybky `{x, y, "═", "╔", "Vy5", false, 60}` (6. = invertovaná); 40 km/h se nezapisuje. Při otevření
  .lua se rychlosti načtou.
- Nastavení SignalCraftu se v režimu ORMS nepřepočítává (neobarvuje mřížku).

## 24. 11. 2026 – režim SignalCraft

- **Přepínač ORMS / SignalCraft** v hlavičce. V režimu SignalCraft je místo náhledu OpenComputers panel se
  záložkami Přehled, Stavědla, Návěstidla, Výhybky, Koleje a tratě, Cesty, Přístroje; tlačítka Kopírovat stanici
  (do schránky pro přístroj v DK) a Stáhnout stanici; tlačítko „Přepočítat a zkontrolovat“.
- **Nastavení všeho, co si export dřív domýšlel**: stavědlo každého prvku, název / pořadí / kontrolky IK stavědel,
  druh hlavního návěstidla a koleje skupinového návěstidla, platnost návěstidla (pro posun / pro jízdu vlaku / pro
  obojí), záměna + / − výhybky, rychlost do odbočky, spřažené výhybky, dopravní koleje, jména a texty tratí
  (z … / do … / na štítcích, odjezd po koleji dvoukolejné trati), vlakové cesty (vypnout, polohy výhybek, přidat).
  Stejná nastavení vybraného prvku jsou i v pravém panelu (Buňka).
- Nastavení patří ke kolejišti: ukládá se do .lua jako komentář `--[=[SignalCraft …]=]` (ORMS ho ignoruje)
  a s automatickým uložením v prohlížeči; po otevření souboru se načte.
- **res/emzz-model.js**: převod logiky SignalCraftu (Station, Equipment) do JS. Export stanici načte jako hra:
  její chyby jsou chyby exportu a záložka Přístroje ukazuje hradla, kličky a závěrníky tak, jak je hra postaví
  (včetně souhlasových hradel mezi stavědly). Při změně logiky v SignalCraftu je potřeba upravit i tento soubor.
- **Export (res/signalcraft.js)**: skupinová návěstidla ve zhlaví dostanou cestu z každé koleje (`z`), vjezdy končí
  na první dopravní koleji, druh a platnost návěstidel se zapisují do stanice, stavědla podle čísla / pořadí.
- Výhybky, návěstidla a přejezdy jsou v mřížce obarvené podle stavědla; oprava editoru, aby po smazání nebo přesunu
  prvku nezůstávala obarvená prázdná buňka.
- Starý dialog „Export do SignalCraftu“ nahrazen režimem SignalCraft; nápověda upravená.
