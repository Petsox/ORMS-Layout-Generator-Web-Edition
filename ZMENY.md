# ORMS Layout Generator – změny

## 18. 12. 2026 – skupinové jako zaškrtávátko, vložená návěstidla, závěrníky ústředního stavědla

- Režim SignalCraft, záložka Návěstidla a panel Buňka: **skupinové** už není druh návěstidla, ale zaškrtávátko u odjezdového
  (auto ho zaškrtne návěstidlu ve zhlaví s očíslovanými kolejemi za ním). V nastavení i v souboru stanice zůstává
  `"druh": "skupinove"`.
- Vložená návěstidla (VS / VL) na kolejích pod skupinovým: skupinové návěstidlo má cestu z každé koleje i s vloženým
  návěstidlem (`"z"`), vložené návěstidlo nemá vlastní cesty, kličku ani páku a v SignalCraftu dá *Odjezdové návěstidlo
  dovoluje jízdu*, když skupinové dovolí odjezd z jeho koleje. Dřív měla vložená návěstidla cesty přes skupinové
  (`"mijene"`) a mechanické skupinové návěstidlo s nimi nešlo postavit; res/emzz-model.js takové starší soubory převede
  jako SignalCraft a vynechá cestu skupinového návěstidla z krátkého úseku, na kterém stojí (u6, u13).
- Ústřední stavědlo: kolejový závěrník pro každou kolej traťové koleje, vlevo *Vjezd*, vpravo *Odjezd*, číslo koleje mezi
  nimi (záložka Přístroje i ve hře).
- Nápověda: skupinová a vložená návěstidla, posun reliéfu, traťové koleje na reliéfu, hloubka přístroje s pákami.

## 13. 12. 2026 – oblast reliéfu stavědla

- Režim SignalCraft, záložka Přístroje: každé stavědlo může mít vlastní oblast reliéfu nad svým přístrojem (výběr v mřížce,
  rámeček v barvě stavědla); bez ní je na reliéfu totéž co v DK. Nastavení `stavedla[id].relief`, v souboru stanice
  `stavedla[].relief` s `"od"` a `"do"` jako `reliefDK`; otevření stanice ji obnoví, prázdná oblast dá upozornění.
- Mřížka ukáže víc rámečků oblastí najednou (DK zeleně, stavědla v jejich barvách).
- Nápověda: průsvitky výhybek na reliéfu, kontrolky přejezdů a izolovaných kolejnic na reliéfu, reliéf mezi hradlovou
  skříní a závěrníky (vše ve hře).

## 13. 12. 2026 – ústřední stavědlo

- Režim SignalCraft, záložka Stavědla: přepínač **Ústřední stavědlo**. Celou stanici obsluhuje výpravčí z jednoho přístroje
  (blok EMZZ – ústřední stavědlo, jako Milevsko), popisky `L ST1` … se neberou. Nastavení `stanice.ustredni`, v souboru
  stanice `"ustredni": true` u jediného stavědla (id `US`).
- Záložka Přístroje ukáže závěry výměn, závěrníky s vlastní polohou pro každou cestu a postup obsluhy; skupinu v DK,
  posuvné knoflíky ani zarážky ústřední stavědlo nemá. Otevření stanice nastavení obnoví.
- Oblast reliéfu platí i pro nové reliéfy nad přístroji stavědel a nad ústředním stavědlem.
- Opraveno: spřažené výhybky s různými závorníky (např. jedna v obou polohách, druhá jen v +) měly v tabulce závěrníku páku
  závorníku i v poloze, ve které ji nejde přeložit, a cesta nešla postavit. Stejně opraveno v SignalCraftu.
- res/emzz-model.js jako SignalCraft.

## 13. 12. 2026 – dvojitá páka dvouramenného návěstidla

