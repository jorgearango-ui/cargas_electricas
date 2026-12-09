// fisica.js
export const K = 9e9;
export const EPS0 = 8.854e-12;

// --- GEOMETRÍAS ---
export function calcularEsfera(r, R, Q) {
  let E, latex, condicion;
  if (r < R) {
    E = K * Q * r / Math.pow(R, 3);
    latex = "E = \\frac{kQr}{R^3}";
    condicion = "dentro";
  } else {
    E = K * Q / Math.pow(r, 2);
    latex = "E = \\frac{kQ}{r^2}";
    condicion = "fuera";
  }
  return { E, latex, condicion };
}

export function calcularCascara(r, R, Q) {
  let E, latex, condicion;
  if (r < R) {
    E = 0;
    latex = "E = 0";
    condicion = "dentro";
  } else {
    E = K * Q / Math.pow(r, 2);
    latex = "E = \\frac{kQ}{r^2}";
    condicion = "fuera";
  }
  return { E, latex, condicion };
}

export function calcularCilindro(r, R, Q, L) {
  const rho = Q / (Math.PI * Math.pow(R, 2) * L);
  const lambda = Q / L;
  let E, latex, condicion;
  if (r < R) {
    E = rho * r / (2 * EPS0);
    latex = "E = \\frac{\\rho r}{2\\varepsilon_0}";
    condicion = "dentro";
  } else {
    E = lambda / (2 * Math.PI * EPS0 * r);
    latex = "E = \\frac{\\lambda}{2\\pi\\varepsilon_0 r}";
    condicion = "fuera";
  }
  return { E, latex, condicion };
}

export function calcularLineaInfinita(r, Q, L) {
  const lambda = Q / L;
  const E = lambda / (2 * Math.PI * EPS0 * r);
  const latex = "E = \\frac{\\lambda}{2\\pi\\varepsilon_0 r}";
  return { E, latex, condicion: "unica" };
}

export function calcularAnillo(x, a, Q) {
  const E = K * Q * x / Math.pow(Math.pow(x, 2) + Math.pow(a, 2), 1.5);
  const latex = "E = \\frac{kQx}{(x^2+a^2)^{3/2}}";
  return { E, latex, condicion: "eje" };
}

export function calcularCargasPuntuales(cargas, puntoP) {
  let Etotal = { x: 0, y: 0, z: 0 };
  const pasos = [];
  
  cargas.forEach((c, i) => {
    const dx = puntoP[0] - c.pos[0];
    const dy = puntoP[1] - c.pos[1];
    const dz = puntoP[2] - c.pos[2];
    const r2 = dx*dx + dy*dy + dz*dz;
    const modulo = Math.sqrt(r2);
    
    if (modulo === 0) return; // Evitar división por cero
    
    const Ex = K * c.q * dx / Math.pow(modulo, 3);
    const Ey = K * c.q * dy / Math.pow(modulo, 3);
    const Ez = K * c.q * dz / Math.pow(modulo, 3);
    
    Etotal.x += Ex;
    Etotal.y += Ey;
    Etotal.z += Ez;
    
    pasos.push({ i: i + 1, q: c.q, E_i: [Ex, Ey, Ez], r_i: c.pos });
  });

  const magnitud = Math.sqrt(Etotal.x**2 + Etotal.y**2 + Etotal.z**2);
  return { E_total: Etotal, magnitud, pasos };
}