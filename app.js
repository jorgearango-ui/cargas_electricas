// web/app.js

const geometrias = ["carga_puntual", "esfera_solida", "anillo", "cascara_esferica"];

let guionActual = null;
let pasoIndice = 0;

// ---------- THREE.JS ----------
let scene, camera, renderer, controls;
let objetosSim = [];

function initThree() {
  const contenedor = document.getElementById("simulacion");
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1020);

  camera = new THREE.PerspectiveCamera(
    50,
    contenedor.clientWidth / contenedor.clientHeight,
    0.1,
    1000
  );
  camera.position.set(5, 4, 6);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(contenedor.clientWidth, contenedor.clientHeight);
  
  // ---- ACTIVAR WEBXR ----
  renderer.xr.enabled = true;
  
  contenedor.appendChild(renderer.domElement);

  // Botón para entrar a VR (aparece en la pantalla)
  document.body.appendChild(VRButton.createButton(renderer));

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  // Luces
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 10, 7);
  scene.add(dir);

  // Rejilla
  const grid = new THREE.GridHelper(10, 20, 0x2a3660, 0x1a2340);
  scene.add(grid);

  // Ejes (solo líneas)
  const ejes = new THREE.AxesHelper(3);
  scene.add(ejes);

  // Cargar fuente y dibujar letras 3D (X, Y, Z)
  const loader = new THREE.FontLoader();
  loader.load('https://threejs.org/examples/fonts/helvetiker_regular.typeface.json', function (font) {
    const crearLetra = (letra, color, pos) => {
      const geo = new THREE.TextGeometry(letra, { font: font, size: 0.5, height: 0.1 });
      const mat = new THREE.MeshBasicMaterial({ color: color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      scene.add(mesh);
    };
    crearLetra('X', 0xff4444, new THREE.Vector3(3.3, -0.3, 0));
    crearLetra('Y', 0x44ff44, new THREE.Vector3(0, 3.3, 0));
    crearLetra('Z', 0x4444ff, new THREE.Vector3(0, -0.3, 3.3));
  });

  window.addEventListener("resize", () => {
    const c = document.getElementById("simulacion");
    camera.aspect = c.clientWidth / c.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(c.clientWidth, c.clientHeight);
  });

  // ---- BUCLE DE ANIMACIÓN (Compatible con VR) ----
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
}

function limpiarEscena() {
  objetosSim.forEach(obj => scene.remove(obj));
  objetosSim = [];
}

function agregarALaEscena(obj) {
  scene.add(obj);
  objetosSim.push(obj);
}

// ---------- VISUALIZACIÓN DE PASOS ----------
function dibujarPaso(paso) {
  limpiarEscena();
  if (!paso) return;

  const av = paso.accion_visual;
  if (!av) return;

  switch (av.tipo) {
    case "mostrar_cargas_y_P":
      av.cargas.forEach(([q, pos]) => dibujarCarga(q, pos));
      dibujarPuntoP(av.punto_P);
      break;

    case "dibujar_E_i":
      av.cargas?.forEach(([q, pos]) => dibujarCarga(q, pos));
      if (av.punto_P) dibujarPuntoP(av.punto_P);
      if (av.E_i && av.r_i) {
        const origen = new THREE.Vector3(...av.r_i);
        const E = new THREE.Vector3(...av.E_i);
        const dir = E.clone().normalize();
        const mag = E.length();
        dibujarFlecha(origen.clone().add(dir.clone().multiplyScalar(0.3)), dir, mag, 0xffaa00);
      }
      break;

    case "suma_vectorial":
      if (av.resultante) {
        const E = new THREE.Vector3(...av.resultante);
        const mag = E.length();
        const dir = E.clone().normalize();
        dibujarFlecha(new THREE.Vector3(0, 0, 0), dir, mag, 0x00ff88);
      }
      break;

    case "mostrar_vector_E":
      if (av.direccion === "radial") {
        const r = av.radio || 1;
        const dir = new THREE.Vector3(1, 0, 0);
        dibujarFlecha(new THREE.Vector3(r, 0, 0), dir, av.magnitud / 1000, 0x00ff88);
      } else if (av.direccion === "eje") {
        dibujarFlecha(new THREE.Vector3(av.x || 1, 0, 0),
                       new THREE.Vector3(1, 0, 0), 2, 0x00ff88);
      }
      break;

    case "mostrar_esfera_con_puntos":
    case "resaltar_cascara_esferica":
    case "dibujar_flechas_radiales":
    case "dibujar_superficie_gaussiana":
    case "resaltar_carga_encerrada":
      dibujarEsfera(av.R || 1, av.radio);
      break;

    case "mostrar_anillo":
    case "resaltar_elemento_arco":
    case "animar_cancelacion_componentes":
    case "mostrar_integral_animada":
      dibujarAnillo(av.a || 0.5);
      break;

    case "mostrar_cascara":
      dibujarEsfera(av.R || 1, null, true);
      break;
  }
}

function dibujarCarga(q, pos) {
  const color = q > 0 ? 0xff4466 : 0x4488ff;
  const radio = 0.05 + Math.min(Math.abs(q) * 1e6, 5) * 0.03;
  const geo = new THREE.SphereGeometry(radio, 24, 24);
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
  const esfera = new THREE.Mesh(geo, mat);
  esfera.position.set(...pos);
  agregarALaEscena(esfera);
}

function dibujarPuntoP(pos) {
  const geo = new THREE.SphereGeometry(0.07, 16, 16);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffee00, emissive: 0xffee00, emissiveIntensity: 0.8 });
  const p = new THREE.Mesh(geo, mat);
  p.position.set(...pos);
  agregarALaEscena(p);
}

