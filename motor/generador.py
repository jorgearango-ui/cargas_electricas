# motor/generador.py
from .calculo import (
    campo_esfera_solida,
    campo_anillo_eje,
    campo_cascara_esferica,
    campo_cargas_puntuales,
    potencial_cargas_puntuales
)


def _paso(id_, nombre, tablero, texto_tutor, accion_visual):
    """Helper para construir un paso con formato uniforme."""
    return {
        "id": id_,
        "nombre": nombre,
        "tablero": tablero,
        "texto_tutor": texto_tutor,
        "accion_visual": accion_visual
    }


def generar_guion_esfera(Q_val, R_val, r_val, metodo="gauss"):
    """Genera el guion completo para la esfera sólida."""
    resultado = campo_esfera_solida(r_val, R_val, Q_val)
    condicion = resultado["condicion"]
    pasos = []

    pasos.append(_paso(
        1, "densidad",
        {
            "titulo": "Densidad volumétrica",
            "latex": r"\rho = \frac{Q}{\frac{4}{3}\pi R^3}"
        },
        f"La carga Q = {Q_val:.2e} C está distribuida uniformemente en el volumen "
        f"de la esfera. La densidad volumétrica es rho = Q sobre cuatro tercios pi R al cubo.",
        {"tipo": "mostrar_esfera_con_puntos", "R": R_val}
    ))

    pasos.append(_paso(
        2, "elemento_dq",
        {
            "titulo": "Elemento diferencial de carga",
            "latex": r"dq = \rho \, r^2 \sin\theta \, dr \, d\theta \, d\phi"
        },
        "Dividimos la esfera en cáscaras infinitesimales. Cada cáscara de radio r "
        "y espesor dr tiene un volumen diferencial que, multiplicado por la densidad, "
        "nos da la carga dq.",
        {"tipo": "resaltar_cascara_esferica", "radio": r_val}
    ))

    pasos.append(_paso(
        3, "simetria",
        {
            "titulo": "Simetría esférica",
            "latex": r"\vec{E} = E(r)\,\hat{r}"
        },
        "Por la simetría esférica, el campo solo puede apuntar en dirección radial y "
        "depender solo de la distancia al centro. Las componentes angulares se cancelan.",
        {"tipo": "dibujar_flechas_radiales", "R": R_val}
    ))

    pasos.append(_paso(
        4, "metodo",
        {
            "titulo": f"Método: {metodo}",
            "latex": r"\oint \vec{E}\cdot d\vec{A} = \frac{Q_{\text{enc}}}{\varepsilon_0}"
        },
        f"Elegimos el método de {metodo}. La simetría esférica nos permite elegir una "
        f"superficie gaussiana esférica de radio r.",
        {"tipo": "dibujar_superficie_gaussiana", "radio": r_val, "R": R_val}
    ))

    if condicion == "dentro":
        Q_enc_latex = r"Q_{\text{enc}} = Q\frac{r^3}{R^3}"
        Q_enc_texto = ("Como estás dentro de la esfera, la superficie gaussiana encierra "
                       "solo una fracción de la carga, proporcional al volumen encerrado.")
    else:
        Q_enc_latex = r"Q_{\text{enc}} = Q"
        Q_enc_texto = ("Como estás fuera de la esfera, la superficie gaussiana encierra "
                       "toda la carga.")

    pasos.append(_paso(
        5, "carga_encerrada",
        {"titulo": "Carga encerrada", "latex": Q_enc_latex},
        Q_enc_texto,
        {"tipo": "resaltar_carga_encerrada", "condicion": condicion, "radio": r_val, "R": R_val}
    ))

    pasos.append(_paso(
        6, "resultado",
        {
            "titulo": f"Campo {condicion} de la esfera",
            "latex": resultado["latex"],
            "valor": f"E = {resultado['valor_numerico']:.2f} N/C"
        },
        f"Resolviendo, el campo {condicion} de la esfera es "
        f"{resultado['expresion_simbolica']}. Con los valores actuales, "
        f"E = {resultado['valor_numerico']:.2f} N/C.",
        {"tipo": "mostrar_vector_E", "magnitud": resultado["valor_numerico"],
         "direccion": "radial", "radio": r_val}
    ))

    return {
        "geometria": "esfera_solida",
        "parametros": {"Q": Q_val, "R": R_val, "r": r_val},
        "metodo": metodo,
        "condicion": condicion,
        "pasos": pasos
    }


