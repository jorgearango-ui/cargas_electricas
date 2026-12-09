// app.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';

// Agregamos las nuevas geometrías aquí
const geometrias = ["carga_puntual", "esfera_solida", "anillo", "cascara_esferica", "cilindro", "linea_infinita"];
let guionActual = null;
let pasoIndice = 0;

let scene, camera, renderer, controls;
let objetosSim = [];

function initThree() {
  const contenedor = document.getElementById("simulacion");
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1020);

  camera = new THREE.PerspectiveCamera(50, contenedor.clientWidth / contenedor.clientHeight, 0.1, 1000);
  camera.position.set(5, 4, 6);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(contenedor.clientWidth, contenedor.clientHeight);
  renderer.xr.enabled = true;
  contenedor.appendChild(renderer.domElement);

  document.body.appendChild( VRButton.createButton( renderer ) );

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 10, 7);
  scene.add(dir);

  const grid = new THREE.GridHelper(10, 20, 0x2a3660, 0x1a2340);
  scene.add(grid);

  const ejes = new THREE.AxesHelper(3);
  scene.add(ejes);

  function crearLetra(texto, color, x, y, z) {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 80px Arial'; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(texto, 64, 64);
    const textura = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: textura, depthTest: false });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(0.8, 0.8, 1);
    scene.add(sprite);
  }
  crearLetra('X', '#ff4444', 3.5, 0, 0);
  crearLetra('Y', '#44ff44', 0, 3.5, 0);
  crearLetra('Z', '#4444ff', 0, 0, 3.5);

  window.addEventListener("resize", () => {
    const c = document.getElementById("simulacion");
    camera.aspect = c.clientWidth / c.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(c.clientWidth, c.clientHeight);
  });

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
        dibujarFlecha(origen, E.clone().normalize(), E.length(), 0xffaa00);
      }
      break;
    case "suma_vectorial":
      if (av.resultante) {
        const E = new THREE.Vector3(...av.resultante);
        dibujarFlecha(new THREE.Vector3(0,0,0), E.clone().normalize(), E.length(), 0x00ff88);
      }
      break;
    case "mostrar_vector_E":
      if (av.direccion === "radial") {
        const r = av.radio || 1;
        dibujarFlecha(new THREE.Vector3(r, 0, 0), new THREE.Vector3(1, 0, 0), av.magnitud / 1000, 0x00ff88);
      } else if (av.direccion === "eje") {
        dibujarFlecha(new THREE.Vector3(av.x || 1, 0, 0), new THREE.Vector3(1, 0, 0), 2, 0x00ff88);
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
      
    // --- NUEVOS CASOS PARA CILINDRO Y LÍNEA ---
    case "mostrar_cilindro":
      dibujarCilindro(av.R || 1, av.L || 1);
      break;
    case "dibujar_flechas_radiales_cilindro":
    case "dibujar_superficie_gaussiana_cilindro":
    case "resaltar_carga_encerrada_cilindro":
    case "mostrar_vector_E_cilindro":
      dibujarCilindro(av.R || 1, av.L || 1);
      if (av.magnitud) {
        dibujarFlecha(new THREE.Vector3(av.radio || 1, 0, 0), new THREE.Vector3(1, 0, 0), av.magnitud / 1000, 0x00ff88);
      }
      break;
    case "mostrar_linea":
    case "dibujar_flechas_radiales_linea":
    case "mostrar_vector_E_linea":
      dibujarLineaInfinita(av.L || 4);
      if (av.magnitud) {
        dibujarFlecha(new THREE.Vector3(av.radio || 1, 0, 0), new THREE.Vector3(1, 0, 0), av.magnitud / 1000, 0x00ff88);
      }
      break;
  }
}

function dibujarCarga(q, pos) {
  const color = q > 0 ? 0xff4466 : 0x4488ff;
  const radio = 0.1 + Math.min(Math.abs(q) * 1e6, 5) * 0.05;
  const geo = new THREE.SphereGeometry(radio, 24, 24);
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
  const esfera = new THREE.Mesh(geo, mat);
  esfera.position.set(...pos);
  agregarALaEscena(esfera);
}

function dibujarPuntoP(pos) {
  const geo = new THREE.SphereGeometry(0.1, 16, 16);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffee00, emissive: 0xffee00, emissiveIntensity: 0.8 });
  const p = new THREE.Mesh(geo, mat);
  p.position.set(...pos);
  agregarALaEscena(p);
}

function dibujarFlecha(origen, dir, longitud, color) {
  const l = Math.max(0.5, Math.min(longitud, 3));
  const arrow = new THREE.ArrowHelper(dir, origen, l, color, 0.2, 0.1);
  agregarALaEscena(arrow);
}

