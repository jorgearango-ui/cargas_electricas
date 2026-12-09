# motor/geometrias.py

GEOMETRIAS = {
    "carga_puntual": {
        "tipo": "discreta",
        "parametros": ["n", "q_i", "r_i"],
        "metodo": "suma_directa",
        "descripcion": "Sistema de n cargas puntuales en posiciones arbitrarias."
    },
    "esfera_solida": {
        "tipo": "volumetrica",
        "densidad": "rho = Q / (4/3 * pi * R**3)",
        "elemento_dq": "rho * r**2 * sin(theta) * dr * dtheta * dphi",
        "coordenadas": ["r", "theta", "phi"],
        "simetria": "esferica",
        "componentes_nulas": ["theta", "phi"],
        "solucion": {
            "dentro": {"condicion": "r < R", "expresion": "k * Q * r / R**3"},
            "fuera":  {"condicion": "r >= R", "expresion": "k * Q / r**2"}
        },
        "metodo_recomendado": "gauss",
        "descripcion": "Esfera maciza con carga uniformemente distribuida en su volumen."
    },
    "anillo": {
        "tipo": "lineal",
        "densidad": "lambda = Q / (2 * pi * a)",
        "elemento_dq": "lambda * a * dtheta",
        "coordenadas": ["theta"],
        "simetria": "axial",
        "componentes_nulas": ["y", "z"],
        "solucion": {
            "eje": {"condicion": "en el eje x", "expresion": "k * Q * x / (x**2 + a**2)**(3/2)"}
        },
        "metodo_recomendado": "integracion_directa",
        "descripcion": "Anillo de radio a con carga uniforme. Campo en el eje central."
    },
    "cascara_esferica": {
        "tipo": "superficial",
        "densidad": "sigma = Q / (4 * pi * R**2)",
        "elemento_dq": "sigma * R**2 * sin(theta) * dtheta * dphi",
        "coordenadas": ["theta", "phi"],
        "simetria": "esferica",
        "componentes_nulas": ["theta", "phi"],
        "solucion": {
            "dentro": {"condicion": "r < R", "expresion": "0"},
            "fuera":  {"condicion": "r >= R", "expresion": "k * Q / r**2"}
        },
        "metodo_recomendado": "gauss",
        "descripcion": "Cáscara esférica delgada con carga superficial uniforme."
    }
    "cilindro": {
        "tipo": "volumetrica",
        "densidad": "rho = Q / (pi * R**2 * L)",
        "elemento_dq": "rho * r * dr * dtheta * dz",
        "coordenadas": ["r", "theta", "z"],
        "simetria": "cilindrica",
        "componentes_nulas": ["theta", "z"],
        "solucion": {
            "dentro": {"condicion": "r < R", "expresion": "rho * r / (2 * epsilon_0)"},
            "fuera":  {"condicion": "r >= R", "expresion": "lambda / (2 * pi * epsilon_0 * r)"}
        },
        "metodo_recomendado": "gauss",
        "descripcion": "Cilindro infinito con carga uniforme en su volumen."
    },
    "linea_infinita": {
        "tipo": "lineal",
        "densidad": "lambda = Q / L",
        "elemento_dq": "lambda * dz",
        "coordenadas": ["z"],
        "simetria": "cilindrica",
        "componentes_nulas": ["theta", "z"],
        "solucion": {
            "unica": {"condicion": "todo el espacio", "expresion": "lambda / (2 * pi * epsilon_0 * r)"}
        },
        "metodo_recomendado": "gauss",
        "descripcion": "Línea infinita con densidad lineal de carga uniforme."
    }
}