def generar_guion_anillo(Q_val, a_val, x_val):
    """Genera el guion para el anillo cargado en su eje."""
    resultado = campo_anillo_eje(x_val, a_val, Q_val)
    pasos = []

    pasos.append(_paso(
        1, "densidad",
        {
            "titulo": "Densidad lineal",
            "latex": r"\lambda = \frac{Q}{2\pi a}"
        },
        f"El anillo de radio a = {a_val} m tiene carga Q = {Q_val:.2e} C distribuida "
        f"uniformemente. La densidad lineal es lambda = Q sobre 2 pi a.",
        {"tipo": "mostrar_anillo", "a": a_val}
    ))

    pasos.append(_paso(
        2, "elemento_dq",
        {
            "titulo": "Elemento diferencial",
            "latex": r"dq = \lambda \, a \, d\theta"
        },
        "Dividimos el anillo en elementos de arco. Cada elemento tiene carga "
        "dq = lambda por el arco diferencial.",
        {"tipo": "resaltar_elemento_arco", "a": a_val}
    ))

    pasos.append(_paso(
        3, "simetria",
        {
            "titulo": "Simetría axial",
            "latex": r"E_y = E_z = 0"
        },
        "Para cada elemento del anillo hay otro opuesto y simétrico. Sus componentes "
        "perpendiculares al eje se cancelan. Solo sobrevive la componente a lo largo del eje.",
        {"tipo": "animar_cancelacion_componentes", "a": a_val}
    ))

    pasos.append(_paso(
        4, "integral",
        {
            "titulo": "Integral del campo",
            "latex": r"E = \int dE_x = k\frac{x}{(x^2+a^2)^{3/2}}\int dq"
        },
        "Integramos las componentes a lo largo del eje. La integral de dq es la carga "
        "total Q.",
        {"tipo": "mostrar_integral_animada", "a": a_val, "x": x_val}
    ))

    pasos.append(_paso(
        5, "resultado",
        {
            "titulo": "Campo en el eje del anillo",
            "latex": resultado["latex"],
            "valor": f"E = {resultado['valor_numerico']:.2f} N/C"
        },
        f"El campo en el eje es {resultado['expresion_simbolica']}. Con los valores "
        f"actuales, E = {resultado['valor_numerico']:.2f} N/C.",
        {"tipo": "mostrar_vector_E", "magnitud": resultado["valor_numerico"],
         "direccion": "eje", "x": x_val}
    ))

    return {
        "geometria": "anillo",
        "parametros": {"Q": Q_val, "a": a_val, "x": x_val},
        "metodo": "integracion_directa",
        "pasos": pasos
    }


def generar_guion_cascara(Q_val, R_val, r_val):
    """Genera el guion para la cáscara esférica."""
    resultado = campo_cascara_esferica(r_val, R_val, Q_val)
    condicion = resultado["condicion"]
    pasos = []

    pasos.append(_paso(
        1, "densidad",
        {
            "titulo": "Densidad superficial",
            "latex": r"\sigma = \frac{Q}{4\pi R^2}"
        },
        f"La cáscara esférica de radio R = {R_val} m tiene carga Q = {Q_val:.2e} C "
        f"distribuida uniformemente en su superficie.",
        {"tipo": "mostrar_cascara", "R": R_val}
    ))

    pasos.append(_paso(
        2, "simetria",
        {
            "titulo": "Simetría esférica",
            "latex": r"\vec{E} = E(r)\,\hat{r}"
        },
        "La simetría esférica garantiza que el campo es radial y solo depende de r.",
        {"tipo": "dibujar_flechas_radiales", "R": R_val}
    ))

    pasos.append(_paso(
        3, "gauss",
        {
            "titulo": "Ley de Gauss",
            "latex": r"\oint \vec{E}\cdot d\vec{A} = \frac{Q_{\text{enc}}}{\varepsilon_0}"
        },
        "Elegimos una superficie gaussiana esférica de radio r centrada en la cáscara.",
        {"tipo": "dibujar_superficie_gaussiana", "radio": r_val, "R": R_val}
    ))

    if condicion == "dentro":
        Q_enc_latex = r"Q_{\text{enc}} = 0"
        Q_enc_texto = ("Dentro de la cáscara, la superficie gaussiana no encierra carga. "
                       "Por el teorema de la cáscara, el campo es cero.")
    else:
        Q_enc_latex = r"Q_{\text{enc}} = Q"
        Q_enc_texto = ("Fuera de la cáscara, la superficie gaussiana encierra toda la carga. "
                       "El campo es el mismo que si toda la carga estuviera en el centro.")

    pasos.append(_paso(
        4, "carga_encerrada",
        {"titulo": "Carga encerrada", "latex": Q_enc_latex},
        Q_enc_texto,
        {"tipo": "resaltar_carga_encerrada", "condicion": condicion, "radio": r_val, "R": R_val}
    ))

    pasos.append(_paso(
        5, "resultado",
        {
            "titulo": f"Campo {condicion} de la cáscara",
            "latex": resultado["latex"],
            "valor": f"E = {resultado['valor_numerico']:.2f} N/C"
        },
        f"El campo {condicion} de la cáscara es {resultado['expresion_simbolica']}. "
        f"Con los valores actuales, E = {resultado['valor_numerico']:.2f} N/C.",
        {"tipo": "mostrar_vector_E", "magnitud": resultado["valor_numerico"],
         "direccion": "radial", "radio": r_val}
    ))

    return {
        "geometria": "cascara_esferica",
        "parametros": {"Q": Q_val, "R": R_val, "r": r_val},
        "metodo": "gauss",
        "condicion": condicion,
        "pasos": pasos
    }


