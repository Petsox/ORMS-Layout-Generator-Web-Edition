// Opening a SignalCraft station file: the export of this generator ("Stáhnout stanici", .json) or the station copied
// out of an EMZZ instrument in the game (the same JSON on one line). The station keeps the grid position of every
// node and every cell of every track, so the layout is drawn back cell by cell: tracks, switches, signals, distant
// signals and level crossings. Labels of lines, track numbers and signal boxes have no position in the file; they are
// placed next to their track or element so that the export reads them the same way. The SignalCraft settings are
// then derived by comparing the station with what the export makes of the drawn layout on its own: only what differs
// is set (kind, signal box and validity of signals, + / − of switches, couplings, texts of lines, routes).
// The module does not touch the page, so it also runs in Node.
import { convertToStation, routeKey, CENTRAL_BOX } from './signalcraft.js';
import { COLS, ROWS, OPP, DELTA, glyphFor, SIGNAL_SYMBOL, signalClass, byteLength } from './cells.js';

const STRAIGHT = { E: '═', W: '═', N: '║', S: '║' };
const BUFFER = { E: '╞', W: '╡', S: '╥', N: '╨' };
const list = v => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
const key = (x, y) => x + ',' + y;

/** The station file in the text, or null when the text is not one (any JSON with nodes and tracks). */
export function readStation(text) {
    let def;
    try { def = JSON.parse(String(text).replace(/^﻿/, '')); } catch (e) { return null; }
    return def && typeof def === 'object' && def.uzly && typeof def.uzly === 'object' && Array.isArray(def.koleje) ? def : null;
}

function dirBetween(a, b) {
    for (const [d, [dx, dy]] of Object.entries(DELTA)) if (b.x - a.x === dx && b.y - a.y === dy) return d;
    return null;
}

/**
 * @param {object} def station file (StavedloSim format written by signalcraft.js)
 * @returns {{texts: string[][], sc: object, notes: string[], name: string, id: string, counts: object}}
 *   texts: the grid (rows × columns), sc: SignalCraft settings, notes: what could not be restored exactly
 */
