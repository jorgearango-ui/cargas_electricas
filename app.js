// app.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import * as Fisica from './fisica.js'; // Importamos nuestro motor

const geometrias = ["esfera_solida", "cascara_esferica", "cilindro", "linea_infinita", "anillo", "carga_puntual"];
let geometriaActual = "esfera_solida";
let pasoIndice = 0;

// Parámetros interactivos (valores por defecto)
const params = {
  Q: 2e-6,
  R: 1.0,
  r: 0.5,
  L: 1.0,
  a: 0.5,
  x: 1.0
};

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

  // Luces y Rejilla
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 10, 7);
  scene.add(dir);
  scene.add(new THREE.GridHelper(10, 20, 0x2a3660, 0x1a2340));

  // Ejes
  scene.add(new THREE.AxesHelper(3));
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

function limpiarEscena() {
  objetosSim.forEach(obj => scene.remove(obj));
  objetosSim = [];
}

function agregarALaEscena(obj) {
  scene.add(obj);
  objetosSim.push(obj);
}

// --- GENERADOR DE PASOS DINÁMICO ---
function generarPasos() {
  pasoIndice = 0;
  let pasos = [];
  let res;

  switch (geometriaActual) {
    case "esfera_solida":
      res = Fisica.calcularEsfera(params.r, params.R, params.Q);
      pasos = [
        { titulo: "Esfera sólida", latex: "\\rho = \\frac{Q}{\\frac{4}{3}\\pi R^3}", texto: "La esfera tiene una densidad uniforme.", accion: "esfera", res },
        { titulo: "Ley de Gauss", latex: "\\oint \\vec{E}\\cdot d\\vec{A} = \\frac{Q_{enc}}{\\varepsilon_0}", texto: "Aplicamos Gauss.", accion: "esfera", res },
        { titulo: `Campo ${res.condicion}`, latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_esfera", res }
      ];
      break;
    case "cascara_esferica":
      res = Fisica.calcularCascara(params.r, params.R, params.Q);
      pasos = [
        { titulo: "Cáscara esférica", latex: "\\sigma = \\frac{Q}{4\\pi R^2}", texto: "Carga en la superficie.", accion: "cascara", res },
        { titulo: `Campo ${res.condicion}`, latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_esfera", res }
      ];
      break;
    case "cilindro":
      res = Fisica.calcularCilindro(params.r, params.R, params.Q, params.L);
      pasos = [
        { titulo: "Cilindro infinito", latex: "\\rho = \\frac{Q}{\\pi R^2 L}", texto: "Densidad volumétrica.", accion: "cilindro", res },
        { titulo: `Campo ${res.condicion}`, latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C. Cae como 1/r.`, accion: "vector_cilindro", res }
      ];
      break;
    case "linea_infinita":
      res = Fisica.calcularLineaInfinita(params.r, params.Q, params.L);
      pasos = [
        { titulo: "Línea infinita", latex: "\\lambda = \\frac{Q}{L}", texto: "Densidad lineal.", accion: "linea", res },
        { titulo: "Campo", latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_linea", res }
      ];
      break;
    case "anillo":
      res = Fisica.calcularAnillo(params.x, params.a, params.Q);
      pasos = [
        { titulo: "Anillo", latex: "\\lambda = \\frac{Q}{2\\pi a}", texto: "Carga en el anillo.", accion: "anillo", res },
        { titulo: "Campo en el eje", latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_anillo", res }
      ];
      break;
    case "carga_puntual":
      const cargas = [
        { q: 2e-6, pos: [0, 0, 0] },
        { q: -1e-6, pos: [1, 0, 0] },
        { q: 1e-6, pos: [0, 1, 0] }
      ];
      res = Fisica.calcularCargasPuntuales(cargas, [1, 1, 0]);
      pasos = [
        { titulo: "Sistema de cargas", latex: "\\vec{E}_{total} = \\sum \\vec{E}_i", texto: "Superposición de 3 cargas.", accion: "cargas", res }
      ];
      break;
  }
  return pasos;
}

let pasosActuales = [];

function renderizarPaso() {
  if (!pasosActuales || pasosActuales.length === 0) return;
  const paso = pasosActuales[pasoIndice];

  document.getElementById("paso-titulo").textContent = paso.titulo;
  document.getElementById("paso-contenido").innerHTML = `<div class="latex">$$${paso.latex}$$</div>`;
  if (window.MathJax && window.MathJax.typesetPromise) {
    MathJax.typesetPromise([document.getElementById("paso-contenido")]);
  }
  document.getElementById("paso-tutor").textContent = paso.texto;
  document.getElementById("indicador-paso").textContent = `${pasoIndice + 1} / ${pasosActuales.length}`;
  document.getElementById("btn-anterior").disabled = pasoIndice === 0;
  document.getElementById("btn-siguiente").disabled = pasoIndice === pasosActuales.length - 1;

  dibujarPasoVisual(paso);
}

function dibujarPasoVisual(paso) {
  limpiarEscena();
  
  switch (paso.accion) {
    case "esfera":
      dibujarEsfera(params.R);
      break;
    case "vector_esfera":
      dibujarEsfera(params.R);
      dibujarFlecha(new THREE.Vector3(params.r, 0, 0), new THREE.Vector3(1,0,0), paso.res.E / 1000, 0x00ff88);
      break;
    case "cascara":
      dibujarEsfera(params.R, true);
      break;
    case "cilindro":
      dibujarCilindro(params.R, params.L);
      break;
    case "vector_cilindro":
      dibujarCilindro(params.R, params.L);
      dibujarFlecha(new THREE.Vector3(params.r, 0, 0), new THREE.Vector3(1,0,0), paso.res.E / 1000, 0x00ff88);
      break;
    case "linea":
      dibujarLineaInfinita(params.L);
      break;
    case "vector_linea":
      dibujarLineaInfinita(params.L);
      dibujarFlecha(new THREE.Vector3(params.r, 0, 0), new THREE.Vector3(1,0,0), paso.res.E / 1000, 0x00ff88);
      break;
    case "anillo":
      dibujarAnillo(params.a);
      break;
    case "vector_anillo":
      dibujarAnillo(params.a);
      dibujarFlecha(new THREE.Vector3(params.x, 0, 0), new THREE.Vector3(1,0,0), paso.res.E / 1000, 0x00ff88);
      break;
    case "cargas":
      paso.res.pasos.forEach(c => dibujarCarga(c.q, c.r_i));
      dibujarFlecha(new THREE.Vector3(0,0,0), new THREE.Vector3(paso.res.E_total.x, paso.res.E_total.y, paso.res.E_total.z).normalize(), paso.res.magnitud / 1000, 0x00ff88);
      break;
  }
}

function dibujarEsfera(R, esCascara = false) {
  const geo = new THREE.SphereGeometry(R, 32, 32);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff, transparent: true, opacity: esCascara ? 0.3 : 0.15, wireframe: esCascara });
  agregarALaEscena(new THREE.Mesh(geo, mat));
}

function dibujarCilindro(R, L) {
  const geo = new THREE.CylinderGeometry(R, R, L, 32);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff, transparent: true, opacity: 0.3 });
  const malla = new THREE.Mesh(geo, mat);
  malla.rotation.x = Math.PI / 2;
  agregarALaEscena(malla);
}

function dibujarLineaInfinita(L) {
  const points = [new THREE.Vector3(0, 0, -L*2), new THREE.Vector3(0, 0, L*2)];
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x4a7bff });
  agregarALaEscena(new THREE.Line(geometry, material));
}

function dibujarAnillo(a) {
  const geo = new THREE.TorusGeometry(a, 0.05, 16, 100);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a7bff });
  const anillo = new THREE.Mesh(geo, mat);
  anillo.rotation.x = Math.PI / 2;
  agregarALaEscena(anillo);
}

function dibujarCarga(q, pos) {
  const color = q > 0 ? 0xff4466 : 0x4488ff;
  const geo = new THREE.SphereGeometry(0.1, 24, 24);
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
  const esfera = new THREE.Mesh(geo, mat);
  esfera.position.set(...pos);
  agregarALaEscena(esfera);
}

function dibujarFlecha(origen, dir, longitud, color) {
  const l = Math.max(0.5, Math.min(longitud, 4));
  agregarALaEscena(new THREE.ArrowHelper(dir, origen, l, color, 0.2, 0.1));
}

// --- UI E INTERACCIÓN ---
function initUI() {
  const contenedor = document.getElementById("selector-geometrias");
  const etiquetas = {
    "esfera_solida": "Esfera sólida",
    "cascara_esferica": "Cáscara",
    "cilindro": "Cilindro",
    "linea_infinita": "Línea infinita",
    "anillo": "Anillo",
    "carga_puntual": "Cargas"
  };
  
  contenedor.innerHTML = "";
  geometrias.forEach(nombre => {
    const btn = document.createElement("button");
    btn.textContent = etiquetas[nombre];
    btn.onclick = () => {
      document.querySelectorAll("#selector-geometrias button").forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");
      geometriaActual = nombre;
      pasosActuales = generarPasos();
      renderizarPaso();
    };
    contenedor.appendChild(btn);
  });

  document.getElementById("btn-anterior").onclick = () => { if (pasoIndice > 0) { pasoIndice--; renderizarPaso(); } };
  document.getElementById("btn-siguiente").onclick = () => { if (pasoIndice < pasosActuales.length - 1) { pasoIndice++; renderizarPaso(); } };
  
  // Iniciar con la esfera
  document.querySelectorAll("#selector-geometrias button")[0].classList.add("activo");
  pasosActuales = generarPasos();
  renderizarPaso();
}

initThree();
initUI();