function dibujarEsfera(R, radioInterno = null, cascara = false) {
  const geo = new THREE.SphereGeometry(R, 32, 32);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff, transparent: true, opacity: cascara ? 0.3 : 0.2 });
  const esfera = new THREE.Mesh(geo, mat);
  agregarALaEscena(esfera);

  if (radioInterno !== null && radioInterno < R) {
    const geoInt = new THREE.SphereGeometry(radioInterno, 32, 32);
    const matInt = new THREE.MeshStandardMaterial({ color: 0xffee00, transparent: true, opacity: 0.3, wireframe: true });
    agregarALaEscena(new THREE.Mesh(geoInt, matInt));
  }
}

function dibujarAnillo(a) {
  const geo = new THREE.TorusGeometry(a, 0.05, 16, 100);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff, emissive: 0x2244aa, emissiveIntensity: 0.5 });
  const anillo = new THREE.Mesh(geo, mat);
  anillo.rotation.x = Math.PI / 2;
  agregarALaEscena(anillo);
}

// Nuevas funciones de dibujo
function dibujarCilindro(R, L) {
  const geo = new THREE.CylinderGeometry(R, R, L, 32);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff, transparent: true, opacity: 0.3 });
  const cilindro = new THREE.Mesh(geo, mat);
  cilindro.rotation.x = Math.PI / 2;
  agregarALaEscena(cilindro);
}

function dibujarLineaInfinita(L) {
  const points = [new THREE.Vector3(0, 0, -L), new THREE.Vector3(0, 0, L)];
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x4a7bff, linewidth: 4 });
  const line = new THREE.Line(geometry, material);
  agregarALaEscena(line);
}

function renderizarPaso() {
  if (!guionActual) return;
  const pasos = guionActual.pasos;
  const paso = pasos[pasoIndice];

  document.getElementById("paso-titulo").textContent = paso.tablero.titulo || paso.nombre;

  let html = "";
  if (paso.tablero.latex) html += `<div class="latex">$$${paso.tablero.latex}$$</div>`;
  if (paso.tablero.valor) html += `<div class="valor">${paso.tablero.valor}</div>`;
  if (paso.tablero.tabla) {
    html += "<table><tr><th>i</th><th>q (C)</th><th>Posición</th></tr>";
    paso.tablero.tabla.forEach(f => {
      html += `<tr><td>${f.i}</td><td>${f.q.toExponential(2)}</td><td>(${f.pos.join(", ")})</td></tr>`;
    });
    html += "</table>";
  }
  document.getElementById("paso-contenido").innerHTML = html;

  // Condición para evitar el error de MathJax
  if (window.MathJax && window.MathJax.typesetPromise) {
    MathJax.typesetPromise([document.getElementById("paso-contenido")]);
  }
  
  document.getElementById("paso-tutor").textContent = paso.texto_tutor || "";
  document.getElementById("indicador-paso").textContent = `${pasoIndice + 1} / ${pasos.length}`;
  document.getElementById("btn-anterior").disabled = pasoIndice === 0;
  document.getElementById("btn-siguiente").disabled = pasoIndice === pasos.length - 1;

  dibujarPaso(paso);
}

async function cargarGuion(nombre) {
  const rutas = {
    "esfera_solida": "salida/guion_esfera_dentro.json",
    "anillo": "salida/guion_anillo.json",
    "cascara_esferica": "salida/guion_cascara_fuera.json",
    "carga_puntual": "salida/guion_cargas_puntuales.json",
    "cilindro": "salida/guion_cilindro.json",
    "linea_infinita": "salida/guion_linea_infinita.json"
  };
  try {
    const resp = await fetch(rutas[nombre]);
    guionActual = await resp.json();
    pasoIndice = 0;
    renderizarPaso();
  } catch (err) {
    console.error("Error al cargar guion:", err);
    document.getElementById("paso-contenido").textContent = "Error: No se pudo cargar el archivo JSON. Revisa la consola.";
  }
}

function initUI() {
  const contenedor = document.getElementById("selector-geometrias");
  const etiquetas = {
    "esfera_solida": "Esfera sólida",
    "anillo": "Anillo",
    "cascara_esferica": "Cáscara esférica",
    "carga_puntual": "Cargas puntuales",
    "cilindro": "Cilindro",
    "linea_infinita": "Línea infinita"
  };
  
  contenedor.innerHTML = ""; // Limpiar antes de agregar

  geometrias.forEach(nombre => {
    const btn = document.createElement("button");
    btn.textContent = etiquetas[nombre];
    btn.onclick = () => {
      document.querySelectorAll("#selector-geometrias button").forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");
      cargarGuion(nombre);
    };
    contenedor.appendChild(btn);
  });
  document.getElementById("btn-anterior").onclick = () => { if (pasoIndice > 0) { pasoIndice--; renderizarPaso(); } };
  document.getElementById("btn-siguiente").onclick = () => { if (guionActual && pasoIndice < guionActual.pasos.length - 1) { pasoIndice++; renderizarPaso(); } };
}

initThree();
initUI();
document.querySelectorAll("#selector-geometrias button")[1].classList.add("activo");
cargarGuion("esfera_solida");