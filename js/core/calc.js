// Núcleo de cálculo: funciones puras, sin DOM. Se prueba con: node --test
export const SQ3 = Math.sqrt(3);
const ok = x => x !== undefined && x !== null && x !== "" && !Number.isNaN(+x);

import { DEF, compilar } from "./formulas.js";
const cache = new Map();
const ev = (cfg, key, vals) => {
  const ex = cfg.formulas[key], ck = ex + "|" + Object.keys(cfg.constantes).join();
  let f = cache.get(ck); if (!f) { f = compilar(ex, Object.keys(cfg.constantes)); cache.set(ck, f); }
  const r = f({ ...cfg.constantes, ...vals }); return Number.isFinite(r) ? r : NaN;
};
// Completa una carga con lo que falte: ingresado > típico > calculado. Registra el origen de cada dato.
// eta se guarda como fracción (0,895). Las fórmulas vienen de cfg (editables).
export function resolver(c, tip, V, cfg = DEF) {
  cfg = { constantes: { ...DEF.constantes, ...cfg.constantes }, formulas: { ...DEF.formulas, ...cfg.formulas } };
  const v = {}, o = {}, err = [], t = tip?.[c.tipo] || {};
  for (const k in c.in) if (ok(c.in[k])) { v[k] = +c.in[k]; o[k] = "ing"; }
  const set = (k, x, or) => { if (Number.isFinite(x)) { v[k] = x; o[k] = or; } };
  const tri = c.fases == 3, U = tri ? V.ll : V.ln, calc = (k, key) => { try { set(k, ev(cfg, key, { ...v, U }), "calc"); } catch (e) { err.push(key + ": " + e.message); } };
  if (!ok(v.cos) && ok(t.cos)) set("cos", t.cos, "tip");
  if (!ok(v.P)) {
    if (ok(v.HP)) { if (!ok(v.eta) && ok(t.eta)) set("eta", t.eta, "tip"); if (ok(v.eta)) calc("P", "P_HP"); }
    else if (ok(v.I) && ok(v.cos)) calc("P", tri ? "P_I3" : "P_I1");
    else if (ok(v.S) && ok(v.cos)) calc("P", "P_S");
  }
  if (ok(v.P) && ok(v.cos)) {
    if (!ok(v.S)) calc("S", "S");
    if (!ok(v.Q)) calc("Q", "Q");
    if (!ok(v.I)) calc("I", tri ? "I3" : "I1");
  }
  return { ...c, v, o, err };
}

export function fasesTotal(cs) {
  const T = { R: 0, S: 0, T: 0 };
  for (const c of cs) {
    const I = c.v?.I; if (!ok(I)) continue;
    if (c.fases == 3) for (const f in T) T[f] += I; else if (c.fase in T) T[c.fase] += I;
  }
  return T;
}
export function stats(T) {
  const a = [T.R, T.S, T.T], mx = Math.max(...a), mn = Math.min(...a), av = (a[0] + a[1] + a[2]) / 3;
  return { mx, mn, dif: mx - mn, des: av ? (mx - av) / av * 100 : 0 };
}
// Reparte las cargas monofásicas no fijadas: la mayor corriente primero, a la fase menos cargada.
export function balancear(cs) {
  const T = fasesTotal(cs.filter(c => c.fases == 3 || c.fijo));
  const asig = {};
  for (const c of cs.filter(c => c.fases == 1 && !c.fijo && ok(c.v?.I)).sort((a, b) => b.v.I - a.v.I)) {
    const f = Object.keys(T).sort((a, b) => T[a] - T[b])[0];
    asig[c.id] = f; T[f] += c.v.I;
  }
  return { asig, T };
}
export const totales = cs => {
  const P = cs.reduce((s, c) => s + (c.v?.P || 0), 0), Q = cs.reduce((s, c) => s + (c.v?.Q || 0), 0), S = Math.hypot(P, Q);
  return { P, Q, S, fp: S ? P / S : null };
};
