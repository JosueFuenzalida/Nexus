// Fórmulas editables. Se evalúan con un evaluador restringido: solo nombres de la lista blanca,
// números y operadores (+ - * / ^ paréntesis, coma). Nada de punto+letra, corchetes ni comillas.
export const DEF = {
  constantes: { kHP: 0.746, fp_min: 0.93, fp_obj: 0.97 },
  formulas: { P_HP: "HP*kHP/eta", P_I3: "raiz3*U*I*cos/1000", P_I1: "U*I*cos/1000", P_S: "S*cos",
    S: "P/cos", Q: "P*tan(acos(cos))", I3: "P*1000/(raiz3*U*cos)", I1: "P*1000/(U*cos)" },
};
export const DESC = { P_HP: "P eléctrica (kW) desde HP y rendimiento", P_I3: "P (kW) desde I, trifásico", P_I1: "P (kW) desde I, monofásico",
  P_S: "P (kW) desde S (kVA)", S: "Potencia aparente S (kVA)", Q: "Potencia reactiva Q (kvar)", I3: "Corriente I (A), trifásico", I1: "Corriente I (A), monofásico" };
const FN = { sqrt: Math.sqrt, tan: Math.tan, acos: Math.acos, atan: Math.atan, abs: Math.abs, min: Math.min, max: Math.max, pow: Math.pow, log: Math.log, pi: Math.PI, raiz3: Math.sqrt(3) };
export const VARS = ["P", "Q", "S", "I", "cos", "eta", "HP", "U"];
export function compilar(expr, extra = []) {
  if (/[^\w\s.+\-*/^(),]/.test(expr) || /\.[A-Za-z_]/.test(expr)) throw new Error("Caracteres no permitidos");
  const names = [...new Set([...Object.keys(FN), ...VARS, ...extra])], ok = new Set(names);
  const bad = (expr.match(/[A-Za-z_]\w*/g) || []).find(i => !ok.has(i));
  if (bad) throw new Error("Nombre desconocido: " + bad);
  const fn = new Function(...names, '"use strict";return (' + expr.replace(/\^/g, "**") + ")");
  return vals => fn(...names.map(n => (n in FN ? FN[n] : vals[n])));
}
