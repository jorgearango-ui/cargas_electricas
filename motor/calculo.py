def campo_cilindro(r_val, R_val, Q_val, L_val=1.0):
    import sympy as sp
    eps0 = 8.854e-12
    rho = Q_val / (3.14159265 * R_val**2 * L_val)
    lam = Q_val / L_val
    if r_val < R_val:
        E_simbolico = sp.Symbol('rho') * sp.Symbol('r') / (2 * sp.Symbol('epsilon_0'))
        condicion = "dentro"
        E_num = rho * r_val / (2 * eps0)
    else:
        E_simbolico = sp.Symbol('lambda') / (2 * sp.pi * sp.Symbol('epsilon_0') * sp.Symbol('r'))
        condicion = "fuera"
        E_num = lam / (2 * 3.14159265 * eps0 * r_val)
    return {"condicion": condicion, "expresion_simbolica": str(E_simbolico), "latex": sp.latex(E_simbolico), "valor_numerico": E_num}

def campo_linea_infinita(r_val, Q_val, L_val=1.0):
    import sympy as sp
    eps0 = 8.854e-12
    lam = Q_val / L_val
    E_simbolico = sp.Symbol('lambda') / (2 * sp.pi * sp.Symbol('epsilon_0') * sp.Symbol('r'))
    E_num = lam / (2 * 3.14159265 * eps0 * r_val)
    return {"condicion": "unica", "expresion_simbolica": str(E_simbolico), "latex": sp.latex(E_simbolico), "valor_numerico": E_num}