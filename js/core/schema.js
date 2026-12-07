// Contrato de datos v1. Todo módulo lee y escribe este formato.
// carga.in  = datos ingresados por la persona (origen "ing")
// carga.v/o = valores resueltos y su origen: "ing" | "tip" (base de valores típicos) | "calc"
export const SCHEMA = 1;
export const nuevoProyecto = () => ({
  schema: SCHEMA,
  meta: { nombre: "Proyecto nuevo", modo: "nueva", sistema: "3F", V: { ll: 380, ln: 220 }, f: 50 },
  estados: { propuesto: { cargas: [] }, actual: { cargas: [] } }, // "actual" se usa en intervención
});
let n = 0;
export const nuevaCarga = () => ({
  id: "c" + Date.now().toString(36) + n++, nombre: "Carga", tipo: "", fases: 1, fase: "R", fijo: false, in: {},
});
export function validar(p) {
  const e = [];
  if (!p || p.schema !== SCHEMA) e.push("Versión de esquema no compatible (se espera " + SCHEMA + ").");
  if (!p?.meta?.V) e.push("Faltan las tensiones del proyecto.");
  for (const k of ["propuesto", "actual"]) if (!Array.isArray(p?.estados?.[k]?.cargas)) e.push("Falta estados." + k + ".cargas");
  return e;
}
