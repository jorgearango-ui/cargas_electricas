# main.py
import json
import os
from motor.generador import (
    generar_guion_esfera,
    generar_guion_anillo,
    generar_guion_cascara,
    generar_guion_cargas_puntuales,
    generar_guion_cilindro,          # <-- NUEVO
    generar_guion_linea_infinita     # <-- NUEVO
)

os.makedirs("salida", exist_ok=True)

guiones = {
    "esfera_dentro": generar_guion_esfera(Q_val=2e-6, R_val=1.0, r_val=0.5),
    "esfera_fuera":  generar_guion_esfera(Q_val=2e-6, R_val=1.0, r_val=1.5),
    "anillo":        generar_guion_anillo(Q_val=1e-6, a_val=0.5, x_val=1.0),
    "cascara_dentro": generar_guion_cascara(Q_val=1e-6, R_val=1.0, r_val=0.5),
    "cascara_fuera":  generar_guion_cascara(Q_val=1e-6, R_val=1.0, r_val=1.5),
    "cargas_puntuales": generar_guion_cargas_puntuales(
        cargas=[(2e-6, [0, 0, 0]), (-1e-6, [1, 0, 0]), (1e-6, [0, 1, 0])],
        punto_P=[1, 1, 0]
    ),
    # --- NUEVOS GUIONES ---
    "cilindro": generar_guion_cilindro(Q_val=2e-6, R_val=0.5, r_val=0.8, L_val=1.0),
    "linea_infinita": generar_guion_linea_infinita(Q_val=1e-6, r_val=0.5, L_val=1.0)
}

for nombre, guion in guiones.items():
    ruta = f"salida/guion_{nombre}.json"
    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(guion, f, indent=2, ensure_ascii=False)
    print(f"✓ Generado: {ruta}")

print("\nTodos los guiones fueron generados en 'salida/'.")