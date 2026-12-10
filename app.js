// app.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import * as Fisica from './fisica.js';

const geometrias = ["esfera_solida", "cascara_esferica", "cilindro", "linea_infinita", "anillo", "carga_puntual"];
let geometriaActual = "esfera_solida";
let pasoIndice = 0;

const params = {
  Q_base: 2.0,
  signo_Q: 1,
  r: 0.5,
  R: 1.0,
  L: 1.0,
  a: 0.5,
  x: 1.0
};

// Estado de las cargas puntuales
let cargasPuntuales = [
  { q: 2, signo: 1, x: 0, y: 0, z: 0 },
  { q: 1, signo: -1, x: 1, y: 0, z: 0 },
  { q: 1, signo: 1, x: 0, y: 1, z: 0 }
];
let puntoP = { x: 1, y: 1, z: 0 };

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
  scene.add(new THREE.GridHelper(10, 20, 0x2a3660, 0x1a2340));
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
  const mat = new THREE.SpriteMaterial({ map: textura, depthTest: false });
  const sprite = new THREE.Sprite(mat);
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

// --- ACTUALIZAR PANEL DE CARGAS DINÁMICAMENTE ---
function renderizarPanelCargas() {
  const contenedor = document.getElementById("contenedor-cargas");
  contenedor.innerHTML = "";
  
  cargasPuntuales.forEach((carga, index) => {
    const div = document.createElement("div");
    div.style.marginBottom = "8px";
    div.style.borderBottom = "1px dashed #2a3660";
    div.style.paddingBottom = "4px";
    
    div.innerHTML = `
      <strong style="color: ${carga.signo > 0 ? '#ff4466' : '#4488ff'}; font-size: 0.8rem;">Carga ${index + 1}</strong><br>
      <label style="font-size: 0.75rem; color: #a0b4e0;">X: <input type="number" id="carga-${index}-x" value="${carga.x}" step="0.5" style="width: 40px;"></label>
      <label style="font-size: 0.75rem; color: #a0b4e0;">Y: <input type="number" id="carga-${index}-y" value="${carga.y}" step="0.5" style="width: 40px;"></label>
      <label style="font-size: 0.75rem; color: #a0b4e0;">Z: <input type="number" id="carga-${index}-z" value="${carga.z}" step="0.5" style="width: 40px;"></label><br>
      <label style="font-size: 0.75rem; color: #a0b4e0;">q: <input type="number" id="carga-${index}-q" value="${carga.q}" step="0.5" style="width: 40px;"> μC</label>
      <label style="font-size: 0.75rem; color: #a0b4e0;">Signo: 
        <select id="carga-${index}-signo" style="background: #0b1020; color: white; border: 1px solid #2a3660; font-size: 0.75rem;">
          <option value="1" ${carga.signo === 1 ? 'selected' : ''}>+</option>
          <option value="-1" ${carga.signo === -1 ? 'selected' : ''}>-</option>
        </select>
      </label>
    `;
    contenedor.appendChild(div);
  });

  // Conectar eventos
  cargasPuntuales.forEach((_, index) => {
    ["x", "y", "z", "q", "signo"].forEach(prop => {
      const el = document.getElementById(`carga-${index}-${prop}`);
      if (el) {
        el.oninput = () => actualizarCarga(index, prop, el.value);
        el.onchange = () => actualizarCarga(index, prop, el.value);
      }
    });
  });
}

function actualizarCarga(index, prop, valor) {
  if (prop === "signo" || prop === "q") {
    cargasPuntuales[index][prop] = parseFloat(valor);
  } else {
    cargasPuntuales[index][prop] = parseFloat(valor);
  }
  pasosActuales = generarPasos();
  pasoIndice = 0;
  renderizarPaso();
  renderizarPanelCargas(); // Re-renderizar para actualizar el color del título
}