- Režim SignalCraft: u mechanického hlavního návěstidla volba páky **auto / jednoduchá / dvojitá** (záložka Návěstidla,
  panel Buňka). Dvojitá páka (typ 5015, SŽ Z1 čl. 6.1.5.6) má levou páku pro jedno rameno (cesty bez omezení rychlosti) a
  pravou pro obě (cesty se sníženou rychlostí). Auto ji dá návěstidlu, od kterého vedou cesty obojího druhu.
  Nastavení `prvky[název].ramena` (1 / 2), v souboru stanice `"ramena": 2` (stejně jako StavedloSim).
- Záložka Přístroje ukáže obě páky (L a L 40); res/emzz-model.js jako SignalCraft; otevření stanice volbu obnoví.

## 12. 12. 2026 – závorníky, kolejové závěrníky u hradlové skříně

- Režim SignalCraft, záložka Výhybky a panel Buňka: u mechanické výhybky **Závorník** (auto / v obou polohách / jen v + /
  jen v − / ne). Auto podle SŽ Z1 čl. 4.18.1.5 a T100 čl. 2.1.1.3: výhybka 1:12 a štíhlejší (60 km/h a víc do odbočky)
  pojížděná proti hrotu nebo odvratná; když ji uživatel vypne, upozorní. Nastavení `prvky[název].zavornik`, v souboru
  stanice `"zavornik": "oba" | "+" | "-"` (stejně jako StavedloSim).
- Záložka Stavědla: **Kolejové závěrníky** úplně vpravo, nebo u hradlové skříně (užší přístroj);
  `stavedla[id].kolejoveZaverniky` = `"u hradel"`, v souboru stanice stejně.
- Záložka Přístroje ukáže páky závorníků (Z4, Z4/6) a v tabulkách kolejových závěrníků, které mají být přeložené.
- res/emzz-model.js jako SignalCraft; otevření stanice obojí obnoví.

## 12. 12. 2026 – mechanické výhybky a návěstidla (stavěcí páky)

- Režim SignalCraft: u výhybky, hlavního i seřaďovacího návěstidla zaškrtávátko **Mechanická / Mechanické** (záložky
  Výhybky a Návěstidla, panel Buňka; tlačítka pro všechny najednou). Ve hře má prvek na stavědle místo kličky velkou
  stavěcí páku a přístroj stojí místo dřevěné skříně na černém litinovém rámu. Spřažené výhybky mají jednu páku,
  přepínají se spolu. Nastavení `prvky[název].mechanicke`, v souboru stanice `"mechanicka": true` u výhybky,
  `"mechanicke": true` u návěstidla.
- Záložka Stavědla: **Výměnové kličky** nahoře na pravítkové skříni, nebo dole pod ní ve skříňkách s kontrolkami
  (`stavedla[id].vymenoveKlicky` = `"dole"`, v souboru stanice stejně).
- Záložka Přístroje ukáže stavěcí páky zleva jako ve hře a u kliček jen ty, které na přístroji zůstanou.
- res/emzz-model.js jako SignalCraft (stavěcí páky, rám). Otevření stanice nastavení obnoví.
- Stanice bez mechanických prvků má soubor beze změny. SignalCraft starší než tahle změna nové údaje přeskočí
  (postaví kličky).

## 9. 12. 2026 – odjezdové návěstidlo ve zhlaví

- Odjezdové návěstidlo, které stojí ve zhlaví za výhybkou své koleje (např. S1 za výhybkou 8, za ní koleje 1 a 2), má
  cestu z koleje (`z`), stejně jako skupinové návěstidlo platné pro jednu kolej. Dřív cesta začínala na krátkém úseku
  před návěstidlem: na kolejovém závěrníku bylo „u19 do“ místo „1 do“ a výhybky mezi kolejí a návěstidlem v cestě chyběly.
- Kolej: vybraná v nastavení (`koleje`, jedna kolej), jinak číslo z názvu návěstidla (S1 → 1), jinak jediná kolej za ním,
  jinak nejbližší s upozorněním. Režim SignalCraft (záložka Návěstidla, panel Buňka): výběr „Odjezd z koleje“.
- Otevření stanice obnoví vybranou kolej podle `z` v cestách návěstidla.