function dibujarFlecha(origen, dir, longitud, color) {
  const l = Math.max(0.3, Math.min(longitud, 3));
  const arrow = new THREE.ArrowHelper(dir, origen, l, color, 0.15, 0.08);
  agregarALaEscena(arrow);
}

function dibujarEsfera(R, radioInterno = null, cascara = false) {
  const geo = new THREE.SphereGeometry(R, 32, 32);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x4a7bff,
    transparent: true,
    opacity: cascara ? 0.25 : 0.15,
    wireframe: false
  });
  const esfera = new THREE.Mesh(geo, mat);
  agregarALaEscena(esfera);

  if (radioInterno !== null && radioInterno < R) {
    const geoInt = new THREE.SphereGeometry(radioInterno, 32, 32);
    const matInt = new THREE.MeshStandardMaterial({
      color: 0xffee00,
      transparent: true,
      opacity: 0.25,
      wireframe: true
    });
    const interior = new THREE.Mesh(geoInt, matInt);
    agregarALaEscena(interior);
  }
}

function dibujarAnillo(a) {
  const geo = new THREE.TorusGeometry(a, 0.02, 16, 100);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff, emissive: 0x2244aa, emissiveIntensity: 0.5 });
  const anillo = new THREE.Mesh(geo, mat);
  anillo.rotation.x = Math.PI / 2;
  agregarALaEscena(anillo);
}

// ---------- TABLERO ----------
function renderizarPaso() {
  if (!guionActual) return;
  const pasos = guionActual.pasos;
  const paso = pasos[pasoIndice];

  document.getElementById("paso-titulo").textContent = paso.tablero.titulo || paso.nombre;

  let html = "";
  if (paso.tablero.latex) {
    html += `<div class="latex">$$${paso.tablero.latex}$$</div>`;
  }
  if (paso.tablero.valor) {
    html += `<div class="valor">${paso.tablero.valor}</div>`;
  }
  if (paso.tablero.tabla) {
    html += "<table>";
    html += "<tr><th>i</th><th>q (C)</th><th>Posición</th></tr>";
    paso.tablero.tabla.forEach(f => {
      html += `<tr><td>${f.i}</td><td>${f.q.toExponential(2)}</td><td>(${f.pos.join(", ")})</td></tr>`;
    });
    html += "</table>";
  }
  document.getElementById("paso-contenido").innerHTML = html;

  if (window.MathJax) {
    MathJax.typesetPromise([document.getElementById("paso-contenido")]);
  }

  document.getElementById("paso-tutor").textContent = paso.texto_tutor || "";
  document.getElementById("indicador-paso").textContent = `${pasoIndice + 1} / ${pasos.length}`;
  document.getElementById("btn-anterior").disabled = pasoIndice === 0;
  document.getElementById("btn-siguiente").disabled = pasoIndice === pasos.length - 1;

  dibujarPaso(paso);
}

// ---------- CARGA DE GUIONES ----------
async function cargarGuion(nombre) {
  const rutas = {
    "esfera_solida": "../salida/guion_esfera_dentro.json",
    "anillo": "../salida/guion_anillo.json",
    "cascara_esferica": "../salida/guion_cascara_fuera.json",
    "carga_puntual": "../salida/guion_cargas_puntuales.json"
  };

  try {
    const resp = await fetch(rutas[nombre]);
    guionActual = await resp.json();
    pasoIndice = 0;
    renderizarPaso();
  } catch (err) {
    console.error("No se pudo cargar el guion:", err);
    document.getElementById("paso-contenido").textContent =
      "⚠️ No se pudo cargar el guion. Ejecuta 'python main.py' primero y sirve la carpeta por HTTP.";
  }
}

// ---------- INICIALIZACIÓN ----------
function initUI() {
  const contenedor = document.getElementById("selector-geometrias");
  const etiquetas = {
    "esfera_solida": "Esfera sólida",
    "anillo": "Anillo",
    "cascara_esferica": "Cáscara esférica",
    "carga_puntual": "Cargas puntuales"
  };

  geometrias.forEach(nombre => {
    const btn = document.createElement("button");
    btn.textContent = etiquetas[nombre];
    btn.onclick = () => {
      document.querySelectorAll("#selector-geometrias button")
        .forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");
      cargarGuion(nombre);
    };
    contenedor.appendChild(btn);
  });

  document.getElementById("btn-anterior").onclick = () => {
    if (pasoIndice > 0) { pasoIndice--; renderizarPaso(); }
  };
  document.getElementById("btn-siguiente").onclick = () => {
    if (guionActual && pasoIndice < guionActual.pasos.length - 1) {
      pasoIndice++; renderizarPaso();
    }
  };
}

// ---------- ARRANQUE ----------
initThree();
initUI();

const botones = document.querySelectorAll("#selector-geometrias button");
if (botones.length > 0) {
  botones[1].classList.add("activo");
}
cargarGuion("esfera_solida");