// --- GENERADOR DE PASOS ---
function generarPasos() {
  pasoIndice = 0;
  let pasos = [];
  let res;
  let Q_actual = params.Q_base * params.signo_Q * 1e-6;

  switch (geometriaActual) {
    case "esfera_solida":
      res = Fisica.calcularEsfera(params.r, params.R, Q_actual);
      pasos = [
        { titulo: "Esfera sólida", latex: "\\rho = \\frac{Q}{\\frac{4}{3}\\pi R^3}", texto: "Esfera con densidad uniforme.", accion: "esfera", res },
        { titulo: `Campo ${res.condicion}`, latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_esfera", res }
      ];
      break;
    case "cascara_esferica":
      res = Fisica.calcularCascara(params.r, params.R, Q_actual);
      pasos = [
        { titulo: "Cáscara esférica", latex: "\\sigma = \\frac{Q}{4\\pi R^2}", texto: "Carga en la superficie.", accion: "cascara", res },
        { titulo: `Campo ${res.condicion}`, latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_esfera", res }
      ];
      break;
    case "cilindro":
      res = Fisica.calcularCilindro(params.r, params.R, Q_actual, params.L);
      pasos = [
        { titulo: "Cilindro infinito", latex: "\\rho = \\frac{Q}{\\pi R^2 L}", texto: "Densidad volumétrica.", accion: "cilindro", res },
        { titulo: `Campo ${res.condicion}`, latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_cilindro", res }
      ];
      break;
    case "linea_infinita":
      res = Fisica.calcularLineaInfinita(params.r, Q_actual, params.L);
      pasos = [
        { titulo: "Línea infinita", latex: "\\lambda = \\frac{Q}{L}", texto: "Densidad lineal.", accion: "linea", res },
        { titulo: "Campo", latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_linea", res }
      ];
      break;
    case "anillo":
      res = Fisica.calcularAnillo(params.x, params.a, Q_actual);
      pasos = [
        { titulo: "Anillo", latex: "\\lambda = \\frac{Q}{2\\pi a}", texto: "Carga en el anillo.", accion: "anillo", res },
        { titulo: "Campo en el eje", latex: res.latex, texto: `El campo es ${res.E.toFixed(2)} N/C.`, accion: "vector_anillo", res }
      ];
      break;
    case "carga_puntual":
      // Tomar los datos actuales de los inputs
      const cargasFisicas = cargasPuntuales.map(c => ({
        q: c.q * c.signo * 1e-6,
        pos: [c.x, c.y, c.z]
      }));
      const puntoPFisico = [puntoP.x, puntoP.y, puntoP.z];
      
      res = Fisica.calcularCargasPuntuales(cargasFisicas, puntoPFisico);
      pasos = [
        { titulo: "Sistema de cargas", latex: "\\vec{E}_{total} = \\sum \\vec{E}_i", texto: "Superposición de cargas puntuales.", accion: "cargas", res }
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
  let Q_actual = params.Q_base * params.signo_Q * 1e-6;
  
  switch (paso.accion) {
    case "esfera": dibujarEsfera(params.R); break;
    case "vector_esfera":
      dibujarEsfera(params.R);
      if (paso.res.E > 0.001) dibujarFlecha(new THREE.Vector3(params.r, 0, 0), new THREE.Vector3(Math.sign(Q_actual),0,0), Math.abs(paso.res.E) / 1000, Q_actual >= 0 ? 0x00ff88 : 0x4488ff);
      break;
    case "cascara": dibujarEsfera(params.R, true); break;
    case "cilindro": dibujarCilindro(params.R, params.L); break;
    case "vector_cilindro":
      dibujarCilindro(params.R, params.L);
      if (paso.res.E > 0.001) dibujarFlecha(new THREE.Vector3(params.r, 0, 0), new THREE.Vector3(Math.sign(Q_actual),0,0), Math.abs(paso.res.E) / 1000, Q_actual >= 0 ? 0x00ff88 : 0x4488ff);
      break;
    case "linea": dibujarLineaInfinita(params.L); break;
    case "vector_linea":
      dibujarLineaInfinita(params.L);
      if (paso.res.E > 0.001) dibujarFlecha(new THREE.Vector3(params.r, 0, 0), new THREE.Vector3(Math.sign(Q_actual),0,0), Math.abs(paso.res.E) / 1000, Q_actual >= 0 ? 0x00ff88 : 0x4488ff);
      break;
    case "anillo": dibujarAnillo(params.a); break;
    case "vector_anillo":
      dibujarAnillo(params.a);
      if (paso.res.E > 0.001) dibujarFlecha(new THREE.Vector3(params.x, 0, 0), new THREE.Vector3(Math.sign(Q_actual),0,0), Math.abs(paso.res.E) / 1000, Q_actual >= 0 ? 0x00ff88 : 0x4488ff);
      break;
    case "cargas":
      // Dibujar todas las cargas
      paso.res.pasos.forEach(c => dibujarCarga(c.q, c.r_i));
      // Dibujar Punto P
      dibujarPuntoP(puntoP.x, puntoP.y, puntoP.z);
      // Dibujar vector resultante
      let E_vec = new THREE.Vector3(paso.res.E_total.x, paso.res.E_total.y, paso.res.E_total.z);
      if (E_vec.length() > 0.001) {
        dibujarFlecha(new THREE.Vector3(puntoP.x, puntoP.y, puntoP.z), E_vec.clone().normalize(), paso.res.magnitud / 1000, 0x00ff88);
      }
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

function dibujarPuntoP(x, y, z) {
  const geo = new THREE.SphereGeometry(0.08, 16, 16);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffee00, emissive: 0xffee00, emissiveIntensity: 1 });
  const p = new THREE.Mesh(geo, mat);
  p.position.set(x, y, z);
  agregarALaEscena(p);
}

function dibujarFlecha(origen, dir, longitud, color) {
  const l = Math.max(0.5, Math.min(longitud, 4));
  agregarALaEscena(new THREE.ArrowHelper(dir, origen, l, color, 0.2, 0.1));
}

// --- UI E INTERACCIÓN ---
function initUI() {
  const contenedor = document.getElementById("selector-geometrias");
  const etiquetas = {
    "esfera_solida": "Esfera",
    "cascara_esferica": "Cáscara",
    "cilindro": "Cilindro",
    "linea_infinita": "Línea",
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
      
      if (nombre === "carga_puntual") {
        document.getElementById("panel-continuas").style.display = "none";
        document.getElementById("panel-puntuales").style.display = "block";
        renderizarPanelCargas();
      } else {
        document.getElementById("panel-continuas").style.display = "block";
        document.getElementById("panel-puntuales").style.display = "none";
      }

      pasosActuales = generarPasos();
      renderizarPaso();
    };
    contenedor.appendChild(btn);
  });

  // Sliders continuos
  const actualizarTodo = () => {
    pasosActuales = generarPasos();
    pasoIndice = 0;
    renderizarPaso();
  };

  document.getElementById("slider-Q").oninput = (e) => { document.getElementById("val-Q").textContent = e.target.value; params.Q_base = parseFloat(e.target.value); actualizarTodo(); };
  document.getElementById("select-signo-Q").onchange = (e) => { params.signo_Q = parseInt(e.target.value); actualizarTodo(); };
  document.getElementById("slider-r").oninput = (e) => { document.getElementById("val-r").textContent = e.target.value; params.r = parseFloat(e.target.value); actualizarTodo(); };
  document.getElementById("slider-R").oninput = (e) => { document.getElementById("val-R").textContent = e.target.value; params.R = parseFloat(e.target.value); actualizarTodo(); };
  document.getElementById("slider-L").oninput = (e) => { document.getElementById("val-L").textContent = e.target.value; params.L = parseFloat(e.target.value); actualizarTodo(); };

  // Selector de número de cargas
  document.getElementById("select-n-cargas").onchange = (e) => {
    const n = parseInt(e.target.value);
    // Ajustar array
    if (n > cargasPuntuales.length) {
      for (let i = cargasPuntuales.length; i < n; i++) {
        cargasPuntuales.push({ q: 1, signo: 1, x: i, y: 0, z: 0 });
      }
    } else {
      cargasPuntuales = cargasPuntuales.slice(0, n);
    }
    renderizarPanelCargas();
    actualizarTodo();
  };

  // Punto P inputs
  ["p-x", "p-y", "p-z"].forEach(id => {
    document.getElementById(id).oninput = (e) => {
      const prop = id.split("-")[1];
      puntoP[prop] = parseFloat(e.target.value) || 0;
      actualizarTodo();
    };
  });

  document.getElementById("btn-anterior").onclick = () => { if (pasoIndice > 0) { pasoIndice--; renderizarPaso(); } };
  document.getElementById("btn-siguiente").onclick = () => { if (pasoIndice < pasosActuales.length - 1) { pasoIndice++; renderizarPaso(); } };
  
  // Iniciar
  document.querySelectorAll("#selector-geometrias button")[0].classList.add("activo");
  pasosActuales = generarPasos();
  renderizarPaso();
}

initThree();
initUI();