## 5. 12. 2026 – sjednocené kolejové závěrníky, souhlasová hradla vpravo

- res/emzz-model.js jako SignalCraft: poloha kolejového závěrníku je jedna pro každou kombinaci výhybek stavědla
  v − a v +. Cesty na různé koleje se stejnými polohami sdílejí jednu polohu (číslo je seznam kolejí, „1–7“).
  Cesty jiného stavědla, kterým stavědlo dává souhlas, se přidají k poloze své traťové koleje se stejnými výhybkami;
  jen ty, které takovou polohu nemají, zůstanou v sadě souhlasového hradla (prázdná sada zmizí). Sada traťové koleje
  se pak jmenuje podle všech svých směrů („Od/Do Nymburka“).
- Souhlasová hradla jsou vždy nejvíc vpravo v řadě hradel stavědla (dávající, pak přijímající); přijímající strana
  už nestojí vedle závěru výměn.

## 4. 12. 2026 – dopravní kolej s výhybkou uvnitř

- Stejné číslo koleje smí být u několika kolejí, které na sebe navazují výhybkou (výhybka uvnitř dopravní koleje,
  např. k manipulačním kolejím): jsou to části jedné dopravní koleje. V souboru stanice mají všechny `cislo`, id
  `k6`, `k6-2` …; vjezd končí na části, na kterou vjede (k jedné koleji vede jedna cesta, nejkratší), skupinové
  návěstidlo bere nejbližší část. Jinak použité číslo dvakrát zůstává chybou.
- res/emzz-model.js jako SignalCraft: části jsou pro jezdce, závěrníky a konflikty cest jedna kolej
  (`st.mainTrack`); výhybky uvnitř koleje svého stavědla patří do cest na kolej i z ní.
- Upozornění, když dopravní kolej vede do výhybky hrotem a za ní pokračuje k výhybce zhlaví (nejspíš tatáž kolej).
- Záložka Koleje a tratě ukáže u koleje počet jejích částí.

## 3. 12. 2026 – oblast reliéfu v DK

- Režim SignalCraft, záložka Přístroje, **Reliéf v dopravní kanceláři**: označený obdélník mřížky (Použít výběr
  v mřížce) je oblast kolejiště, která se nakreslí na reliéf přístroje v DK; Celé kolejiště ji zruší, Ukázat v mřížce
  ji označí. V mřížce je v režimu SignalCraft vidět jako zelený čárkovaný rámeček (res/editor.js `setArea`).
- Nastavení `reliefDK` ({x1, y1, x2, y2}, buňky), v souboru stanice `"reliefDK": {"od": [x, y], "do": [x, y]}`.
  SignalCraft koleje ořízne na hranici oblasti, popisek tratě dá tam, kde traťová kolej do oblasti vstupuje, a oblast
  vždy rozšíří o dopravní koleje stavědel; generátor upozorní, když nějaká leží mimo ni nebo v oblasti není kolej.
  Otevření stanice oblast obnoví.
- Štítek souhlasového hradla v záložce Přístroje je bílý se zeleným písmem, stejně jako ve hře.

## 3. 12. 2026 – skupinová seřaďovací návěstidla

- Seřaďovací návěstidlo ve zhlaví může být **skupinové** a platit pro víc kolejí, stejně jako skupinové hlavní
  návěstidlo: automaticky, když za ním (proti jeho směru) jsou očíslované koleje; počítají se i manipulační koleje,
  hlavní návěstidla po cestě se míjejí, kolej s vlastním seřaďovacím návěstidlem stejného směru je „jeho“.
- Režim SignalCraft (záložka Návěstidla, panel Buňka): u seřaďovacích návěstidel druh (seřaďovací / skupinové) a koleje,
  pro které platí (nastavení `druh` a `koleje` jako u hlavních návěstidel).
- Soubor stanice: `posunova[].druh` (`seradovaci` / `skupinove`) a u skupinového `koleje` (id kolejí). SignalCraft je
  zatím nepoužívá, stanici načte beze změny. Otevření stanice je obnoví.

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