def generar_guion_cargas_puntuales(cargas, punto_P):
    """Genera el guion para n cargas puntuales."""
    resultado = campo_cargas_puntuales(cargas, punto_P)
    V_total = potencial_cargas_puntuales(cargas, punto_P)
    pasos = []

    pasos.append(_paso(
        1, "identificar",
        {
            "titulo": "Sistema de cargas",
            "tabla": [{"i": c["i"], "q": c["q"], "pos": c["r_i"]}
                      for c in resultado["cargas"]]
        },
        f"Tenemos {len(cargas)} cargas puntuales. Vamos a calcular el campo en el "
        f"punto P mediante superposición.",
        {"tipo": "mostrar_cargas_y_P", "cargas": cargas, "punto_P": punto_P}
    ))

    for c in resultado["cargas"]:
        pasos.append(_paso(
            f"campo_{c['i']}", "campo_individual",
            {
                "titulo": f"Campo de la carga {c['i']}",
                "latex": rf"\vec{{E}}_{{{c['i']}}} = k\frac{{q_{{{c['i']}}}}}"
                         rf"{{|\vec{{r}}_{{{c['i']}P}}|^3}}\vec{{r}}_{{{c['i']}P}}",
                "valor": f"E_{c['i']} = {c['E_i']} N/C"
            },
            f"La carga {c['i']} (q = {c['q']:.2e} C) produce un campo en P de magnitud "
            f"{sum(x*x for x in c['E_i'])**0.5:.2f} N/C.",
            {"tipo": "dibujar_E_i", "carga": c["i"], "E_i": c["E_i"],
             "r_i": c["r_i"], "punto_P": punto_P}
        ))

    pasos.append(_paso(
        "superposicion", "superposicion",
        {
            "titulo": "Superposición",
            "latex": r"\vec{E}_{\text{total}} = \sum_i \vec{E}_i",
            "valor": f"E_total = {resultado['E_total']} N/C"
        },
        f"Sumamos vectorialmente todos los campos. El resultado es "
        f"E = {resultado['E_total']} N/C, con magnitud {resultado['magnitud']:.2f} N/C.",
        {"tipo": "suma_vectorial", "resultante": resultado["E_total"]}
    ))

    pasos.append(_paso(
        "potencial", "potencial",
        {
            "titulo": "Potencial en P",
            "latex": r"V = \sum_i k\frac{q_i}{|\vec{r}_{iP}|}",
            "valor": f"V = {V_total:.2f} V"
        },
        f"El potencial total en P es la suma escalar de los potenciales individuales: "
        f"V = {V_total:.2f} V.",
        {"tipo": "mostrar_potencial", "valor": V_total}
    ))

    return {
        "geometria": "carga_puntual",
        "parametros": {"cargas": cargas, "punto_P": punto_P},
        "pasos": pasos
    }