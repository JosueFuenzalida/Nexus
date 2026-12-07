// Exportación a Markdown + LaTeX. Texto plano, apto para Pandoc o para dar formato con una IA.
const f = (x, d = 2) => x == null ? "–" : Number(x).toFixed(d).replace(".", ",");
const tbl = (h, r) => "| " + h.join(" | ") + " |\n|" + h.map(() => "---").join("|") + "|\n" + r.map(x => "| " + x.join(" | ") + " |").join("\n") + "\n";
export function informe(p, cs, T, st, tot) {
  const al = [];
  cs.forEach(c => Object.entries(c.o).filter(([, o]) => o == "tip").forEach(([k]) => al.push(`${c.nombre}: «${k}» tomado de la base de valores típicos (${c.tipo}); verificar contra la norma.`)));
  const V = p.meta.V;
  return `# Informe de cálculo: ${p.meta.nombre}

- Fecha: ${new Date().toLocaleDateString("es-CL")}
- Modo: ${p.meta.modo === "nueva" ? "instalación nueva" : "intervención"}; sistema ${p.meta.sistema === "3F" ? "trifásico" : "monofásico"}; ${V.ll} V entre fases, ${V.ln} V fase-neutro, ${p.meta.f} Hz

## 1. Fórmulas

$$I_{3\\varphi}=\\frac{P}{\\sqrt{3}\\,V\\cos\\varphi}\\qquad I_{1\\varphi}=\\frac{P}{V\\cos\\varphi}\\qquad Q=P\\tan\\varphi\\qquad S=\\frac{P}{\\cos\\varphi}$$

## 2. Cargas

${tbl(["Carga", "Fases", "Fase", "P (kW)", "cos φ", "Q (kvar)", "S (kVA)", "I (A)", "Datos no ingresados"],
    cs.map(c => [c.nombre, c.fases, c.fases == 3 ? "RST" : c.fase, f(c.v.P), f(c.v.cos), f(c.v.Q), f(c.v.S), f(c.v.I),
      Object.entries(c.o).filter(([, o]) => o != "ing").map(([k, o]) => `${k}: ${o == "tip" ? "típico" : "calculado"}`).join(", ") || "–"]))}
Totales: P = ${f(tot.P)} kW; Q = ${f(tot.Q)} kvar; S = ${f(tot.S)} kVA; FP global = ${f(tot.fp, 3)}.

## 3. Corrientes por fase

${tbl(["R (A)", "S (A)", "T (A)", "Imax − Imin (A)", "Desequilibrio (%)"], [[f(T.R), f(T.S), f(T.T), f(st.dif), f(st.des, 1)]])}
$$\\text{Desequilibrio}=\\frac{I_{max}-I_{prom}}{I_{prom}}$$

## Alertas y pendientes

${al.length ? al.map(a => "- " + a).join("\n") : "- Sin alertas."}

## Instrucciones para la IA

Dar formato de informe técnico a este documento. No modificar ningún número, unidad, ecuación ni resultado. No agregar datos ni cálculos. Conservar las ecuaciones en LaTeX. Lo que falte o esté marcado como pendiente se deja como pendiente.
`;
}
