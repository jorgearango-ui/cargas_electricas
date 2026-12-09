# motor/calculo.py
import sympy as sp
import numpy as np

# Símbolos simbólicos
k = sp.Symbol('k', positive=True)
Q = sp.Symbol('Q', real=True)
R = sp.Symbol('R', positive=True)
r = sp.Symbol('r', positive=True)
a = sp.Symbol('a', positive=True)
x = sp.Symbol('x', positive=True)

K_NUM = 9e9  # N·m²/C²


def campo_esfera_solida(r_val, R_val, Q_val):
    """Calcula E(r) para esfera sólida uniforme (dentro y fuera)."""
    if r_val < R_val:
        E_simbolico = k * Q * r / R**3
        condicion = "dentro"
    else:
        E_simbolico = k * Q / r**2
        condicion = "fuera"

    E_num = float(E_simbolico.subs({k: K_NUM, Q: Q_val, R: R_val, r: r_val}))

    return {
        "condicion": condicion,
        "expresion_simbolica": str(E_simbolico),
        "latex": sp.latex(E_simbolico),
        "valor_numerico": E_num
    }


def campo_anillo_eje(x_val, a_val, Q_val):
    """Calcula E en el eje de un anillo."""
    E_simbolico = k * Q * x / (x**2 + a**2)**sp.Rational(3, 2)
    E_num = float(E_simbolico.subs({k: K_NUM, Q: Q_val, a: a_val, x: x_val}))
    return {
        "expresion_simbolica": str(E_simbolico),
        "latex": sp.latex(E_simbolico),
        "valor_numerico": E_num
    }


def campo_cascara_esferica(r_val, R_val, Q_val):
    """Calcula E(r) para cáscara esférica."""
    if r_val < R_val:
        E_simbolico = sp.Integer(0)
        condicion = "dentro"
    else:
        E_simbolico = k * Q / r**2
        condicion = "fuera"

    E_num = float(E_simbolico.subs({k: K_NUM, Q: Q_val, R: R_val, r: r_val}))
    return {
        "condicion": condicion,
        "expresion_simbolica": str(E_simbolico),
        "latex": sp.latex(E_simbolico),
        "valor_numerico": E_num
    }


def campo_cargas_puntuales(cargas, punto_P):
    """Superposición de n cargas puntuales."""
    P = np.array(punto_P, dtype=float)
    E_total = np.zeros(3)
    pasos_individuales = []

    for i, (q, pos) in enumerate(cargas, start=1):
        r_i = np.array(pos, dtype=float)
        r_iP = P - r_i
        modulo = np.linalg.norm(r_iP)
        if modulo == 0:
            raise ValueError(f"P coincide con la carga {i}: campo infinito")
        E_i = K_NUM * q * r_iP / modulo**3
        E_total += E_i
        pasos_individuales.append({
            "i": i,
            "q": q,
            "r_i": pos,
            "r_iP": r_iP.tolist(),
            "modulo": float(modulo),
            "E_i": E_i.tolist()
        })

    return {
        "cargas": pasos_individuales,
        "E_total": E_total.tolist(),
        "magnitud": float(np.linalg.norm(E_total))
    }


def potencial_cargas_puntuales(cargas, punto_P):
    """Potencial escalar total en P."""
    P = np.array(punto_P, dtype=float)
    V_total = 0.0
    for q, pos in cargas:
        r_i = np.array(pos, dtype=float)
        modulo = np.linalg.norm(P - r_i)
        if modulo == 0:
            raise ValueError("P coincide con una carga: potencial infinito")
        V_total += K_NUM * q / modulo
    return V_total

def campo_cilindro(r_val, R_val, Q_val, L_val=1.0):
    """Calcula E(r) para cilindro infinito uniforme."""
    import sympy as sp
    # Constantes
    eps0 = 8.854e-12
    rho = Q_val / (3.14159265 * R_val**2 * L_val)
    lam = Q_val / L_val

    if r_val < R_val:
        # Dentro: E = rho * r / (2 * eps0)
        E_simbolico = sp.Symbol('rho') * sp.Symbol('r') / (2 * sp.Symbol('epsilon_0'))
        condicion = "dentro"
        E_num = rho * r_val / (2 * eps0)
    else:
        # Fuera: E = lambda / (2 * pi * eps0 * r)
        E_simbolico = sp.Symbol('lambda') / (2 * sp.pi * sp.Symbol('epsilon_0') * sp.Symbol('r'))
        condicion = "fuera"
        E_num = lam / (2 * 3.14159265 * eps0 * r_val)

    return {
        "condicion": condicion,
        "expresion_simbolica": str(E_simbolico),
        "latex": sp.latex(E_simbolico),
        "valor_numerico": E_num
    }

def campo_linea_infinita(r_val, Q_val, L_val=1.0):
    """Calcula E(r) para línea infinita."""
    import sympy as sp
    eps0 = 8.854e-12
    lam = Q_val / L_val
    E_simbolico = sp.Symbol('lambda') / (2 * sp.pi * sp.Symbol('epsilon_0') * sp.Symbol('r'))
    E_num = lam / (2 * 3.14159265 * eps0 * r_val)
    
    return {
        "condicion": "unica",
        "expresion_simbolica": str(E_simbolico),
        "latex": sp.latex(E_simbolico),
        "valor_numerico": E_num
    }