export function stationToLayout(def) {
    const notes = [];
    // a central signal box is a setting of the station, not a label in the layout; the export gives it one fixed id
    const central = list(def.stavedla).length === 1 && !!def.stavedla[0].ustredni;
    if (central && def.stavedla[0].id !== CENTRAL_BOX) {
        def = JSON.parse(JSON.stringify(def));
        def.stavedla[0].id = CENTRAL_BOX;
        for (const k of ['vyhybky', 'navestidla', 'posunova', 'predvesti', 'prejezdy']) for (const x of list(def[k])) x.stavedlo = CENTRAL_BOX;
    }
    const texts = Array.from({ length: ROWS }, () => Array(COLS).fill(''));
    const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
    const put = (p, text, what) => {
        if (!inGrid(p.x, p.y)) { notes.push(`${what} leží mimo mřížku ${COLS} × ${ROWS} (sloupec ${p.x}, řádek ${p.y}), vynecháno`); return false; }
        texts[p.y][p.x] = text;
        return true;
    };

    // ---------- tracks: every cell, the sides it connects ----------
    const nodes = new Map(); // node id -> {x, y}
    for (const [id, xy] of Object.entries(def.uzly)) if (Array.isArray(xy)) nodes.set(id, { x: +xy[0], y: +xy[1] });
    const nodeAt = new Set([...nodes.values()].map(p => key(p.x, p.y)));
    const tracks = new Map(); // track id -> {..., points}
    for (const k of def.koleje) {
        const a = nodes.get(k.z), b = nodes.get(k.do);
        if (!a || !b) { notes.push(`kolej ${k.id}: neznámý uzel ${a ? k.do : k.z}, vynechána`); continue; }
        tracks.set(k.id, { ...k, points: [a, ...list(k.body).map(([x, y]) => ({ x: +x, y: +y })), b] });
    }
    const sides = new Map(); // "x,y" -> Set of directions
    const side = (p, d) => { const k = key(p.x, p.y); if (!sides.has(k)) sides.set(k, new Set()); sides.get(k).add(d); };
    for (const t of tracks.values()) {
        for (let i = 0; i + 1 < t.points.length; i++) {
            const a = t.points[i], b = t.points[i + 1], d = dirBetween(a, b);
            if (!d) { notes.push(`kolej ${t.id}: body [${a.x}, ${a.y}] a [${b.x}, ${b.y}] spolu nesousedí`); continue; }
            side(a, d); side(b, OPP[d]);
        }
    }
    let trackCells = 0;
    for (const t of tracks.values()) {
        for (const p of t.points.slice(1, -1)) {
            if (nodeAt.has(key(p.x, p.y))) continue;
            const g = glyphFor([...sides.get(key(p.x, p.y)) || []]);
            if (!g) { notes.push(`kolej ${t.id}: buňka [${p.x}, ${p.y}] nemá dva konce, vynechána`); continue; }
            if (put(p, g, `kolej ${t.id}`)) trackCells++;
        }
    }
    /** direction from a node to the next cell of the track */
    const leg = (trackId, nodeId) => {
        const t = tracks.get(trackId);
        if (!t || t.points.length < 2) return null;
        if (t.z === nodeId) return dirBetween(t.points[0], t.points[1]);
        if (t.do === nodeId) return dirBetween(t.points[t.points.length - 1], t.points[t.points.length - 2]);
        return null;
    };

    // ---------- settings: only what differs from what the export does by itself ----------
    const sc = {};
    const setEl = (name, k, v) => { sc.prvky = sc.prvky || {}; (sc.prvky[name] = sc.prvky[name] || {})[k] = v; };
    if (def.nazev && def.nazev !== 'Stanice') sc.stanice = { nazev: def.nazev };
    // the area drawn on the relief in the DK
    const rel = def.reliefDK;
    if (rel && Array.isArray(rel.od) && Array.isArray(rel.do) && [...rel.od.slice(0, 2), ...rel.do.slice(0, 2)].every(v => Number.isFinite(+v))) {
        const [ax, ay] = rel.od.map(Number), [bx, by] = rel.do.map(Number);
        sc.reliefDK = { x1: Math.min(ax, bx), y1: Math.min(ay, by), x2: Math.max(ax, bx), y2: Math.max(ay, by) };
    }

    // ---------- switches ----------
    const nodeUsed = new Set();
    const switches = list(def.vyhybky);
    for (const v of switches) {
        const p = nodes.get(v.uzel);
        const pt = leg(v.hrot, v.uzel), pl = leg(v.plus, v.uzel), mi = leg(v.minus, v.uzel);
        if (!p || !pt || !pl || !mi || new Set([pt, pl, mi]).size < 3) { notes.push(`výhybka ${v.id}: nejde určit, kam vedou její koleje, vynechána`); continue; }
        nodeUsed.add(v.uzel);
        put(p, `${glyphFor(pt + pl)} ${v.invertovana ? 'I' : 'V'} ${glyphFor(pt + mi)} ${v.id}`, `výhybka ${v.id}`);
        // the export takes the straight branch as "+"; "+" on the curved one with "−" straight was set as swapped
        if (pl !== OPP[pt] && mi === OPP[pt]) setEl(v.id, 'zamenit', true);
        if (v.rychlost && +v.rychlost !== 40) setEl(v.id, 'rychlost', +v.rychlost);
        if (v.mechanicka) setEl(v.id, 'mechanicke', true);
    }

    // ---------- signals: the direction from the track they stand on, the look from the name (as ORMS) ----------
    const mains = list(def.navestidla), shunts = list(def.posunova);
    for (const [records, main] of [[mains, true], [shunts, false]]) {
        for (const s of records) {
            const p = nodes.get(s.uzel), from = leg(s.kolej, s.uzel);
            if (!p || !from) { notes.push(`návěstidlo ${s.id}: nejde určit jeho směr, vynecháno`); continue; }
            nodeUsed.add(s.uzel);
            const look = signalClass(s.id) === 'shunt' ? 'shunt' : 'main';
            put(p, `${SIGNAL_SYMBOL[look][OPP[from]]} N ${s.id}`, `návěstidlo ${s.id}`);
            // a main signal drawn as a shunting one (by its name) and the other way round: validity in the settings
            if (main && look === 'shunt') setEl(s.id, 'platnost', s.platnost === 'vlak' ? 'vlak' : 'oba');
            if (!main && look === 'main') setEl(s.id, 'platnost', 'posun');
        }
    }

    // ---------- free ends: a line or a numbered track continues outside the drawing, others end at a buffer stop ----------
    const lineNodes = new Set(list(def.trate).map(t => t.uzel));
    const numberedEnd = new Set();
    for (const t of tracks.values()) if (t.cislo !== undefined || t.oznaceni !== undefined) { numberedEnd.add(t.z); numberedEnd.add(t.do); }
    const freeEnds = []; // {x, y, d}: plain track ends (the export reads line labels at them)
    for (const [id, p] of nodes) {
        if (nodeUsed.has(id)) continue;
        const ds = [...sides.get(key(p.x, p.y)) || []];
        if (ds.length === 1) {
            const plain = lineNodes.has(id) || numberedEnd.has(id);
            if (put(p, plain ? STRAIGHT[ds[0]] : BUFFER[ds[0]], `konec koleje ${id}`) && plain) freeEnds.push({ ...p, d: ds[0], id });
        } else if (ds.length === 2) put(p, glyphFor(ds), `uzel ${id}`);
        else if (ds.length) notes.push(`uzel ${id}: sbíhá se v něm ${ds.length} kolejí, ale není to výhybka, vynechán`);
    }

    // ---------- distant signals and level crossings (cells inside the tracks) ----------
    for (const d of list(def.predvesti)) {
        if (d.x === undefined || d.y === undefined || !SIGNAL_SYMBOL.distant[d.smer]) { notes.push(`předvěst ${d.id}: soubor neobsahuje její polohu, vynechána`); continue; }
        put({ x: +d.x, y: +d.y }, `${SIGNAL_SYMBOL.distant[d.smer]} N ${d.id}`, `předvěst ${d.id}`);
    }
    for (const c of list(def.prejezdy)) {
        if (c.x === undefined) { notes.push(`přejezd ${c.id}: soubor neobsahuje jeho polohu, vynechán`); continue; }
        for (const tid of list(c.koleje)) {
            const t = tracks.get(tid);
            const at = t ? t.points.slice(1, -1).filter(p => p.x === +c.x) : [];
            if (!at.length) { notes.push(`přejezd ${c.id}: na koleji ${tid} není buňka ve sloupci ${c.x}, vynechán`); continue; }
            if (at.length > 1) notes.push(`přejezd ${c.id}: na svislé koleji ${tid} soubor neříká, ve kterém řádku je; dán doprostřed, zkontrolujte ho`);
            const p = at[Math.floor((at.length - 1) / 2)];
            const across = [...sides.get(key(p.x, p.y))].some(d => d === 'E' || d === 'W');
            put(p, across ? `╪ P ═ ${c.id}` : `╫ P ║ ${c.id}`, `přejezd ${c.id}`);
        }
    }

    // ---------- labels ----------
    // A label must not cover anything on the ORMS screen (it is drawn centred, as wide as the text + 2), must not stand
    // right behind a free end (the export would read it as standing in the track) and must not overlap another label.
    const reserved = new Set();
    // right behind a free end only when the track does not go on behind it (the export would read the label as a gap)
    const behindEnd = new Set(freeEnds.filter(e => (sides.get(key(e.x - 2 * DELTA[e.d][0], e.y - 2 * DELTA[e.d][1])) || new Set()).has(e.d))
        .map(e => key(e.x - DELTA[e.d][0], e.y - DELTA[e.d][1])));
    const span = (x, text) => { const len = byteLength(text); const x1 = Math.ceil(x - len / 2); return [x1, x1 + len + 1]; };
    const usable = c => inGrid(c.x, c.y) && !texts[c.y][c.x] && !behindEnd.has(key(c.x, c.y)) && !reserved.has(key(c.x, c.y));
    /** what the label would cover on the ORMS screen: elements, other labels, columns off the screen */
    function cost(x, y, text) {
        const [x1, x2] = span(x, text);
        let n = 0;
        for (let i = x1; i <= x2; i++) {
            if (!inGrid(i, y)) n += 0.1;
            else if ((i !== x && texts[y][i] && !texts[y][i].startsWith('L ')) || reserved.has(key(i, y))) n++;
        }
        return n;
    }
    /** the first candidate covering nothing, otherwise the one covering least (the export reads it all the same) */
    function place(cands, text, ok) {
        let best = null, bestCost = Infinity;
        for (const c of cands) {
            if (!usable(c) || !ok(c)) continue;
            const n = cost(c.x, c.y, text);
            if (!n) return c;
            if (n < bestCost) { best = c; bestCost = n; }
        }
        if (best) notes.push(`popisek "L ${text}" se nevešel bez překrytí, v ORMS zakryje část kolejiště; posuňte ho`);
        return best;
    }
    function label(x, y, text) {
        texts[y][x] = 'L ' + text;
        const [x1, x2] = span(x, text);
        for (let i = x1; i <= x2; i++) reserved.add(key(i, y));
    }
    /** cells around p up to distance max, nearest first; at the same distance above and below before the sides */
    const around = (p, max) => {
        const out = [];
        for (let dy = -max; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
            const dist = Math.max(Math.abs(dx), Math.abs(dy));
            if (dist) out.push({ x: p.x + dx, y: p.y + dy, rank: dist * 10 + (dy ? 0 : 5) + (dy > 0 ? 1 : 0) + Math.abs(dx) * 0.1 });
        }
        return out.sort((a, b) => a.rank - b.rank);
    };

    // lines: "L T1 Kamenice" next to the free end, nearer to it than to any other free end (the export takes the nearest)
    const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    for (const t of list(def.trate)) {
        const end = freeEnds.find(e => e.id === t.uzel);
        // without a station name the label is just "T1" (the export then names the line after it)
        const code = String(t.oznaceni || t.id).split('/')[0];
        const text = code + (t.nazev && t.nazev !== code ? ' ' + t.nazev : '');
        const spot = end && place(around(end, 3), text, c => freeEnds.every(o => o === end || cheb(o, c) > cheb(end, c)));
        if (!spot) { notes.push(`trať ${t.id}: u konce koleje není místo na popisek "L ${text}", doplňte ho`); continue; }
        label(spot.x, spot.y, text);
    }

    // track numbers: "L 3" next to the track, the nearest track to it (the export: distance + 0.5 unless the track is below)
    const all = [...tracks.values()];
    const distTo = (t, c) => Math.min(...t.points.map(p => Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)) + (p.y > c.y ? 0 : 0.5)));
    for (const t of all) {
        const n = t.cislo ?? t.oznaceni;
        if (n === undefined || n === null) continue;
        const text = String(n);
        const body = t.points.slice(1, -1);
        const order = (body.length ? body : t.points).map((p, i, a) => ({ p, r: Math.abs(i - (a.length - 1) / 2) })).sort((a, b) => a.r - b.r).map(o => o.p);
        const nearest = c => { const own = distTo(t, c); return own < 4 && all.every(o => o === t || distTo(o, c) > own); };
        // a cell covering nothing next to any cell of the track, otherwise the best one
        const cands = order.flatMap(p => around(p, 3));
        const free = cands.find(c => usable(c) && !cost(c.x, c.y, text) && nearest(c));
        const spot = free || place(cands, text, nearest);
        if (!spot) { notes.push(`kolej ${t.id}: není místo na číslo koleje "L ${text}", doplňte ho`); continue; }
        label(spot.x, spot.y, text);
        if (t.cislo === undefined) { sc.koleje = sc.koleje || {}; sc.koleje[text] = { dopravni: false }; }
    }

    // signal boxes: "L ST1" next to the element nearest to the middle of its elements (the export assigns every element
    // to the nearest label along the tracks; what still differs is set in the settings below)
    const boxes = list(def.stavedla);
    const elementsOf = box => [
        ...switches.filter(v => v.stavedlo === box).map(v => nodes.get(v.uzel)),
        ...[...mains, ...shunts].filter(s => s.stavedlo === box).map(s => nodes.get(s.uzel)),
    ].filter(Boolean);
    if (central) sc.stanice = { ...(sc.stanice || {}), ustredni: true };
    if (!central && (boxes.length > 1 || (boxes.length === 1 && boxes[0].id !== 'ST1'))) {
        for (const b of boxes) {
            const els = elementsOf(b.id);
            if (!/^ST\s*\d+$/i.test(b.id)) { notes.push(`stavědlo ${b.id}: generátor zná jen stavědla ST1, ST2 …, vynecháno`); continue; }
            if (!els.length) { notes.push(`stavědlo ${b.id} nemá žádné výhybky ani návěstidla, popisek nedán`); continue; }
            const mx = els.reduce((a, p) => a + p.x, 0) / els.length, my = els.reduce((a, p) => a + p.y, 0) / els.length;
            els.sort((a, c) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(c.x - mx, c.y - my));
            const spot = place(els.flatMap(p => around(p, 3)), b.id, () => true);
            if (!spot) { notes.push(`stavědlo ${b.id}: není místo na popisek "L ${b.id}", doplňte ho`); continue; }
            label(spot.x, spot.y, b.id);
        }
    }
    // names, indicators and order of the signal boxes
    const natural = (a, b) => a.localeCompare(b, 'cs', { numeric: true });
    // (the export orders the boxes by number unless the settings give an order: then every box gets its place)
    const sorted = boxes.map(b => b.id).sort(natural);
    const ordered = boxes.some((b, i) => sorted[i] !== b.id);
    boxes.forEach((b, i) => {
        const o = {};
        const m = String(b.id).match(/^ST\s*(\d+)$/i);
        if (b.nazev && b.nazev !== (central ? 'Ústřední stavědlo' : m && 'Stavědlo ' + m[1])) o.nazev = b.nazev;
        if (b.kontrolkyIK) o.kontrolkyIK = b.kontrolkyIK;
        if (b.vymenoveKlicky === 'dole') o.vymenoveKlicky = 'dole';
        if (b.kolejoveZaverniky === 'u hradel') o.kolejoveZaverniky = 'u hradel';
        // the area drawn on the relief over its instrument
        const rel = b.relief;
        if (rel && Array.isArray(rel.od) && Array.isArray(rel.do) && [...rel.od.slice(0, 2), ...rel.do.slice(0, 2)].every(v => Number.isFinite(+v))) {
            const [ax, ay] = rel.od.map(Number), [bx, by] = rel.do.map(Number);
            o.relief = { x1: Math.min(ax, bx), y1: Math.min(ay, by), x2: Math.max(ax, bx), y2: Math.max(ay, by) };
        }
        if (ordered) o.poradi = i + 1;
        if (Object.keys(o).length) { sc.stavedla = sc.stavedla || {}; sc.stavedla[b.id] = o; }
    });

    // signals with a big lever (the switches are done above)
    for (const s of [...mains, ...shunts]) if (s.mechanicke) setEl(s.id, 'mechanicke', true);

    // ---------- settings by comparison with the export of the drawn layout ----------
    const run = () => convertToStation(texts, { sc, name: def.nazev || 'Stanice' });
    const want = new Map(); // element name -> station record
    for (const s of [...mains, ...shunts, ...switches, ...list(def.prejezdy)]) want.set(s.id, s);
    const mainById = new Map(mains.map(s => [s.id, s])), shuntById = new Map(shunts.map(s => [s.id, s]));
    const numberOf = new Map([...tracks.values()].map(t => [t.id, String(t.cislo ?? t.oznaceni ?? t.id)]));
    const pairKey = p => [...p].sort(natural).join('/');
    // double levers and point locks: only where the station differs from what the export sets by itself
    const autoLevers = (info, set) => {
        for (const s of info.signals) {
            const w = mainById.get(s.name);
            if (w && w.mechanicke && s.arms !== undefined && s.arms !== (w.ramena || 1)) set(s.name, 'ramena', w.ramena || 1);
        }
        for (const s of info.switches) {
            const w = want.get(s.name);
            if (w && w.mechanicka && s.lock !== undefined && (s.lock || null) !== (w.zavornik || null)) set(s.name, 'zavornik', w.zavornik || 'ne');
        }
    };
    for (let pass = 0; pass < 4; pass++) {
        const info = run().info;
        let changed = false;
        const set = (name, k, v) => { if (!sc.prvky || !sc.prvky[name] || JSON.stringify(sc.prvky[name][k]) !== JSON.stringify(v)) { setEl(name, k, v); changed = true; } };
        // group shunting signals: kind and the tracks they are valid for (older station files have neither)
        for (const s of info.shunts) {
            const w = shuntById.get(s.name);
            if (!w || !w.druh) continue;
            if (s.kind !== w.druh) set(s.name, 'druh', w.druh);
            if (w.druh !== 'skupinove') continue;
            const wanted = list(w.koleje).map(id => numberOf.get(id) || id), free = s.behind.filter(b => !b.by).map(b => String(b.number));
            const all = wanted.length === free.length && wanted.every(n => free.includes(n));
            if (!all) set(s.name, 'koleje', wanted.length ? wanted : ['-']);
        }
        for (const s of info.signals) {
            const w = mainById.get(s.name);
            if (!w) continue;
            if (w.druh && s.kind !== w.druh) set(s.name, 'druh', w.druh);
            if (w.platnost && s.validity !== w.platnost) set(s.name, 'platnost', w.platnost);
            // an exit signal in the switch zone: the track its routes start on ("z"), when the export would take another
            if (s.start != null && s.kind === 'odjezdove') {
                const zs = [...new Set(list(def.cesty).filter(r => r.od === s.name && r.z).map(r => numberOf.get(r.z) || r.z))];
                if (zs.length === 1 && zs[0] !== s.start) set(s.name, 'koleje', zs);
            }
        }
        autoLevers(info, set);
        for (const e of [...info.signals, ...info.shunts, ...info.switches, ...info.crossings]) {
            const w = want.get(e.name);
            if (w && w.stavedlo && e.box !== w.stavedlo) set(e.name, 'stavedlo', w.stavedlo);
        }
        // couplings of switches (one point lever)
        const auto = new Set(info.coupledAuto.map(pairKey)), wanted = new Set(list(def.sprazene).map(pairKey));
        const odebrat = info.coupledAuto.filter(p => !wanted.has(pairKey(p))).map(p => [...p].sort(natural));
        const pridat = list(def.sprazene).filter(p => !auto.has(pairKey(p))).map(p => [...p].sort(natural));
        const sp = odebrat.length || pridat.length ? { ...(odebrat.length ? { odebrat } : {}), ...(pridat.length ? { pridat } : {}) } : null;
        if (JSON.stringify(sp) !== JSON.stringify(sc.sprazene || null)) { if (sp) sc.sprazene = sp; else delete sc.sprazene; changed = true; }
        // texts of the lines
        for (const t of list(def.trate)) {
            const l = info.lines.find(x => x.id === t.id);
            if (!l) continue;
            const o = {};
            if (t.od && t.od !== l.fromText) o.od = t.od;
            if (t.do && t.do !== l.toText) o.do = t.do;
            if (t.zkratka && t.zkratka !== l.shortName) o.zkratka = t.zkratka;
            if (Object.keys(o).length) { sc.trate = sc.trate || {}; sc.trate[t.id] = { ...(sc.trate[t.id] || {}), ...o }; changed = true; }
        }
        if (!changed) break;
    }

    // routes: those of the station that the export does not make are added, those it makes in addition are switched off,
    // a line without any exit in the station gets "odjezd" off; positions of switches ("pres") as in the station
    const stationRoutes = new Map(); // key -> record
    for (const r of list(def.cesty)) for (const na of list(r.na)) stationRoutes.set(routeKey(r.od, r.z || null, na), { ...r, na });
    let info = run().info;
    for (const t of list(def.trate)) {
        const exits = info.routes.filter(r => r.na === t.id);
        if (exits.length && ![...stationRoutes.values()].some(r => r.na === t.id)) { sc.trate = sc.trate || {}; sc.trate[t.id] = { ...(sc.trate[t.id] || {}), odjezd: false }; }
    }
    info = run().info;
    const made = new Map(info.routes.map(r => [r.key, r]));
    const cesty = {};
    const off = info.routes.filter(r => !stationRoutes.has(r.key)).map(r => r.key);
    if (off.length) cesty.vypnute = off;
    const added = [...stationRoutes].filter(([k]) => !made.has(k)).map(([, r]) => ({ od: r.od, ...(r.z ? { z: r.z } : {}), na: r.na, ...(list(r.mijene).length ? { mijene: list(r.mijene) } : {}) }));
    if (added.length) cesty.pridane = added;
    for (const [k, r] of stationRoutes) {
        if (r.pres && Object.keys(r.pres).length) (cesty.pres = cesty.pres || {})[k] = r.pres;
        // signals a route may pass: the station may list more (one record for several targets), not fewer
        const m = made.get(k);
        const extra = m ? m.mijene.filter(n => !list(r.mijene).includes(n)) : [];
        if (extra.length) notes.push(`cesta ${r.od} → ${r.na}: v kolejišti míjí ${extra.join(', ')}, ve stanici ne`);
    }
    if (Object.keys(cesty).length) sc.cesty = cesty;
    // the export decides about them by the routes: once more with the routes of the station
    autoLevers(run().info, setEl);

    // ---------- check: the export of the restored layout against the station ----------
    const res = run();
    if (!res.station) {
        for (const e of res.errors) notes.push('Export načteného kolejiště: ' + e);
    } else {
        const st = res.station;
        // fields missing in the station (older exports: no kind or validity of signals) are not compared, except those
        // whose absence means the default (speed 40, not inverted, no short name)
        const DEFAULTED = ['rychlost', 'invertovana', 'zkratka', 'mechanicka', 'mechanicke', 'ramena', 'zavornik', 'vymenoveKlicky', 'kolejoveZaverniky', 'ustredni'];
        const cmp = (what, a, b, fields) => {
            const byId = new Map(list(b).map(x => [x.id, x]));
            const norm = v => JSON.stringify(Array.isArray(v) ? [...v].sort() : v ?? null);
            for (const x of list(a)) {
                const y = byId.get(x.id);
                if (!y) { notes.push(`${what} ${x.id} po načtení chybí`); continue; }
                for (const f of fields) if ((x[f] !== undefined || DEFAULTED.includes(f)) && norm(x[f]) !== norm(y[f])) notes.push(`${what} ${x.id}: ${f} je ${JSON.stringify(y[f] ?? null)}, ve stanici ${JSON.stringify(x[f] ?? null)}`);
                byId.delete(x.id);
            }
            for (const id of byId.keys()) notes.push(`${what} ${id} navíc oproti stanici`);
        };
        cmp('návěstidlo', mains, st.navestidla, ['druh', 'platnost', 'stavedlo', 'typ', 'mechanicke', 'ramena']);
        cmp('seřaďovací návěstidlo', shunts, st.posunova, ['stavedlo', 'druh', 'koleje', 'mechanicke']);
        cmp('výhybka', switches, st.vyhybky, ['stavedlo', 'rychlost', 'invertovana', 'mechanicka', 'zavornik']);
        cmp('stavědlo', boxes.filter(b => st.stavedla.some(x => x.id === b.id)), st.stavedla, ['vymenoveKlicky', 'kolejoveZaverniky', 'ustredni']);
        cmp('přejezd', def.prejezdy, st.prejezdy, ['stavedlo']);
        cmp('předvěst', def.predvesti, st.predvesti, ['patri', 'stavedlo']);
        cmp('trať', def.trate, st.trate, ['nazev', 'od', 'do', 'zkratka']);
        const keys = recs => new Set(list(recs).flatMap(r => list(r.na).map(na => routeKey(r.od, r.z || null, na))));
        const a = keys(def.cesty), b = keys(st.cesty);
        const missing = [...a].filter(k => !b.has(k)), extra = [...b].filter(k => !a.has(k));
        if (missing.length) notes.push(`cesty, které po načtení chybí: ${missing.map(k => k.replace(/\|\|/, ' → ').replace(/\|/g, ' → ')).join(', ')}`);
        if (extra.length) notes.push(`cesty navíc oproti stanici: ${extra.map(k => k.replace(/\|\|/, ' → ').replace(/\|/g, ' → ')).join(', ')}`);
        if (JSON.stringify([...new Set(list(def.sprazene).map(pairKey))].sort()) !== JSON.stringify([...new Set(list(st.sprazene).map(pairKey))].sort())) notes.push('spřažené výhybky se liší od stanice');
    }

    return {
        texts, sc, notes, name: def.nazev || def.id || 'Stanice', id: def.id || 'stanice',
        counts: { tracks: tracks.size, cells: trackCells, switches: switches.length, signals: mains.length + shunts.length },
    };
}
