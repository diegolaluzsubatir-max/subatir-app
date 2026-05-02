import { useState, useEffect, useCallback } from "react";
const API_URL = "https://script.google.com/macros/s/AKfycbwV3L-_r5i7fE8BdgTFg91GzPlhj1kY7cG-AE_ZtVyQcmRjgwh__JW2YsRB8lTOlTM/exec";

const api = {
  // GET con retry automático
  get: async (action, intentos = 2) => {
    for (let i = 0; i < intentos; i++) {
      try {
        const res = await fetch(`${API_URL}?action=${action}&t=${Date.now()}`, {
          method: "GET", redirect: "follow",
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || "Error API");
        return json.data;
      } catch(e) {
        if (i === intentos - 1) { console.error(`API GET [${action}]:`, e.message); return null; }
        await new Promise(r => setTimeout(r, 1500));
      }
    }
  },
  // POST con retry — usa text/plain para evitar preflight CORS
  post: async (body, intentos = 2) => {
    for (let i = 0; i < intentos; i++) {
      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(body),
          redirect: "follow",
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || "Error API");
        return json.data;
      } catch(e) {
        if (i === intentos - 1) { console.error(`API POST [${body.action}]:`, e.message); return null; }
        await new Promise(r => setTimeout(r, 2000));
      }
    }
  },
  // Ping para verificar conexión
  ping: async () => {
    try {
      const res = await fetch(`${API_URL}?action=ping`, { signal: AbortSignal.timeout(5000), redirect: "follow" });
      const json = await res.json();
      return json.ok === true;
    } catch { return false; }
  },
};

const USUARIOS_INIT = ["Federico", "Sebastián", "Gustavo", "Patricio", "Personal de planta", "Tercializado"];
const USERS_DB = [
  { usuario: "diego",     password: "1234", nombre: "Diego La Luz",    rol: "admin",   tecnico: "" },
  { usuario: "guillermo", password: "1234", nombre: "Guillermo Perez", rol: "admin",   tecnico: "" },
  { usuario: "german",    password: "1234", nombre: "German Martinez", rol: "admin",   tecnico: "" },
  { usuario: "diegor",    password: "1234", nombre: "Diego Rivero",    rol: "admin",   tecnico: "" },
  { usuario: "federico",  password: "1234", nombre: "Federico",        rol: "tecnico", tecnico: "Federico" },
  { usuario: "sebastian", password: "1234", nombre: "Sebastián",       rol: "tecnico", tecnico: "Sebastián" },
  { usuario: "gustavo",   password: "taller123",   nombre: "Gustavo",  rol: "tecnico", tecnico: "Gustavo" },
  { usuario: "patricio",  password: "taller123",   nombre: "Patricio", rol: "tecnico", tecnico: "Patricio" },
];
const TAREAS_INIT = [
  {id:"T2",titulo:"Poner taba y palet",descripcion:"",prioridad:"ALTA",tipo:"Correctiva",status:"En curso",asignado_a:"Sebastián",fecha_agendado:"2026-04-23",fecha_inicio:"2026-04-27",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T3",titulo:"Poner chapón de acero inoxidable",descripcion:"Plegado de ambos lados",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-03-23",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T4",titulo:"Niveles de cloro",descripcion:"Ver con Federico y Guillermo como van a poner los niveles para el cloro",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-03-23",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T5",titulo:"Hacer carteles de ubicaciones rack",descripcion:"",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"",fecha_agendado:"",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T6",titulo:"Hacer manija a portones azules",descripcion:"Soldar y colocar manijas de agarre grande para los portones azules",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-02-02",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T7",titulo:"Máquina 2 picos - Puesta a punto",descripcion:"No anda, desarmar, cambiar piezas y dejar andando",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-03-18",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T8",titulo:"Poner luz en contenedor de filtros",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-03-25",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T9",titulo:"Hacer mueble abajo de la escalera gris",descripcion:"Igual que laboratorio",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Personal de planta",fecha_agendado:"2026-03-27",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T10",titulo:"Reparar pérdida de agua en pileta de cloro",descripcion:"",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Personal de planta",fecha_agendado:"2026-03-27",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T11",titulo:"Afirmar agarre caño hipo",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Gustavo",fecha_agendado:"2026-03-31",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T12",titulo:"Instalación eléctrica extractor suavizante",descripcion:"Que prenda con el motor",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T13",titulo:"Patricio: Uso de internet",descripcion:"Cámaras son red local o internet? consumo",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Personal de planta",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T14",titulo:"Instalación eléctrica pastor",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T15",titulo:"Comprar e instalar caño ducto negro para cable costado del muro",descripcion:"30 metros de caño de ducto para cable 1 pulgada",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T16",titulo:"Hacer cortinas de PVC para portones principales",descripcion:"",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T17",titulo:"Pintar con epoxy el galpón 2",descripcion:"",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T18",titulo:"Alarma para contenedor de filtros",descripcion:"",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Personal de planta",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T19",titulo:"Patricio: Reacomodar cámaras fábrica Furriol",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Personal de planta",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T20",titulo:"Patricio: Cambiar cámara de oficina de expedición",descripcion:"Hay 2, sacar una para pared y que enfoque carga",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Personal de planta",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T21",titulo:"Amurar mangueras para fabricación en reactores",descripcion:"",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-04-06",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T22",titulo:"Levantar con bloques desagüe exterior",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Gustavo",fecha_agendado:"2026-04-08",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T23",titulo:"Rellenar entrada del fondo",descripcion:"Está bastante blando para entrada de camiones",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Gustavo",fecha_agendado:"2026-04-08",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T24",titulo:"Reparar pintura epoxy piso anexo",descripcion:"Raquetear y pintar con pintura de piso",prioridad:"MEDIA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-04-08",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T25",titulo:"Reguera lavados de tanques",descripcion:"Hacer reguera nueva",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Gustavo",fecha_agendado:"2026-04-16",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T26",titulo:"Luz caminero Hyundai 2",descripcion:"Luz quemada caminero",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-04-20",fecha_inicio:"",fecha_fin:"",equipo_id:"b68ad9a0",origen:"sheets"},
  {id:"T27",titulo:"Estanterías de picking fondo y sala de química",descripcion:"",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-04-20",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T28",titulo:"Colocar audio en fábrica y depósito",descripcion:"Equipo de música",prioridad:"BAJA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-04-21",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T29",titulo:"Tanque de 3500 con pérdida en válvula",descripcion:"Se encontró reducción rota en la salida de la válvula",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Federico",fecha_agendado:"2026-04-22",fecha_inicio:"2026-04-22",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T30",titulo:"Zanja para portón",descripcion:"Portero eléctrico",prioridad:"ALTA",tipo:"Correctiva",status:"Pendiente",asignado_a:"Sebastián",fecha_agendado:"2026-04-22",fecha_inicio:"",fecha_fin:"",equipo_id:"",origen:"sheets"},
  {id:"T35",titulo:"Bomba diafragma, regulador de presión con pérdida",descripcion:"Rotura en el vaso del regulador, se cambió por uno nuevo",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-03-23",fecha_inicio:"2026-04-22",fecha_fin:"2026-03-31",equipo_id:"4fc54ae1",origen:"sheets"},
  {id:"T36",titulo:"Instalación eléctrica toma para TV Guillermo",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Realizada",asignado_a:"Sebastián",fecha_agendado:"2026-03-25",fecha_inicio:"2026-04-17",fecha_fin:"2026-04-22",equipo_id:"",origen:"sheets"},
  {id:"T37",titulo:"Acondicionar carro 4 ruedas para fabricación",descripcion:"El que trajo Gustavo",prioridad:"MEDIA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-06",fecha_inicio:"2026-04-22",fecha_fin:"2026-04-22",equipo_id:"",origen:"sheets"},
  {id:"T38",titulo:"Máquina de 6 picos — Armado y puesta a punto",descripcion:"Armado y puesta a punto",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-09",fecha_inicio:"2026-04-16",fecha_fin:"2026-04-20",equipo_id:"",origen:"sheets"},
  {id:"T39",titulo:"Colocación de 5 relojes en planta",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-09",fecha_inicio:"2026-04-23",fecha_fin:"2026-04-24",equipo_id:"",origen:"sheets"},
  {id:"T42",titulo:"Máquina de bidones, cadena con problema de tracción",descripcion:"Se encontró rodamiento dañado. Se enderezaron 3 varillas y se modificó tensor",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-13",fecha_inicio:"2026-04-13",fecha_fin:"2026-04-21",equipo_id:"",origen:"sheets"},
  {id:"T43",titulo:"Soldar camión Hyundai 1 — baranda",descripcion:"Soldar baranda",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-13",fecha_inicio:"2026-04-16",fecha_fin:"2026-04-16",equipo_id:"5feede8b",origen:"sheets"},
  {id:"T44",titulo:"Tanque 1200, colocación de balanza",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-13",fecha_inicio:"2026-04-13",fecha_fin:"2026-04-22",equipo_id:"",origen:"sheets"},
  {id:"T45",titulo:"Canilla tanque de 1000 — pierde",descripcion:"Pierde por la canilla",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Sebastián",fecha_agendado:"2026-04-13",fecha_inicio:"2026-04-17",fecha_fin:"2026-04-17",equipo_id:"",origen:"sheets"},
  {id:"T46",titulo:"Máquina 2 picos alcohol, cambiar conexión de tubo",descripcion:"Se cambió cable de alimentación para aprovechar enchufe en pared",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Federico",fecha_agendado:"2026-04-14",fecha_inicio:"2026-04-27",fecha_fin:"2026-04-27",equipo_id:"",origen:"sheets"},
  {id:"T47",titulo:"Colocar sistema para ahorcar aire",descripcion:"",prioridad:"MEDIA",tipo:"Correctiva",status:"Realizada",asignado_a:"Gustavo",fecha_agendado:"2026-03-31",fecha_inicio:"2026-04-06",fecha_fin:"2026-04-10",equipo_id:"",origen:"sheets"},
  {id:"T48",titulo:"Cambiar los 3 pases de cloro",descripcion:"Tienen pérdida",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Gustavo",fecha_agendado:"2026-04-01",fecha_inicio:"2026-04-10",fecha_fin:"2026-04-10",equipo_id:"",origen:"sheets"},
  {id:"T50",titulo:"Poner cadena en tablero general",descripcion:"Prevenir el acceso",prioridad:"MEDIA",tipo:"Correctiva",status:"Realizada",asignado_a:"Sebastián",fecha_agendado:"2026-04-06",fecha_inicio:"2026-04-08",fecha_fin:"2026-04-09",equipo_id:"",origen:"sheets"},
  {id:"T51",titulo:"Toma muestra ablandador",descripcion:"Canilla para toma de muestra de agua después del ablandador",prioridad:"ALTA",tipo:"Preventiva",status:"Realizada",asignado_a:"Gustavo",fecha_agendado:"2026-04-06",fecha_inicio:"2026-04-10",fecha_fin:"2026-04-10",equipo_id:"",origen:"sheets"},
  {id:"T52",titulo:"Colocar Tender entre laboratorio y fraccionado",descripcion:"Tender para trapos",prioridad:"ALTA",tipo:"Correctiva",status:"Realizada",asignado_a:"Sebastián",fecha_agendado:"2026-04-06",fecha_inicio:"2026-04-06",fecha_fin:"2026-04-14",equipo_id:"",origen:"sheets"},
];
const EQUIPOS = [
  { id: "4fc54ae1", nombre: "Bomba aire de diafragma", sector: "Planta", icon: "◈", codigo: "0002" },
  { id: "5feede8b", nombre: "Hyundai 1", sector: "Transporte", icon: "▷" },
  { id: "757caca8", nombre: "Camión JMC", sector: "Transporte", icon: "▷" },
  { id: "b68ad9a0", nombre: "Hyundai 2", sector: "Transporte", icon: "▷" },
];
const PRIORIDAD = {
  ALTA:  { label: "ALTA",  color: "#C84B00", bg: "#FFF0EA", border: "#E86030" },
  MEDIA: { label: "MEDIA", color: "#B07A00", bg: "#FFF8E6", border: "#D4A020" },
  BAJA:  { label: "BAJA",  color: "#3A7A3A", bg: "#EEF7EE", border: "#5AA55A" },
};
const STATUS = {
  "Pendiente":            { color: "#C84B00", bg: "#FFF0EA", dot: "#E86030" },
  "Programada pendiente": { color: "#1A5FA8", bg: "#EAF2FF", dot: "#2878D4" },
  "En curso":             { color: "#7A3AA8", bg: "#F4EEFF", dot: "#9B5BD4" },
  "Realizada":            { color: "#2A7A2A", bg: "#EEF7EE", dot: "#4AA44A" },
};
const TIPO = {
  "Correctiva": { color: "#C84B00", icon: "✕" },
  "Preventiva": { color: "#1A5FA8", icon: "✓" },
  "Preventiva-Calendar": { color: "#1A5FA8", icon: "📅" },
};
const css = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Source+Sans+3:wght@400;500;600&family=Roboto+Mono:wght@400;500&display=swap');
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root { --bg: #EAECED; --bg2: #E0E3E6; --surface: #F4F5F6; --surface2: #FFFFFF; --border: #D0D4D8; --border2: #B8BEC4; --text: #1C2026; --text2: #4A5260; --text3: #8090A0; /* Naranja metálico — el corazón del diseño */ --orange: #D4621A; --orange-bright: #E8742A; --orange-dark: #B04A10; --orange-deep: #8A3808; --orange-tint: #FDF0E8; --orange-tint2: #F8E0CC; /* Gradiente metálico naranja */ --grad-orange: linear-gradient(135deg, #C85C18 0%, #E8742A 40%, #D4621A 60%, #B84E14 100%); --grad-orange-btn: linear-gradient(180deg, #E87832 0%, #C85C18 50%, #B84E14 100%); --grad-header: linear-gradient(180deg, #2C3038 0%, #1E2228 100%); --grad-surface: linear-gradient(180deg, #F8F9FA 0%, #EEF0F2 100%); /* Sombras */ --shadow-sm: 0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08); --shadow-md: 0 4px 12px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.08); --shadow-orange: 0 4px 16px rgba(212,98,26,0.35), 0 2px 6px rgba(212,98,26,0.25);
}
body { background: var(--bg); color: var(--text); font-family: 'Source Sans 3', sans-serif; font-size: 15px; min-height: 100vh; -webkit-font-smoothing: antialiased;
}
.app { display: flex; flex-direction: column; min-height: 100vh; max-width: 480px; margin: 0 auto; }
/* ── HEADER ── */
.header { background: var(--grad-header); padding: 0 18px; position: sticky; top: 0; z-index: 100; box-shadow: 0 2px 12px rgba(0,0,0,0.25);
}
.header-top { display: flex; align-items: center; justify-content: space-between; padding: 14px 0 12px; border-bottom: 1px solid rgba(255,255,255,0.06);
}
.header-brand { display: flex; align-items: center; gap: 11px; }
.header-logo { width: 38px; height: 38px; background: var(--grad-orange); display: flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 17px; color: #fff; letter-spacing: -0.5px; box-shadow: var(--shadow-orange); clip-path: polygon(8% 0%, 92% 0%, 100% 8%, 100% 92%, 92% 100%, 8% 100%, 0% 92%, 0% 8%);
}
.header-name { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 22px; color: #FFFFFF; letter-spacing: 1.5px; line-height: 1; }
.header-sub { font-size: 10px; color: rgba(255,255,255,0.4); font-family: 'Roboto Mono', monospace; letter-spacing: 1.2px; text-transform: uppercase; margin-top: 2px; }
.header-user { display: flex; align-items: center; gap: 7px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); padding: 6px 12px; cursor: pointer;
}
.user-avatar { width: 24px; height: 24px; border-radius: 50%; background: var(--grad-orange); display: flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: #fff;
}
.user-name { font-size: 13px; color: rgba(255,255,255,0.85); font-family: 'Rajdhani', sans-serif; font-weight: 600; letter-spacing: 0.5px; }
/* ── NAV ── */
.nav { background: var(--grad-header); display: flex; padding: 0 4px 0; border-bottom: 3px solid var(--orange);
}
.nav-btn { flex: 1; padding: 10px 4px 9px; background: none; border: none; cursor: pointer; font-family: 'Rajdhani', sans-serif; font-weight: 600; font-size: 12px; color: rgba(255,255,255,0.4); letter-spacing: 0.8px; text-transform: uppercase; display: flex; flex-direction: column; align-items: center; gap: 3px; position: relative; transition: color 0.2s; border-bottom: 3px solid transparent; margin-bottom: -3px;
}
.nav-btn.active { color: var(--orange-bright); border-bottom-color: var(--orange-bright); }
.nav-btn:hover:not(.active) { color: rgba(255,255,255,0.65); }
.nav-icon { font-size: 15px; }
.badge { position: absolute; top: 5px; right: 10px; background: var(--grad-orange); color: #fff; font-size: 9px; font-family: 'Roboto Mono', monospace; padding: 1px 5px; border-radius: 2px; min-width: 17px; text-align: center; box-shadow: 0 1px 4px rgba(212,98,26,0.4);
}
/* ── CONTENT ── */
.content { flex: 1; padding: 16px; }
/* ── STATS ── */
.stats-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 18px; }
.stat-card { background: var(--surface2); border: 1px solid var(--border); padding: 12px 8px 10px; text-align: center; box-shadow: var(--shadow-sm); position: relative; overflow: hidden;
}
.stat-card::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 3px;
}
.stat-card.urgente::after { background: var(--grad-orange); }
.stat-card.pend::after { background: linear-gradient(90deg, #E87832, #D4A020); }
.stat-card.curso::after { background: linear-gradient(90deg, #9B5BD4, #7A3AA8); }
.stat-card.listo::after { background: linear-gradient(90deg, #4AA44A, #2A7A2A); }
.stat-num { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 36px; line-height: 1;
}
.stat-label { font-size: 10px; color: var(--text3); font-family: 'Roboto Mono', monospace; letter-spacing: 0.8px; margin-top: 3px; text-transform: uppercase; }
/* ── SECCIÓN LABEL ── */
.section-title { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: var(--text3); letter-spacing: 2px; text-transform: uppercase; margin-bottom: 10px; display: flex; align-items: center; gap: 8px;
}
.section-title::after { content: ''; flex: 1; height: 1px; background: var(--border); }
/* ── FILTROS ── */
.filtros { display: flex; gap: 6px; margin-bottom: 14px; overflow-x: auto; padding-bottom: 2px; }
.filtros::-webkit-scrollbar { display: none; }
.filtro-btn { background: var(--surface2); border: 1px solid var(--border); padding: 7px 16px; font-family: 'Rajdhani', sans-serif; font-weight: 600; font-size: 14px; color: var(--text3); cursor: pointer; white-space: nowrap; transition: all 0.15s; letter-spacing: 0.5px; box-shadow: var(--shadow-sm);
}
.filtro-btn.active { background: var(--grad-orange-btn); border-color: var(--orange-dark); color: #fff; box-shadow: var(--shadow-orange);
}
.filtro-btn:hover:not(.active) { border-color: var(--orange); color: var(--orange); }
/* ── TAREA CARD ── */
.tarea-card { background: var(--surface2); border: 1px solid var(--border); margin-bottom: 10px; cursor: pointer; box-shadow: var(--shadow-sm); transition: all 0.18s; position: relative; overflow: hidden;
}
.tarea-card:hover { box-shadow: var(--shadow-md); transform: translateY(-1px); border-color: var(--orange); }
.tarea-card::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 5px;
}
.tarea-card.calendar-origen { border-left: 5px solid #1A5FA8 !important; background: linear-gradient(to right, #EAF2FF 0px, var(--surface2) 180px) !important;
}
.calendar-badge { display: inline-flex; align-items: center; gap: 4px; background: #EAF2FF; border: 1px solid #A0C0E8; color: #1A5FA8; font-family: 'Roboto Mono', monospace; font-size: 9px; padding: 2px 7px; border-radius: 2px; letter-spacing: 0.3px;
}
.recurrencia-badge { display: inline-flex; align-items: center; gap: 4px; background: #F4EEFF; border: 1px solid #C090E0; color: #7A3AA8; font-family: 'Roboto Mono', monospace; font-size: 9px; padding: 2px 7px; border-radius: 2px;
}
.tarea-card.MEDIA::before { background: linear-gradient(180deg, #E8A020, #C07808); }
.tarea-card.BAJA::before { background: linear-gradient(180deg, #5AA55A, #3A7A3A); opacity: 0.6; }
.tarea-card.ALTA { background: linear-gradient(to right, rgba(212,98,26,0.07) 0px, var(--surface2) 140px); }
.tarea-card.BAJA { opacity: 0.88; }
.card-inner { padding: 15px 16px 13px 20px; }
.card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.card-id-row { display: flex; align-items: center; gap: 6px; margin-bottom: 3px; }
.card-id { font-family: 'Roboto Mono', monospace; font-size: 11px; color: var(--text3); }
.card-equipo { font-family: 'Roboto Mono', monospace; font-size: 11px; color: var(--orange); background: var(--orange-tint); padding: 1px 6px; border: 1px solid var(--orange-tint2); }
.card-titulo { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 21px; line-height: 1.15; color: var(--text); }
.card-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.chip { font-family: 'Roboto Mono', monospace; font-size: 10px; padding: 2px 8px; border-radius: 2px; font-weight: 400; letter-spacing: 0.2px;
}
.chip-prioridad { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 13px; letter-spacing: 0.5px; padding: 3px 10px; }
.card-asignado { margin-left: auto; font-size: 12px; color: var(--text2); display: flex; align-items: center; gap: 4px; }
.avatar-sm { width: 28px; height: 28px; border-radius: 50%; background: var(--grad-orange); display: inline-flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: #fff; flex-shrink: 0;
}
.card-fecha-row { display: flex; align-items: center; gap: 5px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--bg2); }
.card-fecha { font-family: 'Roboto Mono', monospace; font-size: 11px; color: var(--text3); }
/* ── DETAIL ── */
.detail-view { position: fixed; inset: 0; background: var(--bg); z-index: 200; overflow-y: auto; max-width: 480px; margin: 0 auto; }
.detail-header { background: var(--grad-header); padding: 13px 16px; position: sticky; top: 0; z-index: 10; border-bottom: 3px solid var(--orange); box-shadow: 0 2px 12px rgba(0,0,0,0.3);
}
.back-btn { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #fff; font-size: 16px; padding: 5px 12px; cursor: pointer; font-family: 'Rajdhani', sans-serif; font-weight: 600; transition: background 0.15s;
}
.back-btn:hover { background: rgba(255,255,255,0.15); }
.detail-header-id { font-family: 'Roboto Mono', monospace; font-size: 10px; color: rgba(255,255,255,0.45); margin-bottom: 2px; }
.detail-header-title { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 20px; color: #fff; line-height: 1.1; }
.detail-body { padding: 18px 16px; }
.detail-section { background: var(--surface2); border: 1px solid var(--border); padding: 0; margin-bottom: 12px; box-shadow: var(--shadow-sm); }
.ds-header { background: var(--bg2); border-bottom: 1px solid var(--border); padding: 7px 14px; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: var(--text3); letter-spacing: 1.5px; text-transform: uppercase;
}
.ds-body { padding: 12px 14px; }
.detail-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 8px 0; border-bottom: 1px solid var(--bg2); }
.detail-row:last-child { border-bottom: none; padding-bottom: 0; }
.dr-label { font-size: 12px; color: var(--text3); flex-shrink: 0; min-width: 80px; }
.dr-value { font-size: 13px; font-family: 'Roboto Mono', monospace; color: var(--text); text-align: right; }
.desc-text { font-size: 14px; color: var(--text2); line-height: 1.65; }
/* ── ACCIONES DETAIL ── */
.acciones { padding: 16px; border-top: 1px solid var(--border); background: var(--surface2); display: flex; flex-direction: column; gap: 8px; }
.btn { padding: 14px; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 16px; letter-spacing: 1px; text-transform: uppercase; border: none; cursor: pointer; transition: all 0.18s; display: flex; align-items: center; justify-content: center; gap: 8px;
}
.btn-primary { background: var(--grad-orange-btn); color: #fff; box-shadow: var(--shadow-orange); }
.btn-primary:hover { background: linear-gradient(180deg, #F08040 0%, #D46020 50%, #C05010 100%); box-shadow: 0 6px 20px rgba(212,98,26,0.45); }
.btn-success { background: linear-gradient(180deg, #5AAA5A 0%, #3A8A3A 100%); color: #fff; box-shadow: 0 4px 12px rgba(58,138,58,0.3); }
.btn-ghost { background: transparent; color: var(--text2); border: 1px solid var(--border2); }
.btn-ghost:hover { border-color: var(--orange); color: var(--orange); }
/* ── FOTO EVIDENCIA ── */
.foto-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
.foto-slot { aspect-ratio: 1; border: 2px dashed var(--border2); display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; transition: all 0.18s; background: var(--bg); position: relative; overflow: hidden;
}
.foto-slot:hover { border-color: var(--orange); background: var(--orange-tint); }
.foto-slot.filled { border: 2px solid var(--border); cursor: default; }
.foto-slot img { width: 100%; height: 100%; object-fit: cover; display: block; }
.foto-slot-icon { font-size: 22px; color: var(--text3); margin-bottom: 4px; }
.foto-slot-label { font-family: 'Roboto Mono', monospace; font-size: 9px; color: var(--text3); text-align: center; line-height: 1.3; }
.foto-remove { position: absolute; top: 4px; right: 4px; width: 20px; height: 20px; background: rgba(200,75,0,0.85); border: none; color: #fff; font-size: 12px; display: flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 2px; line-height: 1;
}
.foto-auto-badge { background: #EEF7EE; border: 1px solid #4AA44A; padding: 10px 14px; display: flex; align-items: center; gap: 10px; margin-top: 4px;
}
.foto-auto-icon { font-size: 20px; color: #3A8A3A; flex-shrink: 0; }
.foto-auto-text { font-family: 'Roboto Mono', monospace; font-size: 11px; color: #2A6A2A; line-height: 1.4; }
.foto-hint { font-family: 'Roboto Mono', monospace; font-size: 10px; color: var(--text3); margin-top: 8px; text-align: center; }
/* ── ANTES / DESPUÉS ── */
.antes-despues-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ad-col { display: flex; flex-direction: column; gap: 6px; }
.ad-label-bar { display: flex; align-items: center; gap: 6px; padding: 5px 10px; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; letter-spacing: 1.2px; text-transform: uppercase;
}
.ad-label-bar.antes { background: #FFF0EA; border: 1px solid #E86030; color: #C84B00; }
.ad-label-bar.despues { background: #EEF7EE; border: 1px solid #4AA44A; color: #2A7A2A; }
.ad-main-area { aspect-ratio: 1; border: 2px dashed var(--border2); position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; background: var(--bg); transition: all 0.18s;
}
.ad-main-area.clickable { cursor: pointer; }
.ad-main-area.antes-col:hover { border-color: #E86030; background: #FFF0EA; }
.ad-main-area.despues-col:hover { border-color: #4AA44A; background: #EEF7EE; }
.ad-main-area img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ad-photo-icon { font-size: 24px; margin-bottom: 5px; }
.ad-photo-txt { font-family: 'Roboto Mono', monospace; font-size: 9px; color: var(--text3); text-align: center; line-height: 1.4; padding: 0 6px; }
.ad-remove { position: absolute; top: 5px; right: 5px; width: 22px; height: 22px; background: rgba(28,32,38,0.78); border: none; color: #fff; font-size: 12px; display: flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 2px;
}
.ad-extras { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-top: 6px; }
.ad-extra-slot { aspect-ratio: 1; border: 1px dashed var(--border2); position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--bg); cursor: pointer; transition: all 0.15s; font-size: 16px; color: var(--text3);
}
.ad-extra-slot:hover { border-color: var(--orange); background: var(--orange-tint); }
.ad-extra-slot img { width: 100%; height: 100%; object-fit: cover; }
.ad-extra-slot .ad-remove { top: 2px; right: 2px; width: 18px; height: 18px; font-size: 10px; }
.ad-comparacion-banner { margin-top: 12px; background: linear-gradient(90deg, #FFF3EE 0%, #F0F8F0 100%); border: 1px solid var(--border); padding: 10px 14px; display: flex; align-items: center; gap: 10px;
}
.ad-banner-imgs { display: flex; align-items: center; gap: 6px; }
.ad-banner-thumb { width: 36px; height: 36px; object-fit: cover; border: 1px solid var(--border); flex-shrink: 0;
}
.ad-banner-arrow { font-size: 18px; color: var(--text3); }
.ad-banner-text { font-family: 'Roboto Mono', monospace; font-size: 10px; color: var(--text2); line-height: 1.5; flex: 1; }
/* ── LOGO UPLOAD ── */
.logo-upload-wrap { position: relative; cursor: pointer; }
.logo-upload-wrap:hover .logo-overlay { opacity: 1; }
.logo-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.55); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s; clip-path: polygon(8% 0%, 92% 0%, 100% 8%, 100% 92%, 92% 100%, 8% 100%, 0% 92%, 0% 8%);
}
.logo-overlay-icon { font-size: 16px; color: #fff; }
.logo-img { width: 38px; height: 38px; object-fit: cover; clip-path: polygon(8% 0%, 92% 0%, 100% 8%, 100% 92%, 92% 100%, 8% 100%, 0% 92%, 0% 8%); box-shadow: var(--shadow-orange);
}
/* ── REASIGNACIÓN ── */
.reasign-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.tecnico-chip { display: flex; align-items: center; gap: 8px; background: var(--bg); border: 1px solid var(--border); padding: 8px 12px; cursor: pointer; transition: all 0.15s; font-family: 'Source Sans 3', sans-serif; font-size: 13px; color: var(--text2);
}
.tecnico-chip:hover { border-color: var(--orange); color: var(--orange); background: var(--orange-tint); }
.tecnico-chip.activo { background: var(--orange-tint); border-color: var(--orange); color: var(--orange-dark); font-weight: 600; }
.tecnico-chip.sin-asignar { border-style: dashed; color: var(--text3); }
.tecnico-chip.sin-asignar:hover { border-color: #C84B00; color: #C84B00; background: #FFF0EA; }
.tc-avatar { width: 26px; height: 26px; border-radius: 50%; flex-shrink: 0; background: var(--grad-orange); display: flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: #fff;
}
.tc-avatar.inactive { background: var(--border2); }
.tc-name { white-space: nowrap; }
/* ── GESTIÓN TÉCNICOS (pantalla) ── */
.tecnico-mgmt { position: fixed; inset: 0; background: var(--bg); z-index: 250; overflow-y: auto; max-width: 480px; margin: 0 auto; }
.tecnico-item { background: var(--surface2); border: 1px solid var(--border); padding: 12px 14px; margin-bottom: 8px; display: flex; align-items: center; gap: 12px; box-shadow: var(--shadow-sm);
}
.tecnico-item-avatar { width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0; background: var(--grad-orange); display: flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 15px; color: #fff;
}
.tecnico-item-name { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 17px; flex: 1; }
.tecnico-item-tareas { font-family: 'Roboto Mono', monospace; font-size: 10px; color: var(--text3); }
.tecnico-delete { background: transparent; border: 1px solid var(--border2); color: var(--text3); width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 14px; transition: all 0.15s; flex-shrink: 0;
}
.tecnico-delete:hover { border-color: #C84B00; color: #C84B00; background: #FFF0EA; }
.add-tecnico-form { background: var(--surface2); border: 1px solid var(--border); padding: 14px; margin-bottom: 16px; box-shadow: var(--shadow-sm);
}
.add-tecnico-row { display: flex; gap: 8px; }
/* ── LOGIN ── */
.login-screen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: var(--grad-header); padding: 24px;
}
.login-logo-wrap { width: 72px; height: 72px; background: var(--grad-orange); display: flex; align-items: center; justify-content: center; margin-bottom: 16px; clip-path: polygon(8% 0%,92% 0%,100% 8%,100% 92%,92% 100%,8% 100%,0% 92%,0% 8%); box-shadow: var(--shadow-orange);
}
.login-logo-txt { font-family: 'Rajdhani', sans-serif; font-weight: 800; font-size: 30px; color: #fff; letter-spacing: 1px; }
.login-title { font-family: 'Rajdhani', sans-serif; font-weight: 800; font-size: 26px; color: #fff; letter-spacing: 2px; margin-bottom: 4px; }
.login-sub { font-family: 'Roboto Mono', monospace; font-size: 10px; color: rgba(255,255,255,0.4); letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 36px; }
.login-box { width: 100%; max-width: 360px; background: var(--surface2); border: 1px solid var(--border); padding: 24px; box-shadow: var(--shadow-md);
}
.login-field { margin-bottom: 14px; }
.login-label { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: var(--text3); letter-spacing: 1.2px; text-transform: uppercase; display: block; margin-bottom: 5px; }
.login-input { width: 100%; background: var(--bg); border: 1px solid var(--border); color: var(--text); padding: 12px 14px; font-family: 'Source Sans 3', sans-serif; font-size: 15px; outline: none; transition: border-color 0.15s;
}
.login-input:focus { border-color: var(--orange); box-shadow: 0 0 0 3px rgba(212,98,26,0.12); }
.login-btn { width: 100%; padding: 14px; background: var(--grad-orange-btn); border: none; color: #fff; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 17px; letter-spacing: 1px; cursor: pointer; box-shadow: var(--shadow-orange); transition: all 0.18s; margin-top: 6px;
}
.login-btn:hover { background: linear-gradient(180deg, #F08040 0%, #D46020 50%, #C05010 100%); }
.login-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.login-error { background: #FFF0EA; border: 1px solid #E86030; color: #C84B00; padding: 10px 14px; font-family: 'Roboto Mono', monospace; font-size: 11px; margin-top: 12px; text-align: center;
}
.login-version { font-family: 'Roboto Mono', monospace; font-size: 9px; color: rgba(255,255,255,0.2); margin-top: 28px; letter-spacing: 1px; }
/* ── ROL BADGE ── */
.rol-badge { font-family: 'Roboto Mono', monospace; font-size: 9px; padding: 2px 8px; letter-spacing: 0.5px; border-radius: 2px;
}
.rol-admin { background: var(--orange-tint); border: 1px solid var(--orange-tint2); color: var(--orange-dark); }
.rol-tecnico { background: #EAF2FF; border: 1px solid #A0C0E8; color: #1A5FA8; }
/* ── FORM ── */
.form-group { margin-bottom: 14px; }
.form-label { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 11px; color: var(--text3); letter-spacing: 1.2px; text-transform: uppercase; margin-bottom: 5px; display: block;
}
.form-input, .form-select, .form-textarea { width: 100%; background: var(--surface2); border: 1px solid var(--border); color: var(--text); padding: 10px 13px; font-family: 'Source Sans 3', sans-serif; font-size: 14px; outline: none; transition: border-color 0.15s; appearance: none; box-shadow: inset 0 1px 3px rgba(0,0,0,0.06);
}
.form-input:focus, .form-select:focus, .form-textarea:focus { border-color: var(--orange); box-shadow: 0 0 0 3px rgba(212,98,26,0.12), inset 0 1px 3px rgba(0,0,0,0.06);
}
.form-textarea { resize: vertical; min-height: 80px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
/* ── EQUIPOS ── */
.equipo-card { background: var(--surface2); border: 1px solid var(--border); padding: 14px 16px; margin-bottom: 8px; display: flex; align-items: center; gap: 14px; box-shadow: var(--shadow-sm); cursor: pointer; transition: all 0.18s;
}
.equipo-card:hover { border-color: var(--orange); box-shadow: var(--shadow-md); }
.equipo-icon { width: 44px; height: 44px; background: var(--orange-tint); border: 1px solid var(--orange-tint2); display: flex; align-items: center; justify-content: center; font-size: 20px; color: var(--orange); flex-shrink: 0;
}
.equipo-id { font-family: 'Roboto Mono', monospace; font-size: 10px; color: var(--orange); margin-bottom: 2px; }
.equipo-nombre { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 17px; }
.equipo-sector { font-size: 12px; color: var(--text2); margin-top: 1px; }
.qr-box { margin-left: auto; width: 46px; height: 46px; background: #fff; border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; flex-shrink: 0; padding: 3px; box-shadow: var(--shadow-sm);
}
/* ── HISTORIAL ── */
.hist-card { background: var(--surface2); border: 1px solid var(--border); border-left: 5px solid var(--green, #4AA44A); padding: 13px 14px; margin-bottom: 8px; box-shadow: var(--shadow-sm);
}
.hist-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
.hist-titulo { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 17px; }
.hist-fecha { font-family: 'Roboto Mono', monospace; font-size: 10px; color: var(--text3); text-align: right; }
.hist-meta { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-top: 8px; }
/* ── CHIPS ── */
.chip-status { display: inline-flex; align-items: center; gap: 5px; font-family: 'Roboto Mono', monospace; font-size: 11px; padding: 4px 10px; border-radius: 2px;
}
.status-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
/* ── MODAL ── */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 300; display: flex; align-items: flex-end; }
.modal-box { background: var(--surface2); border-top: 3px solid var(--orange); padding: 22px 20px; width: 100%; max-width: 480px; margin: 0 auto; box-shadow: 0 -8px 30px rgba(0,0,0,0.2);
}
.modal-title { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 22px; margin-bottom: 8px; }
.modal-text { color: var(--text2); font-size: 14px; margin-bottom: 18px; line-height: 1.55; }
.modal-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
/* ── TOAST ── */
.toast { position: fixed; bottom: 76px; left: 50%; transform: translateX(-50%); background: var(--grad-orange-btn); color: #fff; padding: 10px 22px; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 15px; letter-spacing: 0.5px; z-index: 500; box-shadow: var(--shadow-orange); animation: toastIn 0.25s ease; white-space: nowrap;
}
@keyframes toastIn { from { opacity:0; transform: translateX(-50%) translateY(8px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }
/* ── EMPTY ── */
.empty { text-align: center; padding: 48px 20px; }
.empty-icon { font-size: 32px; opacity: 0.25; margin-bottom: 10px; }
.empty-label { font-family: 'Roboto Mono', monospace; font-size: 12px; color: var(--text3); }
/* ── FAB ── */
.fab { position: fixed; bottom: 80px; left: calc(50% - 230px); width: 62px; height: 62px; background: var(--grad-orange-btn); border: none; cursor: pointer; font-size: 32px; color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-orange), 0 4px 16px rgba(0,0,0,0.25); transition: all 0.18s; z-index: 50; clip-path: polygon(10% 0%,90% 0%,100% 10%,100% 90%,90% 100%,10% 100%,0% 90%,0% 10%);
}
.fab:hover { transform: scale(1.08); box-shadow: 0 6px 24px rgba(212,98,26,0.5); }
/* ── CONTACTOS ── */
.contacto-card { background: var(--surface2); border: 1px solid var(--border); padding: 14px 16px; margin-bottom: 8px; display: flex; align-items: center; gap: 14px; box-shadow: var(--shadow-sm); transition: all 0.18s;
}
.contacto-card:hover { border-color: var(--orange); }
.contacto-avatar { width: 46px; height: 46px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-weight: 800; font-size: 17px; color: #fff;
}
.contacto-nombre { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 18px; line-height: 1.1; }
.contacto-empresa { font-size: 12px; color: var(--text2); margin-top: 1px; }
.contacto-rubro { font-family: 'Roboto Mono', monospace; font-size: 9px; padding: 2px 7px; border-radius: 2px; margin-top: 5px; display: inline-block;
}
.contacto-acciones { display: flex; flex-direction: column; gap: 6px; margin-left: auto; flex-shrink: 0; }
.contacto-btn { display: flex; align-items: center; gap: 6px; padding: 7px 12px; border: none; cursor: pointer; font-weight: 600; font-family: 'Rajdhani', sans-serif; font-size: 13px; letter-spacing: 0.5px; transition: all 0.15s; white-space: nowrap;
}
.contacto-btn.llamar { background: var(--grad-orange-btn); color: #fff; box-shadow: 0 2px 8px rgba(212,98,26,0.3); }
.contacto-btn.llamar:hover { box-shadow: 0 4px 14px rgba(212,98,26,0.45); }
.contacto-btn.wsp { background: #25D366; color: #fff; }
.contacto-btn.wsp:hover { background: #1ebe5d; }
.contacto-btn.editar { background: var(--bg); border: 1px solid var(--border); color: var(--text2); }
.contacto-btn.editar:hover { border-color: var(--orange); color: var(--orange); }
.contacto-tel { font-family: 'Roboto Mono', monospace; font-size: 12px; color: var(--text2); margin-top: 3px; }
.contacto-nota { font-size: 12px; color: var(--text3); margin-top: 3px; font-style: italic; }
.contacto-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 300; display: flex; align-items: flex-end; }
.contacto-modal { background: var(--surface2); border-top: 3px solid var(--orange); padding: 22px 20px; width: 100%; max-width: 480px; margin: 0 auto; box-shadow: 0 -8px 30px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;
}
.contacto-modal-title { font-family: 'Rajdhani', sans-serif; font-weight: 800; font-size: 22px; margin-bottom: 16px; }
.contactos-search { width: 100%; background: var(--surface2); border: 1px solid var(--border); color: var(--text); padding: 10px 14px; font-family: 'Source Sans 3', sans-serif; font-size: 14px; outline: none; margin-bottom: 14px; transition: border-color 0.15s;
}
.contactos-search:focus { border-color: var(--orange); }
.rubro-filtros { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
`;
function Chip({ children, color, bg, border }) {
  return <span className="chip" style={{ color, background: bg || color + "18", border: `1px solid ${border || color + "50"}` }}>{children}</span>;
}
function PChip({ prioridad }) {
  const p = PRIORIDAD[prioridad];
  return <span className="chip chip-prioridad" style={{ color: p.color, background: p.bg, border: `1px solid ${p.border}` }}>{p.label}</span>;
}
function StatusChip({ status }) {
  const s = STATUS[status] || { color: "#999", bg: "#f0f0f0", dot: "#999" };
  return (
    <span className="chip-status" style={{ color: s.color, background: s.bg, border: `1px solid ${s.dot}30` }}>
      <span className="status-dot" style={{ background: s.dot }} />{status}
    </span>
  );
}
function initials(name) { return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
// Formatea fecha a DD/MM/YYYY limpio, sin hora ni zona horaria
function fmtFecha(str) {
  if (!str) return "";
  const s = String(str).trim();
  // YYYY-MM-DD → DD/MM/YYYY
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  // Ya está en DD/MM/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) return s.split(" ")[0];
  // Mon Mar 23 2026... → intentar parsear
  const d = new Date(s);
  if (!isNaN(d)) {
    const dd = String(d.getDate()).padStart(2,"0");
    const mm = String(d.getMonth()+1).padStart(2,"0");
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
  return s.split("T")[0].split(" ")[0];
}
// Helpers para múltiples técnicos por tarea (separados por coma)
function parseTecnicos(asignado_a) {
  if (!asignado_a) return [];
  return String(asignado_a).split(",").map(s => s.trim()).filter(Boolean);
}
function joinTecnicos(arr) {
  return (arr || []).filter(Boolean).join(", ");
}
function tieneAsignado(asignado_a, tecnico) {
  return parseTecnicos(asignado_a).some(t => t.toLowerCase() === tecnico.toLowerCase());
}
function TareasView({ tareas, onSelect, onNueva, usuarios }) {
  const [filtroSt, setFiltroSt] = useState("Activas");
  const [filtroUser, setFiltroUser] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const stFiltros = ["Activas", "Pendiente", "En curso", "Programada pendiente", "Realizadas"];
  const filtradas = tareas.filter(t => {
    const ms = filtroSt === "Activas" ? t.status !== "Realizada" : filtroSt === "Realizadas" ? t.status === "Realizada" : t.status === filtroSt;
    const mu = filtroUser === "Todos" || tieneAsignado(t.asignado_a, filtroUser);
    const mb = !busqueda || (t.titulo + " " + t.descripcion + " " + t.id + " " + t.equipo_id).toLowerCase().includes(busqueda.toLowerCase());
    return ms && mu && mb;
  }).sort((a, b) => ({ ALTA: 0, MEDIA: 1, BAJA: 2 }[a.prioridad] - { ALTA: 0, MEDIA: 1, BAJA: 2 }[b.prioridad]));
  const counts = {
    urgente: tareas.filter(t => t.prioridad === "ALTA" && t.status !== "Realizada").length,
    pend: tareas.filter(t => t.status === "Pendiente").length,
    curso: tareas.filter(t => t.status === "En curso").length,
    listo: (() => {
      const hoy = new Date();
      const mes = hoy.getMonth();
      const anio = hoy.getFullYear();
      return tareas.filter(t => {
        if (t.status !== "Realizada") return false;
        const fecha = t.fecha_fin || t.fecha_agendado || "";
        const m = String(fecha).match(/(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return false;
        return parseInt(m[2]) - 1 === mes && parseInt(m[1]) === anio;
      }).length;
    })(),
  };
  return (
    <div className="content">
      {/* Buscador */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <input
          className="contactos-search"
          style={{ marginBottom: 0, paddingLeft: 36 }}
          placeholder="Buscar por título, descripción, ID, equipo..."
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
        <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 14, color: "var(--text3)" }}>🔍</span>
        {busqueda && (
          <button onClick={() => setBusqueda("")} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text3)", cursor: "pointer", fontSize: 16, padding: 4 }}>✕</button>
        )}
      </div>
      {/* Stats */}
      <div className="stats-bar">
        <div className="stat-card urgente">
          <div className="stat-num" style={{ color: "var(--orange)" }}>{counts.urgente}</div>
          <div className="stat-label">Urgentes</div>
        </div>
        <div className="stat-card pend">
          <div className="stat-num" style={{ color: "#C07808" }}>{counts.pend}</div>
          <div className="stat-label">Pend.</div>
        </div>
        <div className="stat-card curso">
          <div className="stat-num" style={{ color: "#7A3AA8" }}>{counts.curso}</div>
          <div className="stat-label">En curso</div>
        </div>
        <div className="stat-card listo">
          <div className="stat-num" style={{ color: "#3A8A3A" }}>{counts.listo}</div>
          <div className="stat-label">Este mes</div>
        </div>
      </div>
      <div className="section-title">Filtrar por técnico</div>
      <div className="filtros">
        {["Todos", ...usuarios].map(u => (
          <button key={u} className={`filtro-btn${filtroUser === u ? " active" : ""}`} onClick={() => setFiltroUser(u)}>{u}</button>
        ))}
      </div>
      <div className="section-title">Estado</div>
      <div className="filtros">
        {stFiltros.map(s => (
          <button key={s} className={`filtro-btn${filtroSt === s ? " active" : ""}`} onClick={() => setFiltroSt(s)}>{s}</button>
        ))}
      </div>
      {filtradas.length === 0
        ? <div className="empty"><div className="empty-icon">✓</div><div className="empty-label">Sin tareas en este filtro</div></div>
        : (() => {
          const hoy = new Date(); hoy.setHours(0,0,0,0);
          const grupos = [
            { key: "ALTA",  label: "🔴 Urgentes",  color: "#D4621A" },
            { key: "MEDIA", label: "🟡 Media prioridad", color: "#C07808" },
            { key: "BAJA",  label: "🟢 Baja prioridad",  color: "#3A8A3A" },
          ];
          return grupos.map(({ key, label, color }) => {
            const grupo = filtradas.filter(t => t.prioridad === key);
            if (grupo.length === 0) return null;
            return (
              <div key={key}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  margin: "16px 0 8px", padding: "0 2px",
                }}>
                  <div style={{ flex: 1, height: 1, background: `${color}40` }} />
                  <span style={{
                    fontFamily: "'Rajdhani', sans-serif", fontWeight: 700,
                    fontSize: 11, letterSpacing: 1.2, color, textTransform: "uppercase",
                  }}>{label} · {grupo.length}</span>
                  <div style={{ flex: 1, height: 1, background: `${color}40` }} />
                </div>
                {grupo.map(t => {
                  const fechaEv = t.fecha_agendado ? new Date(t.fecha_agendado + "T00:00:00") : null;
                  const diasVencida = fechaEv && t.status !== "Realizada"
                    ? Math.floor((hoy - fechaEv) / (1000*60*60*24))
                    : 0;
                  return (
                    <div key={t.id} className={`tarea-card ${t.prioridad}${t.origen === "calendar" ? " calendar-origen" : ""}`} onClick={() => onSelect(t)}>
                      <div className="card-inner">
                        <div className="card-id-row">
                          <span className="card-id">{t.id}</span>
                          {t.equipo_id && <span className="card-equipo">{t.equipo_id}</span>}
                          {t.origen === "calendar" && <span className="calendar-badge">📅 Agenda</span>}
                          {t.recurrencia && <span className="recurrencia-badge">🔁 {t.recurrencia}</span>}
                          {diasVencida > 0 && (
                            <span style={{
                              fontFamily: "'Roboto Mono', monospace", fontSize: 9,
                              background: "#FFF0EA", border: "1px solid #E86030", color: "#C84B00",
                              padding: "2px 6px", borderRadius: 2,
                            }}>⚠ {diasVencida}d vencida</span>
                          )}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                          <div className="card-titulo">{t.titulo}</div>
                          <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                            {parseTecnicos(t.asignado_a).slice(0, 3).map((tec, idx) => (
                              <div key={tec} className="avatar-sm" style={{ marginLeft: idx > 0 ? -8 : 0, border: "2px solid var(--surface2)", zIndex: 10 - idx }}>{initials(tec)}</div>
                            ))}
                            {parseTecnicos(t.asignado_a).length > 3 && (
                              <div className="avatar-sm" style={{ marginLeft: -8, background: "#666", border: "2px solid var(--surface2)", fontSize: 10 }}>+{parseTecnicos(t.asignado_a).length - 3}</div>
                            )}
                          </div>
                        </div>
                        <div className="card-chips">
                          <StatusChip status={t.status} />
                          <Chip color={TIPO[t.tipo]?.color || "#888"}>{TIPO[t.tipo]?.icon} {t.tipo}</Chip>
                        </div>
                        <div className="card-fecha-row">
                          <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><rect x="1" y="2" width="10" height="9" rx="1" stroke="#8090A0" strokeWidth="1.2"/><path d="M4 1v2M8 1v2M1 5h10" stroke="#8090A0" strokeWidth="1.2" strokeLinecap="round"/></svg>
                          <span className="card-fecha">{fmtFecha(t.fecha_agendado) || "Sin fecha"}</span>
                          <span className="card-fecha" style={{ marginLeft: 8, color: "var(--text2)" }}>· {parseTecnicos(t.asignado_a).join(" · ") || "Sin asignar"}</span>
                          {t.notas && <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, background:"rgba(212,98,26,0.08)", border:"1px solid rgba(212,98,26,0.2)", color:"var(--orange)", padding:"2px 6px", marginLeft:"auto" }}>🔒 Nota</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          });
        })()
      }
      {onNueva && <button className="fab" onClick={onNueva}>+</button>}
    </div>
  );
}
function FotoEvidencia({ fotos, onFotosChange, tareaStatus, onAutoComplete }) {
  const MAX = 3;
  const fileRef = { current: null };
  const handleFile = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    const remaining = MAX - fotos.length;
    const toAdd = files.slice(0, remaining);
    Promise.all(toAdd.map(file => new Promise(res => {
      const r = new FileReader(); r.onload = ev => res(ev.target.result); r.readAsDataURL(file);
    }))).then(newUrls => {
      const updated = [...fotos, ...newUrls];
      onFotosChange(updated);
      if (fotos.length === 0 && updated.length > 0 && tareaStatus !== "Realizada") onAutoComplete();
    });
    e.target.value = "";
  };
  const slots = Array.from({ length: MAX });
  return (
    <div>
      <input type="file" accept="image/*" multiple style={{ display: "none" }} onChange={handleFile} id="foto-input-evidencia" />
      <div className="foto-grid">
        {slots.map((_, i) => {
          const url = fotos[i];
          if (url) return (
            <div key={i} className="foto-slot filled">
              <img src={url} alt={`Foto ${i + 1}`} />
              <button className="foto-remove" onClick={() => onFotosChange(fotos.filter((_, j) => j !== i))}>✕</button>
            </div>
          );
          if (i === fotos.length) return (
            <label key={i} className="foto-slot" htmlFor="foto-input-evidencia" style={{ cursor: "pointer" }}>
              <div className="foto-slot-icon">📷</div>
              <div className="foto-slot-label">Agregar<br />foto</div>
            </label>
          );
          return (
            <div key={i} className="foto-slot" style={{ opacity: 0.3, cursor: "default" }}>
              <div className="foto-slot-icon" style={{ fontSize: 14 }}>○</div>
              <div className="foto-slot-label">Foto {i + 1}</div>
            </div>
          );
        })}
      </div>
      {fotos.length === 0 && tareaStatus !== "Realizada" && (
        <div className="foto-hint">Al subir la 1ª foto → tarea se marca como Realizada automáticamente</div>
      )}
      {fotos.length > 0 && (
        <div className="foto-auto-badge">
          <div className="foto-auto-icon">✓</div>
          <div className="foto-auto-text">
            <strong>{fotos.length} foto{fotos.length > 1 ? "s" : ""} de evidencia</strong><br />
            Tarea marcada como Realizada automáticamente.
          </div>
        </div>
      )}
    </div>
  );
}
function AntesDepues({ fotosAntes, fotosDespues, onAntesChange, onDespuesChange, tareaStatus, onAutoComplete }) {
  const readFiles = (files, existing, max) => {
    const remaining = max - existing.length;
    const toAdd = Array.from(files).slice(0, remaining);
    return Promise.all(toAdd.map(f => new Promise(res => {
      const r = new FileReader(); r.onload = ev => res(ev.target.result); r.readAsDataURL(f);
    })));
  };
  const handleAntes = (e) => {
    readFiles(e.target.files, fotosAntes, 3).then(newUrls => {
      onAntesChange([...fotosAntes, ...newUrls]);
    });
    e.target.value = "";
  };
  const handleDespues = (e) => {
    readFiles(e.target.files, fotosDespues, 3).then(newUrls => {
      const updated = [...fotosDespues, ...newUrls];
      onDespuesChange(updated);
      if (fotosDespues.length === 0 && updated.length > 0 && tareaStatus !== "Realizada") {
        onAutoComplete();
      }
    });
    e.target.value = "";
  };
  const ColFotos = ({ fotos, onRemove, inputId, onInput, colorClass, label, icon, hint }) => (
    <div className="ad-col">
      <div className={`ad-label-bar ${colorClass}`}>{icon} {label}</div>
      <input type="file" accept="image/*" multiple style={{ display: "none" }} id={inputId} onChange={onInput} />
      {/* Foto principal */}
      {fotos[0] ? (
        <div className="ad-main-area">
          <img src={fotos[0]} alt="principal" />
          <button className="ad-remove" onClick={() => onRemove(0)}>✕</button>
        </div>
      ) : (
        <label htmlFor={inputId} className={`ad-main-area clickable ${colorClass}-col`}>
          <div className="ad-photo-icon">{icon}</div>
          <div className="ad-photo-txt">{hint}</div>
        </label>
      )}
      {/* Fotos adicionales (2 y 3) */}
      {fotos[0] && (
        <div className="ad-extras">
          {[1, 2].map(i => fotos[i] ? (
            <div key={i} className="ad-extra-slot">
              <img src={fotos[i]} alt={`extra ${i}`} />
              <button className="ad-remove" onClick={() => onRemove(i)}>✕</button>
            </div>
          ) : fotos.length === i ? (
            <label key={i} htmlFor={inputId} className="ad-extra-slot">+</label>
          ) : (
            <div key={i} className="ad-extra-slot" style={{ opacity: 0.25, cursor: "default" }}>○</div>
          ))}
          <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 9, color: "var(--text3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {fotos.length}/3
          </div>
        </div>
      )}
    </div>
  );
  const removeAntes = (i) => onAntesChange(fotosAntes.filter((_, j) => j !== i));
  const removeDespues = (i) => onDespuesChange(fotosDespues.filter((_, j) => j !== i));
  return (
    <div>
      <div className="antes-despues-wrap">
        <ColFotos
          fotos={fotosAntes} onRemove={removeAntes}
          inputId="foto-antes" onInput={handleAntes}
          colorClass="antes" label="Antes" icon="⚠"
          hint={"Foto del\ndesperfecto"}
        />
        <ColFotos
          fotos={fotosDespues} onRemove={removeDespues}
          inputId="foto-despues" onInput={handleDespues}
          colorClass="despues" label="Después" icon="✓"
          hint={"Foto al\ncompletar"}
        />
      </div>
      {/* Banner de comparación cuando hay ambas */}
      {fotosAntes.length > 0 && fotosDespues.length > 0 && (
        <div className="ad-comparacion-banner">
          <div className="ad-banner-imgs">
            <img src={fotosAntes[0]} className="ad-banner-thumb" alt="antes" />
            <div className="ad-banner-arrow">→</div>
            <img src={fotosDespues[0]} className="ad-banner-thumb" alt="despues" />
          </div>
          <div className="ad-banner-text">
            <strong>Comparación registrada</strong><br />
            {fotosAntes.length} foto{fotosAntes.length > 1 ? "s" : ""} antes · {fotosDespues.length} foto{fotosDespues.length > 1 ? "s" : ""} después
          </div>
        </div>
      )}
      {/* Hint cuando falta la foto después */}
      {fotosDespues.length === 0 && tareaStatus !== "Realizada" && (
        <div className="foto-hint" style={{ marginTop: 10 }}>
          La foto <strong>Después</strong> dispara la automatización → tarea Realizada
        </div>
      )}
      {/* Badge de completado */}
      {fotosDespues.length > 0 && (
        <div className="foto-auto-badge" style={{ marginTop: 10 }}>
          <div className="foto-auto-icon">✓</div>
          <div className="foto-auto-text">
            <strong>Evidencia fotográfica completa</strong><br />
            Tarea marcada como Realizada automáticamente.
          </div>
        </div>
      )}
    </div>
  );
}
function TareaDetail({ tarea, onBack, onUpdate, onDelete, showToast, usuarios, currentUser }) {
  const isAdmin = currentUser?.rol === "admin";
  const [modal, setModal] = useState(null);
  const [fotosAntes, setFotosAntes] = useState(tarea.fotosAntes || []);
  const [fotosDespues, setFotosDespues] = useState(tarea.fotosDespues || []);
  const [editDesc, setEditDesc] = useState(false);
  const [desc, setDesc] = useState(tarea.descripcion || "");
  const [editTitulo, setEditTitulo] = useState(false);
  const [titulo, setTitulo] = useState(tarea.titulo || "");
  const [notas, setNotas] = useState(tarea.notas || "");
  const [editNotas, setEditNotas] = useState(false);
  const saveNotas = () => {
    setEditNotas(false);
    onUpdate({ ...tarea, notas, fotosAntes, fotosDespues });
    showToast("✓ Nota guardada");
  };
  const saveTitulo = () => {
    if (!titulo.trim()) return;
    setEditTitulo(false);
    onUpdate({ ...tarea, titulo: titulo.trim(), fotosAntes, fotosDespues });
    showToast("✓ Título guardado");
  };
  const saveDesc = () => {
    setEditDesc(false);
    onUpdate({ ...tarea, descripcion: desc, fotosAntes, fotosDespues });
    showToast("✓ Descripción guardada");
  };
  const accion = (tipo) => {
    if (tipo === "iniciar") onUpdate({ ...tarea, status: "En curso", fecha_inicio: new Date().toISOString().split("T")[0], fotosAntes, fotosDespues });
    if (tipo === "completar") onUpdate({ ...tarea, status: "Realizada", fecha_fin: new Date().toISOString().split("T")[0], fotosAntes, fotosDespues });
    setModal(null);
  };
  const handleAntesChange = (nuevas) => {
    setFotosAntes(nuevas);
    onUpdate({ ...tarea, fotosAntes: nuevas, fotosDespues });
  };
  const handleDespuesChange = (nuevas) => {
    setFotosDespues(nuevas);
    onUpdate({ ...tarea, fotosAntes, fotosDespues: nuevas });
  };
  const handleAutoComplete = () => {
    const hoy = new Date().toISOString().split("T")[0];
    onUpdate({ ...tarea, fotosAntes, fotosDespues, status: "Realizada", fecha_fin: hoy, fecha_inicio: tarea.fecha_inicio || hoy });
    showToast("📷 Foto 'Después' subida → Tarea marcada como Realizada");
  };
  return (
    <div className="detail-view">
      <div className="detail-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%" }}>
          <button className="back-btn" onClick={onBack}>←</button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="detail-header-id" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span>{tarea.id} · {tarea.equipo_id || "—"}</span>
              {tarea.origen === "calendar" && <span className="calendar-badge">📅 Agenda</span>}
              {tarea.recurrencia && <span className="recurrencia-badge">🔁 {tarea.recurrencia}</span>}
            </div>
            {isAdmin && editTitulo ? (
              <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 3 }}>
                <input
                  value={titulo}
                  onChange={e => setTitulo(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && saveTitulo()}
                  autoFocus
                  style={{ flex: 1, background: "rgba(255,255,255,0.12)", border: "1px solid var(--orange)", color: "#fff", padding: "4px 8px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 16, outline: "none" }}
                />
                <button onClick={saveTitulo} style={{ background: "var(--grad-orange-btn)", border: "none", color: "#fff", padding: "4px 10px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 12 }}>✓</button>
                <button onClick={() => { setEditTitulo(false); setTitulo(tarea.titulo); }} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", padding: "4px 8px", cursor: "pointer", fontSize: 12 }}>✕</button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div className="detail-header-title" style={{ flex: 1 }}>{titulo}</div>
                {isAdmin && <button onClick={() => setEditTitulo(true)} style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.6)", padding: "2px 8px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 11, flexShrink: 0 }}>✎</button>}
              </div>
            )}
          </div>
          {isAdmin && (
            <button onClick={() => setModal("eliminar")} style={{ background: "rgba(200,75,0,0.2)", border: "1px solid rgba(200,75,0,0.4)", color: "#FF8060", padding: "6px 10px", cursor: "pointer", fontSize: 16, flexShrink: 0 }} title="Eliminar tarea">🗑</button>
          )}
        </div>
      </div>
      <div className="detail-body">
        {/* Estado */}
        <div className="detail-section">
          <div className="ds-header">Estado y clasificación</div>
          <div className="ds-body" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <PChip prioridad={tarea.prioridad} />
            <StatusChip status={tarea.status} />
            <Chip color={TIPO[tarea.tipo].color}>{TIPO[tarea.tipo].icon} {tarea.tipo}</Chip>
          </div>
        </div>
        {/* Descripción editable */}
        <div className="detail-section">
          <div className="ds-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Descripción</span>
            {!editDesc
              ? <button onClick={() => setEditDesc(true)} style={{ background: "none", border: "1px solid var(--border2)", color: "var(--text3)", padding: "2px 10px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 11, letterSpacing: 0.5 }}>✎ Editar</button>
              : <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { setEditDesc(false); setDesc(tarea.descripcion || ""); }} style={{ background: "none", border: "1px solid var(--border2)", color: "var(--text3)", padding: "2px 10px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 11 }}>Cancelar</button>
                  <button onClick={saveDesc} style={{ background: "var(--grad-orange-btn)", border: "none", color: "#fff", padding: "2px 12px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 11, letterSpacing: 0.5 }}>✓ Guardar</button>
                </div>
            }
          </div>
          <div className="ds-body">
            {editDesc
              ? <textarea
                  className="form-textarea"
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  autoFocus
                  style={{ minHeight: 100, fontSize: 14 }}
                />
              : <p className="desc-text" style={{ cursor: "pointer" }} onClick={() => setEditDesc(true)}>
                  {desc || <span style={{ color: "var(--text3)", fontStyle: "italic" }}>Sin descripción. Tocá para agregar.</span>}
                </p>
            }
          </div>
        </div>
        {/* Notas internas */}
        <div className="detail-section">
          <div className="ds-header" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span>🔒 Notas internas</span>
            {!editNotas
              ? <button onClick={() => setEditNotas(true)} style={{ background:"none", border:"1px solid var(--border2)", color:"var(--text3)", padding:"2px 10px", cursor:"pointer", fontFamily:"'Rajdhani', sans-serif", fontWeight:600, fontSize:11, letterSpacing:0.5 }}>✎ {notas ? "Editar" : "Agregar"}</button>
              : <div style={{ display:"flex", gap:6 }}>
                  <button onClick={() => { setEditNotas(false); setNotas(tarea.notas || ""); }} style={{ background:"none", border:"1px solid var(--border2)", color:"var(--text3)", padding:"2px 10px", cursor:"pointer", fontFamily:"'Rajdhani', sans-serif", fontWeight:600, fontSize:11 }}>Cancelar</button>
                  <button onClick={saveNotas} style={{ background:"var(--grad-orange-btn)", border:"none", color:"#fff", padding:"2px 12px", cursor:"pointer", fontFamily:"'Rajdhani', sans-serif", fontWeight:700, fontSize:11, letterSpacing:0.5 }}>✓ Guardar</button>
                </div>
            }
          </div>
          <div className="ds-body">
            {/* Badge de estado rápido */}
            {!editNotas && (
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom: notas ? 10 : 0 }}>
                {["⏳ Esperando repuesto", "🔧 En proceso", "⚠ Pausada", "✅ Revisado por admin"].map(tag => (
                  <button key={tag} onClick={() => { setNotas(n => n ? n + "\n" + tag : tag); setEditNotas(true); }}
                    style={{ background:"var(--bg)", border:"1px solid var(--border)", color:"var(--text2)", padding:"3px 10px", cursor:"pointer", fontFamily:"'Source Sans 3', sans-serif", fontSize:11, borderRadius:2 }}>
                    {tag}
                  </button>
                ))}
              </div>
            )}
            {editNotas
              ? <textarea
                  className="form-textarea"
                  value={notas}
                  onChange={e => setNotas(e.target.value)}
                  autoFocus
                  placeholder={"Ej: Esperando repuesto de bomba...\nConsultar con Federico sobre el proveedor.\nPausada hasta el lunes."}
                  style={{ minHeight:100, fontSize:13, marginTop:8 }}
                />
              : notas
                ? <div style={{ whiteSpace:"pre-wrap", fontSize:13, color:"var(--text2)", lineHeight:1.6, background:"rgba(212,98,26,0.04)", border:"1px solid rgba(212,98,26,0.12)", padding:"10px 12px", borderLeft:"3px solid var(--orange)" }}>
                    {notas}
                  </div>
                : <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:11, color:"var(--text3)", fontStyle:"italic" }}>
                    Sin notas. Usá los botones de arriba o tocá Agregar.
                  </div>
            }
          </div>
        </div>
        {/* Datos + Reasignación */}
        <div className="detail-section">
          <div className="ds-header">Información de la tarea</div>
          <div className="ds-body">
            {[["Agendado", fmtFecha(tarea.fecha_agendado)], ["Inicio", fmtFecha(tarea.fecha_inicio) || "—"], ["Finalización", fmtFecha(tarea.fecha_fin) || "—"], ["Creado por", tarea.creado_por || "—"]].map(([l, v]) => (
              <div className="detail-row" key={l}>
                <span className="dr-label">{l}</span>
                <span className="dr-value">{v}</span>
              </div>
            ))}
            {/* Prioridad editable */}
            <div className="detail-row">
              <span className="dr-label">Prioridad</span>
              <div style={{ display: "flex", gap: 6 }}>
                {["ALTA", "MEDIA", "BAJA"].map(p => (
                  <button key={p} onClick={() => { onUpdate({ ...tarea, prioridad: p }); showToast(`✓ Prioridad: ${p}`); }}
                    style={{
                      padding: "4px 12px", border: "1px solid", cursor: "pointer",
                      fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 12,
                      background: tarea.prioridad === p ? PRIORIDAD[p].bg : "transparent",
                      color: PRIORIDAD[p].color,
                      borderColor: tarea.prioridad === p ? PRIORIDAD[p].border : "var(--border)",
                      opacity: tarea.prioridad === p ? 1 : 0.5,
                    }}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        {/* Asignación — solo admin puede reasignar (multi-técnico) */}
        <div className="detail-section">
          <div className="ds-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Técnicos asignados</span>
            {isAdmin && (
              <span style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>
                Tocá para asignar / desasignar
              </span>
            )}
          </div>
          <div className="ds-body">
            {isAdmin ? (
              <div className="reasign-grid">
                <div
                  className={`tecnico-chip sin-asignar${!tarea.asignado_a ? " activo" : ""}`}
                  onClick={() => { onUpdate({ ...tarea, asignado_a: "" }); showToast("Tarea desasignada"); }}
                >
                  <div className="tc-avatar inactive" style={{ fontSize: 14 }}>—</div>
                  <span className="tc-name">Sin asignar</span>
                </div>
                {usuarios.map(u => {
                  const lista = parseTecnicos(tarea.asignado_a);
                  const activo = lista.includes(u);
                  return (
                    <div key={u} className={`tecnico-chip${activo ? " activo" : ""}`}
                      onClick={() => {
                        const nuevaLista = activo ? lista.filter(x => x !== u) : [...lista, u];
                        onUpdate({ ...tarea, asignado_a: joinTecnicos(nuevaLista) });
                        showToast(activo ? `${u} quitado` : `+ ${u} asignado`);
                      }}>
                      <div className="tc-avatar">{initials(u)}</div>
                      <span className="tc-name">{u}</span>
                      {activo && <span style={{ marginLeft: 4, color: "var(--orange-dark)", fontWeight: 700 }}>✓</span>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {parseTecnicos(tarea.asignado_a).length === 0 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}>
                    <div className="tc-avatar inactive">—</div>
                    <span style={{ fontFamily: "'Source Sans 3'", fontSize: 14, color: "var(--text3)" }}>Sin asignar</span>
                  </div>
                ) : parseTecnicos(tarea.asignado_a).map(u => (
                  <div key={u} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}>
                    <div className="tc-avatar">{initials(u)}</div>
                    <span style={{ fontFamily: "'Source Sans 3'", fontSize: 14, color: "var(--text)" }}>{u}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        {/* Antes / Después */}
        <div className="detail-section">
          <div className="ds-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span>Registro fotográfico</span>
            <span style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>
              Antes · Después
            </span>
          </div>
          <div className="ds-body">
            <AntesDepues
              fotosAntes={fotosAntes}
              fotosDespues={fotosDespues}
              onAntesChange={handleAntesChange}
              onDespuesChange={handleDespuesChange}
              tareaStatus={tarea.status}
              onAutoComplete={handleAutoComplete}
            />
          </div>
        </div>
      </div>
      <div className="acciones">
        {(tarea.status === "Pendiente" || tarea.status === "Programada pendiente") &&
          <button className="btn btn-primary" onClick={() => setModal("iniciar")}>▶ Iniciar tarea</button>}
        {tarea.status === "En curso" &&
          <button className="btn btn-success" onClick={() => setModal("completar")}>✓ Marcar como realizada</button>}
        {tarea.status === "Realizada" &&
          <div style={{ background: "#EEF7EE", border: "1px solid #4AA44A", padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: "#3A8A3A", fontSize: 18 }}>✓</span>
            <span style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 11, color: "#2A6A2A" }}>
              Completada el {fmtFecha(tarea.fecha_fin)}
            </span>
          </div>}
        <button className="btn btn-ghost" onClick={onBack}>← Volver a tareas</button>
      </div>
      {modal === "eliminar" && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-title">¿Eliminar tarea?</div>
            <div className="modal-text">Se eliminará <strong>{titulo}</strong>. Esta acción no se puede deshacer.</div>
            <div className="modal-btns">
              <button className="btn btn-ghost" style={{ padding: 12 }} onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn" style={{ padding: 12, background: "#C84B00", color: "#fff" }} onClick={() => { onDelete(tarea.id); showToast("🗑 Tarea eliminada"); onBack(); }}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
      {(modal === "iniciar" || modal === "completar") && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-title">{modal === "iniciar" ? "¿Iniciar tarea?" : "¿Marcar como realizada?"}</div>
            <div className="modal-text">
              {modal === "iniciar"
                ? "Se registrará la fecha de inicio y el estado cambiará a En curso."
                : "Se registrará la fecha de finalización. La tarea quedará en el historial."}
            </div>
            <div className="modal-btns">
              <button className="btn btn-ghost" style={{ padding: 12 }} onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" style={{ padding: 12 }} onClick={() => accion(modal)}>Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function NuevaTarea({ onBack, onCreate, usuarios, currentUser, equipos, equipoPrefill }) {
  const hoy = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
  const [f, setF] = useState({ titulo: "", descripcion: "", prioridad: "MEDIA", tipo: "Correctiva", asignado_a: usuarios[0] || "", fecha_agendado: hoy, equipo_id: equipoPrefill?.equipoId || "" });
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const [scanMode, setScanMode] = useState(false);
  const [equipoNombre, setEquipoNombre] = useState(equipoPrefill?.equipoNombre || "");
  const [scanStatus, setScanStatus] = useState(""); // "", "scanning", "found", "error"
  const videoRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const rafRef = React.useRef(null);

  const seleccionarEquipo = (eq) => {
    set("equipo_id", eq.id);
    setEquipoNombre(eq.nombre);
    setScanMode(false);
    setScanStatus("");
  };

  // Procesa un frame del video buscando QR con jsQR
  const scanFrame = React.useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== 4) {
      rafRef.current = requestAnimationFrame(scanFrame);
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // jsQR debe estar disponible globalmente
    if (typeof jsQR !== "undefined") {
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
      if (code) {
        // Extraer equipo_id de la URL escaneada
        // Formato esperado: https://.../?equipo=XXXX
        const url = code.data;
        const match = url.match(/[?&]equipo=([^&]+)/);
        const eqId = match ? match[1] : url.trim();
        // Buscar el equipo en la lista
        const eq = equipos?.find(e => e.id === eqId);
        if (eq) {
          setScanStatus("found");
          detenerCamara();
          seleccionarEquipo(eq);
          return;
        } else {
          // QR válido pero equipo no registrado — igual asignar el ID
          setScanStatus("found");
          detenerCamara();
          set("equipo_id", eqId);
          setEquipoNombre(eqId);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [equipos]);

  const iniciarCamara = async () => {
    setScanMode("camara");
    setScanStatus("scanning");
    // Cargar jsQR dinámicamente si no está cargado
    if (typeof jsQR === "undefined") {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      }).catch(() => null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          rafRef.current = requestAnimationFrame(scanFrame);
        };
      }
    } catch(e) {
      setScanStatus("error");
      setScanMode("lista");
    }
  };

  const detenerCamara = () => {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setScanMode(false);
    setScanStatus("");
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  // Re-arrancar scanFrame cuando cambia equipos
  useEffect(() => {
    if (scanMode === "camara" && streamRef.current) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(scanFrame);
    }
  }, [scanFrame, scanMode]);

  const equipoSeleccionado = equipos?.find(e => e.id === f.equipo_id);
  return (
    <div className="detail-view">
      <div className="detail-header">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button className="back-btn" onClick={onBack}>← Volver</button>
          <div className="detail-header-title">Nueva tarea</div>
        </div>
      </div>
      <div className="detail-body">
        <div className="form-group">
          <label className="form-label">Título *</label>
          <input className="form-input" value={f.titulo} onChange={e => set("titulo", e.target.value)} placeholder="Ej: Falla en bomba..." />
        </div>
        <div className="form-group">
          <label className="form-label">Descripción</label>
          <textarea className="form-textarea" value={f.descripcion} onChange={e => set("descripcion", e.target.value)} placeholder="Descripción detallada..." />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Prioridad</label>
            <select className="form-select" value={f.prioridad} onChange={e => set("prioridad", e.target.value)}>
              <option>ALTA</option><option>MEDIA</option><option>BAJA</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Tipo</label>
            <select className="form-select" value={f.tipo} onChange={e => set("tipo", e.target.value)}>
              <option>Correctiva</option><option>Preventiva</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Asignar a (uno o más)</label>
          <div className="reasign-grid" style={{ marginBottom: 4 }}>
            <div
              className={`tecnico-chip sin-asignar${!f.asignado_a ? " activo" : ""}`}
              onClick={() => set("asignado_a", "")}
            >
              <div className="tc-avatar inactive" style={{ fontSize: 14 }}>—</div>
              <span className="tc-name">Sin asignar</span>
            </div>
            {usuarios.map(u => {
              const lista = parseTecnicos(f.asignado_a);
              const activo = lista.includes(u);
              return (
                <div key={u} className={`tecnico-chip${activo ? " activo" : ""}`} onClick={() => {
                  const nueva = activo ? lista.filter(x => x !== u) : [...lista, u];
                  set("asignado_a", joinTecnicos(nueva));
                }}>
                  <div className="tc-avatar">{initials(u)}</div>
                  <span className="tc-name">{u}</span>
                  {activo && <span style={{ marginLeft: 4, color: "var(--orange-dark)", fontWeight: 700 }}>✓</span>}
                </div>
              );
            })}
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Fecha agendado</label>
            <input type="date" className="form-input" value={f.fecha_agendado} onChange={e => set("fecha_agendado", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Equipo</label>
            {/* Equipo seleccionado */}
            {equipoSeleccionado ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--orange-tint)", border: "1px solid var(--orange-tint2)", padding: "10px 14px" }}>
                <span style={{ fontSize: 20 }}>{{ Planta:"⚙", Transporte:"🚛", Eléctrico:"⚡", Depósito:"📦", Laboratorio:"🔬", Otro:"▣" }[equipoSeleccionado.sector] || "▣"}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 15 }}>{equipoSeleccionado.nombre}</div>
                  <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--orange)" }}>{equipoSeleccionado.id}</div>
                </div>
                <button onClick={() => { set("equipo_id", ""); setEquipoNombre(""); }} style={{ background: "none", border: "1px solid var(--orange-tint2)", color: "var(--orange)", padding: "4px 10px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 12 }}>✕ Quitar</button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={iniciarCamara} style={{
                  flex: 1, padding: "11px 8px", background: "var(--surface2)", border: "1px solid var(--border)",
                  cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 14,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 6, color: "var(--text2)",
                }}>
                  📷 Escanear QR
                </button>
                <button onClick={() => setScanMode("lista")} style={{
                  flex: 1, padding: "11px 8px", background: "var(--surface2)", border: "1px solid var(--border)",
                  cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 14,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 6, color: "var(--text2)",
                }}>
                  ▣ Elegir de lista
                </button>
              </div>
            )}

            {/* Modo cámara */}
            {scanMode === "camara" && (
              <div style={{ marginTop:10, background:"var(--bg)", border:"1px solid var(--border)", padding:12 }}>
                <div style={{ position:"relative" }}>
                  <video ref={videoRef} autoPlay playsInline muted style={{ width:"100%", maxHeight:220, background:"#000", display:"block", borderRadius:2 }} />
                  <canvas ref={canvasRef} style={{ display:"none" }} />
                  {/* Visor de escaneo */}
                  <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", pointerEvents:"none" }}>
                    <div style={{ width:180, height:180, border:"2px solid var(--orange)", borderRadius:4, boxShadow:"0 0 0 4000px rgba(0,0,0,0.3)", position:"relative" }}>
                      {/* Esquinas decorativas */}
                      {[["0","0","0"], ["0","auto","90deg"], ["auto","0","270deg"], ["auto","auto","180deg"]].map(([t,l,rot],i) => (
                        <div key={i} style={{ position:"absolute", top:t, left:l, bottom:t==="auto"?"0":undefined, right:l==="auto"?"0":undefined, width:20, height:20, borderTop:"3px solid var(--orange)", borderLeft:"3px solid var(--orange)", transform:`rotate(${rot})`, borderRadius:2 }} />
                      ))}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign:"center", padding:"8px 0 4px", fontFamily:"'Roboto Mono', monospace", fontSize:11 }}>
                  {scanStatus === "scanning"
                    ? <span style={{ color:"var(--orange)" }}>🔍 Apuntá al QR del equipo...</span>
                    : scanStatus === "found"
                    ? <span style={{ color:"#3A8A3A" }}>✓ QR detectado</span>
                    : <span style={{ color:"var(--text3)" }}>Iniciando cámara...</span>
                  }
                </div>
                <div style={{ display:"flex", gap:8, marginTop:4 }}>
                  <button onClick={() => { detenerCamara(); setScanMode("lista"); }} style={{ flex:1, padding:10, background:"var(--grad-orange-btn)", border:"none", color:"#fff", fontFamily:"'Rajdhani', sans-serif", fontWeight:700, fontSize:13, cursor:"pointer" }}>
                    ▣ Elegir de lista
                  </button>
                  <button onClick={detenerCamara} style={{ padding:"10px 14px", background:"var(--bg)", border:"1px solid var(--border)", color:"var(--text2)", fontFamily:"'Rajdhani', sans-serif", fontWeight:700, fontSize:13, cursor:"pointer" }}>
                    Cancelar
                  </button>
                </div>
                <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:9, color:"var(--text3)", textAlign:"center", marginTop:8 }}>
                  El QR se detecta automáticamente al enfocar · Si no funciona, elegí de lista
                </div>
              </div>
            )}

            {/* Modo lista */}
            {scanMode === "lista" && (
              <div style={{ marginTop: 10, background: "var(--surface2)", border: "1px solid var(--border)" }}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 14 }}>Seleccioná un equipo</span>
                  <button onClick={() => setScanMode(false)} style={{ background: "none", border: "none", color: "var(--text3)", cursor: "pointer", fontSize: 18 }}>✕</button>
                </div>
                {(!equipos || equipos.length === 0) ? (
                  <div style={{ padding: 16, textAlign: "center", fontFamily: "'Roboto Mono', monospace", fontSize: 11, color: "var(--text3)" }}>
                    No hay equipos registrados aún
                  </div>
                ) : equipos.map(eq => (
                  <div key={eq.id} onClick={() => seleccionarEquipo(eq)} style={{
                    padding: "12px 14px", borderBottom: "1px solid var(--bg2)", cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 10, transition: "background 0.15s",
                  }} onMouseOver={e => e.currentTarget.style.background = "var(--orange-tint)"}
                     onMouseOut={e => e.currentTarget.style.background = "transparent"}>
                    <span style={{ fontSize: 20 }}>{{ Planta:"⚙", Transporte:"🚛", Eléctrico:"⚡", Depósito:"📦", Laboratorio:"🔬", Otro:"▣" }[eq.sector] || "▣"}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 15 }}>{eq.nombre}</div>
                      <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)" }}>{eq.id}{eq.codigo ? ` · ${eq.codigo}` : ""}</div>
                    </div>
                    <span style={{ color: "var(--orange)", fontSize: 18 }}>›</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="acciones">
        <button className="btn btn-primary" disabled={!f.titulo.trim()}
          onClick={() => onCreate({ ...f, id: "T-" + String(Math.floor(Math.random() * 900) + 100), status: "Pendiente", fecha_inicio: "", fecha_fin: "", creado_por: currentUser?.nombre || "" })}>
          + Crear tarea
        </button>
        <button className="btn btn-ghost" onClick={onBack}>Cancelar</button>
      </div>
    </div>
  );
}
function GestionTecnicos({ onBack, usuarios, onAdd, onRemove, tareas }) {
  const [nombre, setNombre] = useState("");
  const handleAdd = () => {
    const trimmed = nombre.trim();
    if (!trimmed || usuarios.includes(trimmed)) return;
    onAdd(trimmed);
    setNombre("");
  };
  return (
    <div className="tecnico-mgmt">
      <div className="detail-header">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button className="back-btn" onClick={onBack}>← Volver</button>
          <div>
            <div className="detail-header-id">CONFIGURACIÓN</div>
            <div className="detail-header-title">Técnicos del equipo</div>
          </div>
        </div>
      </div>
      <div style={{ padding: 16 }}>
        {/* Agregar técnico */}
        <div className="section-title">Agregar técnico</div>
        <div className="add-tecnico-form">
          <div className="add-tecnico-row">
            <input
              className="form-input"
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              placeholder="Nombre del técnico..."
              style={{ flex: 1 }}
            />
            <button
              className="btn btn-primary"
              style={{ padding: "10px 18px", fontSize: 14, whiteSpace: "nowrap" }}
              onClick={handleAdd}
              disabled={!nombre.trim() || usuarios.includes(nombre.trim())}
            >
              + Agregar
            </button>
          </div>
          {nombre.trim() && usuarios.includes(nombre.trim()) && (
            <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "#C84B00", marginTop: 6 }}>
              Ya existe un técnico con ese nombre
            </div>
          )}
        </div>
        {/* Lista técnicos */}
        <div className="section-title">{usuarios.length} técnicos activos</div>
        {usuarios.map(u => {
          const tareasActivas = tareas.filter(t => tieneAsignado(t.asignado_a, u) && t.status !== "Realizada").length;
          const tareasTotal = tareas.filter(t => tieneAsignado(t.asignado_a, u)).length;
          return (
            <div key={u} className="tecnico-item">
              <div className="tecnico-item-avatar">{initials(u)}</div>
              <div style={{ flex: 1 }}>
                <div className="tecnico-item-name">{u}</div>
                <div className="tecnico-item-tareas">
                  {tareasActivas > 0
                    ? <span style={{ color: "var(--orange)" }}>{tareasActivas} activa{tareasActivas > 1 ? "s" : ""} · </span>
                    : null}
                  {tareasTotal} tarea{tareasTotal !== 1 ? "s" : ""} total
                </div>
              </div>
              <button
                className="tecnico-delete"
                onClick={() => {
                  if (tareasActivas > 0) return; // no borrar si tiene tareas activas
                  onRemove(u);
                }}
                title={tareasActivas > 0 ? "Tiene tareas activas asignadas" : "Eliminar técnico"}
                style={tareasActivas > 0 ? { opacity: 0.3, cursor: "not-allowed" } : {}}
              >
                ✕
              </button>
            </div>
          );
        })}
        {usuarios.length === 0 && (
          <div className="empty"><div className="empty-icon">👷</div><div className="empty-label">Sin técnicos registrados</div></div>
        )}
        <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)", marginTop: 12, lineHeight: 1.6 }}>
          * No se puede eliminar un técnico con tareas activas asignadas.
        </div>
      </div>
    </div>
  );
}
const NETLIFY_URL = "https://subatir-mantenimiento.netlify.app";

// QR generado localmente sin llamadas externas
function QRCode({ value, size = 120 }) {
  const canvasRef = React.useRef(null);
  useEffect(() => {
    if (!value || !canvasRef.current) return;
    // Generamos QR manualmente con módulos SVG
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size, size);
    // Usamos la URL como seed para generar un patrón QR visual real via img tag con data URL
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => ctx.drawImage(img, 0, 0, size, size);
    img.onerror = () => {
      // Fallback: mostrar texto
      ctx.fillStyle = "#D4621A";
      ctx.font = `${size/10}px monospace`;
      ctx.fillText("QR", size/2 - size/20, size/2);
    };
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(value)}&margin=4`;
  }, [value, size]);

  // SVG QR generado desde texto — patrón fijo visual como placeholder
  const modules = 21;
  const cellSize = size / modules;
  // Patrón de finder corners (esquinas del QR real)
  const finderPattern = (ox, oy) => {
    const cells = [];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const filled = r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        if (filled) cells.push(<rect key={`${ox}-${oy}-${r}-${c}`} x={(ox + c) * cellSize} y={(oy + r) * cellSize} width={cellSize} height={cellSize} fill="#1C2026" />);
      }
    }
    return cells;
  };
  // Hash simple del valor para generar módulos de datos reproducibles
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  const dataModules = [];
  for (let r = 8; r < modules - 8; r++) {
    for (let c = 8; c < modules - 8; c++) {
      const bit = ((hash * (r * 31 + c * 17) + r * c) >> 3) & 1;
      if (bit) dataModules.push(<rect key={`d-${r}-${c}`} x={c * cellSize} y={r * cellSize} width={cellSize} height={cellSize} fill="#1C2026" />);
    }
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ background: "#fff" }}>
      <rect width={size} height={size} fill="white" />
      {finderPattern(0, 0)}
      {finderPattern(modules - 7, 0)}
      {finderPattern(0, modules - 7)}
      {dataModules}
      {/* Timing patterns */}
      {Array.from({length: modules - 16}, (_, i) => i % 2 === 0 ? (
        <rect key={`t1-${i}`} x={(8 + i) * cellSize} y={6 * cellSize} width={cellSize} height={cellSize} fill="#1C2026" />
      ) : null)}
      {Array.from({length: modules - 16}, (_, i) => i % 2 === 0 ? (
        <rect key={`t2-${i}`} x={6 * cellSize} y={(8 + i) * cellSize} width={cellSize} height={cellSize} fill="#1C2026" />
      ) : null)}
    </svg>
  );
}

function HistoriaClinica({ equipo, tareas, onBack, isAdmin, onNuevaTarea }) {
  const tareasEq = tareas.filter(t => t.equipo_id === equipo.id)
    .sort((a, b) => {
      // Realizadas al fondo, luego por fecha descendente
      if (a.status === "Realizada" && b.status !== "Realizada") return 1;
      if (b.status === "Realizada" && a.status !== "Realizada") return -1;
      return (b.fecha_agendado || "").localeCompare(a.fecha_agendado || "");
    });
  const activas   = tareasEq.filter(t => t.status !== "Realizada");
  const realizadas = tareasEq.filter(t => t.status === "Realizada");
  const sectorIcon = { Planta:"⚙", Transporte:"🚛", Eléctrico:"⚡", Depósito:"📦", Laboratorio:"🔬", Otro:"▣" }[equipo.sector] || "▣";

  return (
    <div className="detail-view">
      {/* Header */}
      <div className="detail-header">
        <div style={{ display:"flex", alignItems:"center", gap:10, width:"100%" }}>
          <button className="back-btn" onClick={onBack}>←</button>
          {equipo.foto && (
            <div style={{ width:42, height:42, flexShrink:0, border:"1px solid rgba(255,255,255,0.2)", overflow:"hidden" }}>
              <img src={equipo.foto} alt={equipo.nombre} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
            </div>
          )}
          <div style={{ flex:1, minWidth:0 }}>
            <div className="detail-header-id">{sectorIcon} {equipo.sector}{equipo.codigo ? ` · ${equipo.codigo}` : ""}</div>
            <div className="detail-header-title">{equipo.nombre}</div>
          </div>
        </div>
      </div>

      <div className="detail-body">
        {/* Ficha del equipo */}
        <div className="detail-section">
          <div className="ds-header">Ficha técnica</div>
          <div className="ds-body">
            {[
              ["ID", equipo.id],
              ["Ubicación", equipo.ubicacion || "—"],
              ["Marca", equipo.marca || "—"],
              ["Modelo", equipo.modelo || "—"],
              ["Observaciones", equipo.observaciones || "—"],
            ].map(([l, v]) => (
              <div className="detail-row" key={l}>
                <span className="dr-label">{l}</span>
                <span className="dr-value" style={{ fontFamily: l === "ID" ? "'Roboto Mono', monospace" : "inherit", fontSize: l === "ID" ? 11 : 13, color: l === "ID" ? "var(--orange)" : "var(--text)" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Resumen estadístico */}
        <div className="detail-section">
          <div className="ds-header">Estadísticas</div>
          <div className="ds-body">
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
              {[
                { num: tareasEq.length, label: "Total tareas", color: "var(--text)" },
                { num: activas.length,  label: "Activas",       color: "var(--orange)" },
                { num: realizadas.length, label: "Realizadas",  color: "#3A8A3A" },
              ].map(({ num, label, color }) => (
                <div key={label} style={{ background:"var(--bg)", border:"1px solid var(--border)", padding:"12px 8px", textAlign:"center" }}>
                  <div style={{ fontFamily:"'Rajdhani', sans-serif", fontWeight:800, fontSize:28, color }}>{num}</div>
                  <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:9, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.8 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tareas activas */}
        {activas.length > 0 && (
          <div className="detail-section">
            <div className="ds-header" style={{ color:"var(--orange)" }}>⚠ Tareas activas ({activas.length})</div>
            <div className="ds-body" style={{ padding:0 }}>
              {activas.map(t => (
                <div key={t.id} style={{ padding:"11px 14px", borderBottom:"1px solid var(--bg2)", display:"flex", flexDirection:"column", gap:5 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
                    <div>
                      <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:9, color:"var(--orange)", marginBottom:2 }}>{t.id}</div>
                      <div style={{ fontFamily:"'Rajdhani', sans-serif", fontWeight:700, fontSize:15 }}>{t.titulo}</div>
                    </div>
                    <StatusChip status={t.status} />
                  </div>
                  <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                    <PChip prioridad={t.prioridad} />
                    <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"var(--text3)" }}>
                      📅 {fmtFecha(t.fecha_agendado) || "Sin fecha"}
                    </span>
                    {t.asignado_a && (
                      <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"var(--text2)" }}>
                        👤 {parseTecnicos(t.asignado_a).join(", ")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Historial de realizadas */}
        <div className="detail-section">
          <div className="ds-header" style={{ color:"#3A8A3A" }}>✓ Historial de reparaciones ({realizadas.length})</div>
          <div className="ds-body" style={{ padding:0 }}>
            {realizadas.length === 0 ? (
              <div style={{ padding:"20px 14px", textAlign:"center", fontFamily:"'Roboto Mono', monospace", fontSize:11, color:"var(--text3)" }}>
                Sin reparaciones registradas aún
              </div>
            ) : realizadas.map(t => (
              <div key={t.id} style={{ padding:"11px 14px", borderBottom:"1px solid var(--bg2)", display:"flex", flexDirection:"column", gap:5 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
                  <div>
                    <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:9, color:"var(--text3)", marginBottom:2 }}>{t.id}</div>
                    <div style={{ fontFamily:"'Rajdhani', sans-serif", fontWeight:700, fontSize:15, color:"var(--text)" }}>{t.titulo}</div>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"#3A8A3A" }}>✓ {fmtFecha(t.fecha_fin) || "—"}</div>
                  </div>
                </div>
                <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                  <Chip color={TIPO[t.tipo]?.color || "#888"}>{TIPO[t.tipo]?.icon} {t.tipo}</Chip>
                  {t.asignado_a && (
                    <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"var(--text2)" }}>
                      👤 {parseTecnicos(t.asignado_a).join(", ")}
                    </span>
                  )}
                  {t.creado_por && (
                    <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"var(--text3)" }}>
                      ✎ {t.creado_por}
                    </span>
                  )}
                </div>
                {t.descripcion && (
                  <div style={{ fontSize:12, color:"var(--text3)", fontStyle:"italic", marginTop:2 }}>{t.descripcion}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {tareasEq.length === 0 && (
          <div className="empty">
            <div className="empty-icon">▣</div>
            <div className="empty-label">Sin tareas registradas para este equipo</div>
          </div>
        )}
      </div>

      {/* Acción: nueva tarea para este equipo */}
      <div className="acciones">
        <button className="btn btn-primary" onClick={() => onNuevaTarea(equipo)}>
          + Nueva tarea para este equipo
        </button>
        <button className="btn btn-ghost" onClick={onBack}>← Volver a equipos</button>
      </div>
    </div>
  );
}

function EquiposView({ tareas, equipos, setEquipos, isAdmin, appUrl, onHistoria, onNuevaTarea }) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [deleteId, setDeleteId] = useState(null);
  const [qrEquipo, setQrEquipo] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const videoRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const rafRef = React.useRef(null);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const sectores = ["Planta", "Transporte", "Eléctrico", "Depósito", "Laboratorio", "Otro"];
  const genId = () => Math.random().toString(16).slice(2, 10);

  // Lógica de escaneo QR
  const scanFrame = React.useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== 4) {
      rafRef.current = requestAnimationFrame(scanFrame);
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    if (typeof jsQR !== "undefined") {
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
      if (code) {
        const url = code.data;
        const match = url.match(/[?&]equipo=([^&]+)/);
        const eqId = match ? match[1] : url.trim();
        const eq = equipos?.find(e => e.id === eqId);
        detenerCamara();
        if (eq) {
          onHistoria && onHistoria(eq);
        } else {
          setScanMsg(`QR leído: ${eqId} — equipo no registrado en la app`);
        }
        return;
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [equipos, onHistoria]);

  const iniciarEscaneo = async () => {
    setScanMsg("🔍 Apuntá al QR del equipo...");
    setScanning(true);
    if (typeof jsQR === "undefined") {
      await new Promise((res) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";
        s.onload = res; s.onerror = res;
        document.head.appendChild(s);
      });
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          rafRef.current = requestAnimationFrame(scanFrame);
        };
      }
    } catch(e) {
      setScanMsg("⚠ No se pudo acceder a la cámara");
      setScanning(false);
    }
  };

  const detenerCamara = () => {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setScanning(false);
    setScanMsg("");
  };

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
  }, []);

  useEffect(() => {
    if (scanning && streamRef.current) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(scanFrame);
    }
  }, [scanFrame, scanning]);

  const abrirNuevo = () => {
    setForm({ id: genId(), nombre: "", sector: "Planta", modelo: "", marca: "", ubicacion: "", codigo: "", observaciones: "", foto: "" });
    setModal("nuevo");
  };

  const abrirEditar = (eq) => { setForm({ ...eq, foto: eq.foto || "" }); setModal("editar"); };

  const guardar = () => {
    if (!form.nombre?.trim()) return;
    if (modal === "nuevo") {
      setEquipos(es => [...es, { ...form }]);
    } else {
      setEquipos(es => es.map(e => e.id === form.id ? { ...form } : e));
    }
    setModal(null);
  };

  const eliminar = (id) => { setEquipos(es => es.filter(e => e.id !== id)); setDeleteId(null); setModal(null); };

  const verQR = (eq) => { setQrEquipo(eq); setModal("qr"); };

  const filtrados = equipos.filter(eq =>
    !busqueda || eq.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    eq.sector?.toLowerCase().includes(busqueda.toLowerCase()) ||
    eq.codigo?.toLowerCase().includes(busqueda.toLowerCase()) ||
    eq.id?.toLowerCase().includes(busqueda.toLowerCase())
  );

  const qrUrl = (eq) => `${appUrl || NETLIFY_URL}/?equipo=${eq.id}`;

  return (
    <div className="content">
      {/* Buscador + Botón escanear */}
      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        <div style={{ position:"relative", flex:1 }}>
          <input className="contactos-search" style={{ marginBottom:0, paddingLeft:36 }}
            placeholder="Buscar equipo, sector, código..."
            value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          <span style={{ position:"absolute", left:13, top:"50%", transform:"translateY(-50%)", fontSize:14, color:"var(--text3)" }}>🔍</span>
          {busqueda && <button onClick={() => setBusqueda("")} style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", color:"var(--text3)", cursor:"pointer", fontSize:16 }}>✕</button>}
        </div>
        <button onClick={iniciarEscaneo} style={{
          background:"var(--grad-orange-btn)", border:"none", color:"#fff",
          padding:"0 16px", cursor:"pointer", fontSize:22, display:"flex",
          alignItems:"center", justifyContent:"center", flexShrink:0,
          boxShadow:"var(--shadow-orange)",
        }} title="Escanear QR de equipo">📷</button>
      </div>

      {/* Visor de cámara */}
      {scanning && (
        <div style={{ marginBottom:14, background:"var(--bg)", border:"1px solid var(--border)" }}>
          <div style={{ position:"relative" }}>
            <video ref={videoRef} autoPlay playsInline muted style={{ width:"100%", maxHeight:240, background:"#000", display:"block" }} />
            <canvas ref={canvasRef} style={{ display:"none" }} />
            {/* Marco de escaneo */}
            <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", pointerEvents:"none" }}>
              <div style={{ width:200, height:200, border:"2px solid var(--orange)", borderRadius:4, boxShadow:"0 0 0 4000px rgba(0,0,0,0.35)", position:"relative" }}>
                {[["0","0","0deg"],["0","auto","90deg"],["auto","0","270deg"],["auto","auto","180deg"]].map(([t,l,rot],i) => (
                  <div key={i} style={{ position:"absolute", top:t==="0"?0:undefined, bottom:t==="auto"?0:undefined, left:l==="0"?0:undefined, right:l==="auto"?0:undefined, width:24, height:24, borderTop:"3px solid var(--orange)", borderLeft:"3px solid var(--orange)", transform:`rotate(${rot})` }} />
                ))}
              </div>
            </div>
          </div>
          <div style={{ padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontFamily:"'Roboto Mono',monospace", fontSize:11, color:"var(--orange)" }}>{scanMsg}</span>
            <button onClick={detenerCamara} style={{ background:"none", border:"1px solid var(--border)", color:"var(--text2)", padding:"6px 14px", cursor:"pointer", fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:13 }}>Cancelar</button>
          </div>
        </div>
      )}
      {scanMsg && !scanning && (
        <div style={{ marginBottom:12, padding:"10px 14px", background:"#FFF0EA", border:"1px solid #E86030", fontFamily:"'Roboto Mono',monospace", fontSize:11, color:"#C84B00", display:"flex", justifyContent:"space-between" }}>
          {scanMsg}
          <button onClick={() => setScanMsg("")} style={{ background:"none", border:"none", color:"#C84B00", cursor:"pointer", fontSize:16 }}>✕</button>
        </div>
      )}

      <div className="section-title">{filtrados.length} equipo{filtrados.length !== 1 ? "s" : ""} registrado{filtrados.length !== 1 ? "s" : ""}</div>

      {filtrados.length === 0 && (
        <div className="empty"><div className="empty-icon">▣</div><div className="empty-label">Sin equipos. Tocá + para agregar.</div></div>
      )}

      {filtrados.map(eq => {
        const activas = tareas.filter(t => t.equipo_id === eq.id && t.status !== "Realizada").length;
        const realizadas = tareas.filter(t => t.equipo_id === eq.id && t.status === "Realizada").length;
        return (
          <div key={eq.id} className="equipo-card" style={{ cursor:"pointer", flexWrap:"wrap", gap:10 }} onClick={() => onHistoria && onHistoria(eq)}>
            {/* Ícono sector o foto */}
            <div className="equipo-icon" style={{ fontSize: 22, overflow: "hidden", padding: eq.foto ? 0 : undefined }}>
              {eq.foto
                ? <img src={eq.foto} alt={eq.nombre} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : ({ Planta:"⚙", Transporte:"🚛", Eléctrico:"⚡", Depósito:"📦", Laboratorio:"🔬", Otro:"▣" }[eq.sector] || "▣")
              }
            </div>
            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="equipo-id">{eq.id} {eq.codigo ? `· ${eq.codigo}` : ""}</div>
              <div className="equipo-nombre">{eq.nombre}</div>
              <div className="equipo-sector">{eq.sector}{eq.ubicacion ? ` · ${eq.ubicacion}` : ""}</div>
              {eq.modelo && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{eq.marca ? `${eq.marca} · ` : ""}{eq.modelo}</div>}
              <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                {activas > 0 && <Chip color="var(--orange)">{activas} activa{activas > 1 ? "s" : ""}</Chip>}
                {realizadas > 0 && <Chip color="#3A8A3A">{realizadas} realizada{realizadas > 1 ? "s" : ""}</Chip>}
              </div>
            </div>
            {/* Botones */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <button onClick={(e) => { e.stopPropagation(); verQR(eq); }} style={{
                background: "var(--orange-tint)", border: "1px solid var(--orange-tint2)", color: "var(--orange-dark)",
                padding: "6px 12px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 12,
                display: "flex", alignItems: "center", gap: 5,
              }}>▣ Ver QR</button>
              {isAdmin && <>
                <button onClick={(e) => { e.stopPropagation(); abrirEditar(eq); }} style={{
                  background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text2)",
                  padding: "6px 12px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 12,
                }}>✎ Editar</button>
                <button onClick={(e) => { e.stopPropagation(); setDeleteId(eq.id); setModal("confirmar-delete"); }} style={{
                  background: "none", border: "1px solid rgba(200,75,0,0.3)", color: "#C84B00",
                  padding: "6px 12px", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 12,
                }}>✕</button>
              </>}
            </div>
          </div>
        );
      })}

      {isAdmin && <button className="fab" onClick={abrirNuevo} title="Agregar equipo">+</button>}

      {/* Modal QR */}
      {modal === "qr" && qrEquipo && (
        <div className="contacto-modal-overlay">
          <div className="contacto-modal" style={{ textAlign: "center" }}>
            <div className="contacto-modal-title">QR — {qrEquipo.nombre}</div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <div style={{ background: "#fff", border: "1px solid var(--border)", padding: 10 }}>
                <QRCode value={qrUrl(qrEquipo)} size={180} />
              </div>
            </div>
            <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)", marginBottom: 4 }}>
              {qrEquipo.id}
            </div>
            <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 9, color: "var(--text3)", marginBottom: 14, wordBreak: "break-all" }}>
              {qrUrl(qrEquipo)}
            </div>
            <div style={{ background: "var(--bg)", border: "1px solid var(--border)", padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "var(--text2)", lineHeight: 1.5 }}>
              Escaneá con la cámara del celular para ir directo a la historia clínica de este equipo.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-ghost" style={{ flex: 1, padding: 12 }} onClick={() => setModal(null)}>Cerrar</button>
              <button className="btn btn-primary" style={{ flex: 1, padding: 12 }}
                onClick={() => {
                  const logoB64 = "data:image/jpeg;base64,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";
                  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(qrUrl(qrEquipo))}&margin=6`;
                  const html = `<!DOCTYPE html><html><head><title>QR ${qrEquipo.nombre}</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;background:#f0f0f0;gap:16px}.etiqueta{background:#fff;border:2px solid #1C2026;border-radius:6px;padding:18px 16px;display:flex;flex-direction:column;align-items:center;gap:10px;width:240px;box-shadow:0 2px 8px rgba(0,0,0,0.15)}.top{display:flex;align-items:center;justify-content:space-between;width:100%}.logo-img{height:46px;object-fit:contain}.cod{font-family:monospace;font-size:10px;color:#999}hr{width:100%;border:none;border-top:1px solid #eee}.nombre{font-size:14px;font-weight:700;text-align:center;color:#1C2026;line-height:1.3}.idbadge{font-family:monospace;font-size:10px;color:#D4621A;background:#FDF0E8;padding:3px 10px;border:1px solid #F8DDCC;border-radius:3px}.sector{font-size:10px;color:#888;text-align:center}.hint{font-size:9px;color:#bbb;text-align:center}.btn{padding:10px 28px;background:#D4621A;color:#fff;border:none;border-radius:4px;font-size:14px;font-weight:700;cursor:pointer;margin:4px}.btn-back{background:#444}@media print{body{background:#fff;justify-content:flex-start;padding:16px}.btn{display:none}.etiqueta{box-shadow:none}}</style></head><body><div class="etiqueta"><div class="top"><img src="${logoB64}" class="logo-img" alt="Subatir"/><div class="cod">${qrEquipo.codigo || ""}</div></div><hr/><img src="${qrSrc}" width="180" height="180" style="display:block"/><div class="nombre">${qrEquipo.nombre}</div><div class="idbadge">${qrEquipo.id}</div><div class="sector">${qrEquipo.sector}${qrEquipo.ubicacion ? " · " + qrEquipo.ubicacion : ""}</div><hr/><div class="hint">Escaneá para ver historial y agregar tareas</div></div><div style="display:flex;gap:8px"><button class="btn btn-back" onclick="window.close()">← Volver</button><button class="btn" onclick="window.print()">🖨 Imprimir</button></div></body></html>`;
                  const w = window.open("", "_blank");
                  w.document.write(html);
                  w.document.close();
                }}>🖨 Imprimir etiqueta</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal nuevo/editar */}
      {(modal === "nuevo" || modal === "editar") && (
        <div className="contacto-modal-overlay">
          <div className="contacto-modal">
            <div className="contacto-modal-title">{modal === "nuevo" ? "Nuevo equipo" : "Editar equipo"}</div>
            <div className="form-group">
              <label className="form-label">Nombre *</label>
              <input className="form-input" value={form.nombre || ""} onChange={e => setF("nombre", e.target.value)} placeholder="Ej: Bomba diafragma..." autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Sector</label>
                <select className="form-select" value={form.sector || "Planta"} onChange={e => setF("sector", e.target.value)}>
                  {sectores.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Código interno</label>
                <input className="form-input" value={form.codigo || ""} onChange={e => setF("codigo", e.target.value)} placeholder="EQ-001" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Marca</label>
                <input className="form-input" value={form.marca || ""} onChange={e => setF("marca", e.target.value)} placeholder="Ej: Wilden..." />
              </div>
              <div className="form-group">
                <label className="form-label">Modelo</label>
                <input className="form-input" value={form.modelo || ""} onChange={e => setF("modelo", e.target.value)} placeholder="Serie, modelo..." />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Ubicación en planta</label>
              <input className="form-input" value={form.ubicacion || ""} onChange={e => setF("ubicacion", e.target.value)} placeholder="Ej: Galpón 1 - Sector cloro..." />
            </div>
            <div className="form-group">
              <label className="form-label">Foto del equipo</label>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                {form.foto && (
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    <img src={form.foto} alt="foto" style={{ width: 72, height: 72, objectFit: "cover", border: "1px solid var(--border)" }} />
                    <button onClick={() => setF("foto", "")} style={{ position: "absolute", top: -6, right: -6, background: "#C84B00", border: "none", color: "#fff", width: 18, height: 18, borderRadius: "50%", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
                  </div>
                )}
                <label style={{ flex: 1, background: "var(--bg)", border: "1px dashed var(--border2)", padding: "14px 10px", textAlign: "center", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <span style={{ fontSize: 20 }}>📷</span>
                  <span style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)" }}>{form.foto ? "Cambiar foto" : "Agregar foto"}</span>
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => {
                    const file = e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = ev => setF("foto", ev.target.result);
                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }} />
                </label>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Observaciones</label>
              <textarea className="form-textarea" value={form.observaciones || ""} onChange={e => setF("observaciones", e.target.value)} placeholder="Notas técnicas, frecuencia de mantenimiento..." style={{ minHeight: 70 }} />
            </div>
            <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--text3)", marginBottom: 12 }}>
              ID generado automáticamente: <strong style={{ color: "var(--orange)" }}>{form.id}</strong>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-ghost" style={{ flex: 1, padding: 12 }} onClick={() => setModal(null)}>Cancelar</button>
              {modal === "editar" && (
                <button className="btn" style={{ padding: "12px 14px", background: "#C84B00", color: "#fff" }}
                  onClick={() => { setModal(null); setDeleteId(form.id); setTimeout(() => setModal("confirmar-delete"), 50); }}>✕</button>
              )}
              <button className="btn btn-primary" style={{ flex: 1, padding: 12 }} onClick={guardar} disabled={!form.nombre?.trim()}>
                {modal === "nuevo" ? "+ Agregar" : "✓ Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmar eliminar */}
      {modal === "confirmar-delete" && (
        <div className="contacto-modal-overlay">
          <div className="contacto-modal">
            <div className="contacto-modal-title">¿Eliminar equipo?</div>
            <div style={{ color: "var(--text2)", fontSize: 14, marginBottom: 18, lineHeight: 1.5 }}>
              Esto elimina el equipo de la lista. Las tareas asociadas mantienen su referencia.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button className="btn btn-ghost" style={{ padding: 12 }} onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn" style={{ padding: 12, background: "#C84B00", color: "#fff" }} onClick={() => eliminar(deleteId)}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function HistorialView({ tareas }) {
  const hoy = new Date();
  const [mes, setMes] = useState(hoy.getMonth());
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [filtroTecnico, setFiltroTecnico] = useState("Todos");

  const realizadas = tareas.filter(t => {
    if (t.status !== "Realizada") return false;
    const fecha = t.fecha_fin || t.fecha_agendado || "";
    const m = String(fecha).match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return false;
    return parseInt(m[2]) - 1 === mes && parseInt(m[1]) === anio;
  });

  const tecnicos = [...new Set(tareas.filter(t => t.asignado_a).map(t => t.asignado_a))];
  const filtradas = filtroTecnico === "Todos" ? realizadas : realizadas.filter(t => tieneAsignado(t.asignado_a, filtroTecnico));

  const irMesAnterior = () => {
    if (mes === 0) { setMes(11); setAnio(a => a - 1); }
    else setMes(m => m - 1);
  };
  const irMesSiguiente = () => {
    const ahora = new Date();
    if (anio === ahora.getFullYear() && mes === ahora.getMonth()) return;
    if (mes === 11) { setMes(0); setAnio(a => a + 1); }
    else setMes(m => m + 1);
  };
  const esMesActual = anio === hoy.getFullYear() && mes === hoy.getMonth();

  return (
    <div className="content">
      {/* Selector de mes */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--surface2)", border: "1px solid var(--border)", padding: "12px 16px", marginBottom: 14, boxShadow: "var(--shadow-sm)" }}>
        <button onClick={irMesAnterior} style={{ background: "none", border: "1px solid var(--border)", color: "var(--text2)", width: 34, height: 34, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 20, color: "var(--text)" }}>{MESES[mes]}</div>
          <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 11, color: "var(--text3)" }}>{anio}</div>
        </div>
        <button onClick={irMesSiguiente} style={{ background: "none", border: "1px solid var(--border)", color: esMesActual ? "var(--border)" : "var(--text2)", width: 34, height: 34, cursor: esMesActual ? "default" : "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", opacity: esMesActual ? 0.3 : 1 }}>›</button>
      </div>

      {/* Filtro por técnico */}
      <div className="filtros" style={{ marginBottom: 14 }}>
        {["Todos", ...USUARIOS_INIT].map(u => (
          <button key={u} className={`filtro-btn${filtroTecnico === u ? " active" : ""}`} onClick={() => setFiltroTecnico(u)}>{u}</button>
        ))}
      </div>

      {/* Tareas del mes — sin mostrar el total */}
      {filtradas.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">✓</div>
          <div className="empty-label">Sin tareas completadas en {MESES[mes].toLowerCase()}</div>
        </div>
      ) : (
        filtradas.map(t => (
          <div key={t.id} className="hist-card" style={{ borderLeftColor: "#4AA44A" }}>
            <div className="hist-header">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 10, color: "var(--orange)", marginBottom: 3 }}>
                  {t.id}{t.equipo_id ? ` · ${t.equipo_id}` : ""}
                </div>
                <div className="hist-titulo">{t.titulo}</div>
              </div>
              <div className="hist-fecha" style={{ flexShrink: 0, textAlign: "right" }}>
                <div style={{ fontSize: 10, color: "var(--text3)" }}>Completado</div>
                <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 12, color: "var(--text)", fontWeight: 500 }}>{fmtFecha(t.fecha_fin) || "—"}</div>
              </div>
            </div>
            <div className="hist-meta">
              <PChip prioridad={t.prioridad} />
              <Chip color={TIPO[t.tipo]?.color || "#888"}>{TIPO[t.tipo]?.icon} {t.tipo}</Chip>
              {t.asignado_a && (
                <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text2)", display: "flex", alignItems: "center", gap: 5 }}>
                  {parseTecnicos(t.asignado_a).map(tec => (
                    <span key={tec} className="avatar-sm" style={{ width: 20, height: 20, fontSize: 9 }}>{initials(tec)}</span>
                  ))}
                  <span>{parseTecnicos(t.asignado_a).join(", ")}</span>
                </span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
const CONTACTOS_INIT = [
  { id: "1", nombre: "Soporte Tecnico", empresa: "Macrosoft", telefono: "23030574", whatsapp: "", rubro: "Informatica", color: "#1A5FA8", nota: "Dirección: Quiebrayugos 4589, 11400 Montevideo. Horario: L a V 09 a 18 hs" },
  { id: "2", nombre: "Patricio Rodriguez", empresa: "Ensacom", telefono: "097136278", whatsapp: "097136278", rubro: "Informatica", color: "#1A5FA8", nota: "Servicio mensual de camaras e internet" },
];
const RUBROS = ["Todos", "Proveedor", "Servicio", "Informatica", "Emergencia", "Interno", "Otro"];
const RUBRO_COLORS = { Proveedor: "#D4621A", Servicio: "#1A5FA8", Informatica: "#0A7ACC", Emergencia: "#C84B00", Interno: "#2A7A2A", Otro: "#7A3AA8" };
const AVATAR_COLORS = ["#D4621A","#1A5FA8","#7A3AA8","#2A7A2A","#B07A00","#C84B00","#4A7AAA","#8A3DA8"];
function ContactosView({ isAdmin, contactosInit, onUpdateContactos }) {
  const [contactos, setContactosLocal] = useState(contactosInit?.length > 0 ? contactosInit : CONTACTOS_INIT);
  const setContactos = (fn) => {
    const next = typeof fn === "function" ? fn(contactos) : fn;
    setContactosLocal(next);
    onUpdateContactos && onUpdateContactos(next);
  };
  // Sincronizar si llegan datos nuevos de Sheets
  useEffect(() => {
    if (contactosInit?.length > 0) setContactosLocal(contactosInit);
  }, [contactosInit?.length]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroRubro, setFiltroRubro] = useState("Todos");
  const [modal, setModal] = useState(null); // null | { modo: "nuevo"|"editar", contacto }
  const [form, setForm] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const abrirNuevo = () => {
    setForm({ nombre: "", empresa: "", telefono: "", whatsapp: "", rubro: "Proveedor", nota: "", color: AVATAR_COLORS[contactos.length % AVATAR_COLORS.length] });
    setModal("nuevo");
  };
  const abrirEditar = (c) => { setForm({ ...c }); setModal("editar"); };
  const guardar = () => {
    if (!form.nombre.trim()) return;
    if (modal === "nuevo") {
      setContactos(cs => [...cs, { ...form, id: "C" + Date.now() }]);
    } else {
      setContactos(cs => cs.map(c => c.id === form.id ? { ...form } : c));
    }
    setModal(null);
  };
  const eliminar = (id) => { setContactos(cs => cs.filter(c => c.id !== id)); setConfirmDelete(null); };
  const filtrados = contactos.filter(c => {
    const matchBusq = !busqueda || c.nombre.toLowerCase().includes(busqueda.toLowerCase()) || c.empresa.toLowerCase().includes(busqueda.toLowerCase()) || c.rubro.toLowerCase().includes(busqueda.toLowerCase());
    const matchRubro = filtroRubro === "Todos" || c.rubro === filtroRubro;
    return matchBusq && matchRubro;
  });
  return (
    <div className="content">
      {/* Búsqueda */}
      <input className="contactos-search" placeholder="🔍  Buscar contacto, empresa, rubro..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
      {/* Filtros rubro */}
      <div className="rubro-filtros">
        {RUBROS.map(r => (
          <button key={r} className={`filtro-btn${filtroRubro === r ? " active" : ""}`} onClick={() => setFiltroRubro(r)}>{r}</button>
        ))}
      </div>
      <div className="section-title">{filtrados.length} contacto{filtrados.length !== 1 ? "s" : ""}</div>
      {filtrados.length === 0 && (
        <div className="empty"><div className="empty-icon">📋</div><div className="empty-label">Sin contactos en este filtro</div></div>
      )}
      {filtrados.map(c => (
        <div key={c.id} className="contacto-card">
          {/* Avatar */}
          <div className="contacto-avatar" style={{ background: c.color || "#D4621A" }}>
            {initials(c.nombre)}
          </div>
          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="contacto-nombre">{c.nombre}</div>
            {c.empresa && <div className="contacto-empresa">{c.empresa}</div>}
            {c.telefono && <div className="contacto-tel">📞 {c.telefono}</div>}
            {c.nota && <div className="contacto-nota">"{c.nota}"</div>}
            <span className="contacto-rubro" style={{ background: (RUBRO_COLORS[c.rubro] || "#999") + "18", color: RUBRO_COLORS[c.rubro] || "#999", border: `1px solid ${(RUBRO_COLORS[c.rubro] || "#999")}40` }}>
              {c.rubro}
            </span>
          </div>
          {/* Acciones */}
          <div className="contacto-acciones">
            {/* Siempre mostrar llamar — usa telefono o whatsapp como fallback */}
          {(c.telefono || c.whatsapp) && (
            <a href={`tel:${(c.telefono || c.whatsapp).replace(/\D/g,"")}`} className="contacto-btn llamar">
              📞 Llamar
            </a>
          )}
          {c.whatsapp && (
            <a href={`https://wa.me/598${c.whatsapp.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" className="contacto-btn wsp">
              💬 WhatsApp
            </a>
          )}
            {isAdmin && (
              <button className="contacto-btn editar" onClick={() => abrirEditar(c)}>✎ Editar</button>
            )}
          </div>
        </div>
      ))}
      {/* FAB agregar — solo admin */}
      {isAdmin && (
        <button className="fab" onClick={abrirNuevo} title="Agregar contacto">+</button>
      )}
      {/* Modal nuevo/editar */}
      {modal && (
        <div className="contacto-modal-overlay">
          <div className="contacto-modal">
            <div className="contacto-modal-title">
              {modal === "nuevo" ? "Nuevo contacto" : "Editar contacto"}
            </div>
            <div className="form-group">
              <label className="form-label">Nombre *</label>
              <input className="form-input" value={form.nombre || ""} onChange={e => setF("nombre", e.target.value)} placeholder="Nombre o razón social..." />
            </div>
            <div className="form-group">
              <label className="form-label">Empresa</label>
              <input className="form-input" value={form.empresa || ""} onChange={e => setF("empresa", e.target.value)} placeholder="Empresa..." />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Teléfono</label>
                <input className="form-input" value={form.telefono || ""} onChange={e => setF("telefono", e.target.value)} placeholder="099 123 456" type="tel" />
              </div>
              <div className="form-group">
                <label className="form-label">WhatsApp</label>
                <input className="form-input" value={form.whatsapp || ""} onChange={e => setF("whatsapp", e.target.value)} placeholder="598991234567" type="tel" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Rubro</label>
              <select className="form-select" value={form.rubro || "Proveedor"} onChange={e => setF("rubro", e.target.value)}>
                {RUBROS.filter(r => r !== "Todos").map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Color avatar</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {AVATAR_COLORS.map(col => (
                  <div key={col} onClick={() => setF("color", col)} style={{
                    width: 30, height: 30, borderRadius: "50%", background: col, cursor: "pointer",
                    border: form.color === col ? "3px solid var(--text)" : "3px solid transparent",
                    transition: "border 0.15s"
                  }} />
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Nota</label>
              <input className="form-input" value={form.nota || ""} onChange={e => setF("nota", e.target.value)} placeholder="Especialidad, horario, referencia..." />
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button className="btn btn-ghost" style={{ flex: 1, padding: 12 }} onClick={() => setModal(null)}>Cancelar</button>
              {modal === "editar" && (
                <button className="btn btn-danger" style={{ padding: "12px 16px" }} onClick={() => { setModal(null); setConfirmDelete(form.id); }}>✕</button>
              )}
              <button className="btn btn-primary" style={{ flex: 1, padding: 12 }} onClick={guardar} disabled={!form.nombre?.trim()}>
                {modal === "nuevo" ? "+ Agregar" : "✓ Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirm eliminar */}
      {confirmDelete && (
        <div className="contacto-modal-overlay">
          <div className="contacto-modal">
            <div className="contacto-modal-title">¿Eliminar contacto?</div>
            <div style={{ color: "var(--text2)", fontSize: 14, marginBottom: 18, lineHeight: 1.5 }}>
              Esta acción no se puede deshacer.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button className="btn btn-ghost" style={{ padding: 12 }} onClick={() => setConfirmDelete(null)}>Cancelar</button>
              <button className="btn btn-danger" style={{ padding: 12, background: "var(--red)", color: "#fff" }} onClick={() => eliminar(confirmDelete)}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function LoginScreen({ onLogin }) {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const handleLogin = () => {
    if (!usuario || !password) { setError("Completá usuario y contraseña"); return; }
    setLoading(true);
    setTimeout(() => {
      const user = USERS_DB.find(u => u.usuario === usuario.toLowerCase().trim() && u.password === password);
      if (user) {
        setError("");
        onLogin(user);
      } else {
        setError("Usuario o contraseña incorrectos");
        setLoading(false);
      }
    }, 600);
  };
  return (
    <div className="login-screen">
      <div className="login-logo-wrap">
        <img src="data:image/jpeg;base64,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" alt="Subatir" style={{width:"56px",height:"56px",objectFit:"contain"}} />
      </div>
      <div className="login-title">SUBATIR</div>
      <div className="login-sub">Sistema de Mantenimiento</div>
      <div className="login-box">
        <div className="login-field">
          <label className="login-label">Usuario</label>
          <input
            className="login-input"
            value={usuario}
            onChange={e => setUsuario(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="tu usuario..."
            autoCapitalize="none"
            autoCorrect="off"
          />
        </div>
        <div className="login-field">
          <label className="login-label">Contraseña</label>
          <input
            className="login-input"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="••••••••"
          />
        </div>
        <button className="login-btn" onClick={handleLogin} disabled={loading}>
          {loading ? "Verificando..." : "INGRESAR →"}
        </button>
        {error && <div className="login-error">⚠ {error}</div>}
      </div>
      <div className="login-version">v1.0 · Subatir S.A.</div>
    </div>
  );
}
function NovedadesPanel({ novedades, onCerrar, onVerTarea, onLimpiar }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:400, display:"flex", alignItems:"flex-start", justifyContent:"center", paddingTop:60 }}
      onClick={onCerrar}>
      <div style={{ background:"var(--surface2)", border:"1px solid var(--border)", borderTop:"3px solid var(--orange)", width:"100%", maxWidth:480, maxHeight:"80vh", overflowY:"auto", boxShadow:"0 8px 32px rgba(0,0,0,0.25)" }}
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 18px", borderBottom:"1px solid var(--border)" }}>
          <div style={{ fontFamily:"'Rajdhani', sans-serif", fontWeight:800, fontSize:20 }}>🔔 Novedades</div>
          <div style={{ display:"flex", gap:8 }}>
            {novedades.length > 0 && (
              <button onClick={onLimpiar} style={{ background:"none", border:"1px solid var(--border)", color:"var(--text3)", padding:"4px 10px", cursor:"pointer", fontFamily:"'Rajdhani', sans-serif", fontWeight:600, fontSize:11 }}>
                Limpiar todo
              </button>
            )}
            <button onClick={onCerrar} style={{ background:"none", border:"none", fontSize:20, color:"var(--text3)", cursor:"pointer", padding:"0 4px" }}>✕</button>
          </div>
        </div>

        {novedades.length === 0 ? (
          <div style={{ padding:40, textAlign:"center" }}>
            <div style={{ fontSize:32, opacity:0.2, marginBottom:10 }}>🔔</div>
            <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:11, color:"var(--text3)" }}>Sin novedades por ahora</div>
          </div>
        ) : novedades.map((n, i) => {
          const t = n.tarea;
          const hace = (() => {
            const diff = Math.floor((new Date() - new Date(n.fechaHora)) / 60000);
            if (diff < 1) return "ahora mismo";
            if (diff < 60) return `hace ${diff} min`;
            const h = Math.floor(diff / 60);
            if (h < 24) return `hace ${h}h`;
            return `hace ${Math.floor(h/24)}d`;
          })();
          return (
            <div key={t.id + i} onClick={() => onVerTarea(t)}
              style={{ padding:"14px 18px", borderBottom:"1px solid var(--bg2)", cursor:"pointer", transition:"background 0.15s", display:"flex", gap:12, alignItems:"flex-start" }}
              onMouseOver={e => e.currentTarget.style.background = "var(--bg)"}
              onMouseOut={e => e.currentTarget.style.background = "transparent"}>
              {/* Ícono */}
              <div style={{ width:38, height:38, background:"#EEF7EE", border:"1px solid #4AA44A", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>✓</div>
              {/* Info */}
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8, marginBottom:4 }}>
                  <div style={{ fontFamily:"'Rajdhani', sans-serif", fontWeight:700, fontSize:15, color:"var(--text)", lineHeight:1.3 }}>{t.titulo}</div>
                  <div style={{ fontFamily:"'Roboto Mono', monospace", fontSize:9, color:"var(--text3)", flexShrink:0, marginTop:2 }}>{hace}</div>
                </div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
                  <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"#3A8A3A" }}>✓ Realizada</span>
                  {t.asignado_a && (
                    <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"var(--text2)" }}>
                      👤 {parseTecnicos(t.asignado_a).join(", ")}
                    </span>
                  )}
                  {t.equipo_id && (
                    <span style={{ fontFamily:"'Roboto Mono', monospace", fontSize:10, color:"var(--orange)" }}>▣ {t.equipo_id}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null); // { usuario, nombre, rol, tecnico }
  const [tab, setTab] = useState("tareas");
  const [tareas, setTareas] = useState(TAREAS_INIT);
  const [usuarios, setUsuarios] = useState(USUARIOS_INIT);
  const [selected, setSelected] = useState(null);
  const [nueva, setNueva] = useState(false);
  const [gestionTecnicos, setGestionTecnicos] = useState(false);
  const [toast, setToast] = useState(null);
  const [logoUrl, setLogoUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [contactos, setContactos] = useState([]);
  const [equipos, setEquipos] = useState(EQUIPOS);
  const [historiaEquipo, setHistoriaEquipo] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [novedades, setNovedades] = useState([]); // { tarea, fechaVisto: null }
  const [verNovedades, setVerNovedades] = useState(false);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const isAdmin = currentUser?.rol === "admin";

  // Cargar datos desde Sheets con feedback claro
  const cargarDatos = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setSyncStatus("syncing");
    try {
      const all = await api.get("getAll");
      if (all) {
        if (all.tareas?.length > 0) setTareas(all.tareas);
        if (all.usuarios?.length > 0) setUsuarios(all.usuarios);
        if (all.contactos?.length > 0) setContactos(all.contactos);
        if (all.equipos?.length > 0) setEquipos(all.equipos);
        if (all.config?.logoUrl) setLogoUrl(all.config.logoUrl);
        setLastSync(new Date());
        setSyncStatus("ok");
        setTimeout(() => setSyncStatus(null), 2500);
      } else {
        setSyncStatus("offline");
        if (!silent) showToast("⚠ Sin conexión a Sheets — mostrando datos locales");
        setTimeout(() => setSyncStatus(null), 4000);
      }
    } catch(e) {
      setSyncStatus("error");
      if (!silent) showToast("⚠ Error de conexión");
      setTimeout(() => setSyncStatus(null), 4000);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    cargarDatos();
  };

  // Auto-sync cada 5 min
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(() => cargarDatos(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [currentUser, cargarDatos]);
  const tareasVisibles = isAdmin
    ? tareas
    : tareas.filter(t => tieneAsignado(t.asignado_a, currentUser?.tecnico));
  const syncTarea = useCallback((tarea) => {
    setSyncStatus("syncing");
    api.post({ action: "updateTarea", tarea })
      .then(res => {
        if (res !== null) {
          setSyncStatus("ok");
          setTimeout(() => setSyncStatus(null), 2000);
        } else {
          setSyncStatus("offline");
          showToast("⚠ Cambio guardado localmente — sin conexión a Sheets");
          setTimeout(() => setSyncStatus(null), 4000);
        }
      })
      .catch(() => {
        setSyncStatus("error");
        showToast("⚠ No se pudo guardar en Sheets");
        setTimeout(() => setSyncStatus(null), 3000);
      });
  }, []);

  const syncEquipo = useCallback((equipo, accion = "save") => {
    const body = accion === "delete"
      ? { action: "deleteEquipo", id: equipo.id }
      : { action: "saveEquipo", equipo };
    api.post(body).catch(() => {});
  }, []);
  const handleUpdate = (updated) => {
    setTareas(ts => {
      const prev = ts.find(t => t.id === updated.id);
      // Si pasó a Realizada y antes no lo era → novedad para admin
      if (updated.status === "Realizada" && prev?.status !== "Realizada") {
        setNovedades(ns => {
          const yaExiste = ns.find(n => n.tarea.id === updated.id);
          if (yaExiste) return ns;
          return [{ tarea: updated, fechaHora: new Date().toISOString() }, ...ns];
        });
      }
      return ts.map(t => t.id === updated.id ? updated : t);
    });
    setSelected(updated);
    syncTarea(updated);
  };
  const handleDelete = (id) => {
    setTareas(ts => ts.filter(t => t.id !== id));
    setSelected(null);
    api.post({ action: "deleteTarea", id }).catch(() => {});
  };
  const handleCreate = (t) => {
    setTareas(ts => [t, ...ts]);
    setNueva(false);
    setTab("tareas");
    showToast("✓ Tarea creada");
    setSyncStatus("syncing");
    api.post({ action: "createTarea", tarea: t })
      .then(() => { setSyncStatus("ok"); setTimeout(() => setSyncStatus(null), 2000); })
      .catch(() => { setSyncStatus("error"); showToast("⚠ No se pudo guardar en Sheets"); setTimeout(() => setSyncStatus(null), 3000); });
  };
  const handleAddTecnico = (nombre) => { setUsuarios(us => [...us, nombre]); showToast(`✓ Técnico "${nombre}" agregado`); };
  const handleRemoveTecnico = (nombre) => { setUsuarios(us => us.filter(u => u !== nombre)); showToast(`Técnico "${nombre}" eliminado`); };
  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setLogoUrl(ev.target.result);
      // Guardar en config
      api.post({ action: "setConfig", clave: "logoUrl", valor: ev.target.result }).catch(() => {});
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };
  // Contactos
  const handleAddContacto = async (c) => {
    setContactos(cs => [...cs, c]);
    await api.post({ action: "addContacto", contacto: c });
  };
  const handleUpdateContacto = async (c) => {
    setContactos(cs => cs.map(x => x.id === c.id ? c : x));
    await api.post({ action: "updateContacto", contacto: c });
  };
  const handleDeleteContacto = async (id) => {
    setContactos(cs => cs.filter(c => c.id !== id));
    await api.post({ action: "deleteContacto", id });
  };
  // Refresh manual
  const handleRefresh = () => {
    showToast("⟳ Actualizando...");
    cargarDatos(true).then(() => showToast("✓ Datos actualizados"));
  };
  const urgentes = tareasVisibles.filter(t => t.prioridad === "ALTA" && t.status !== "Realizada").length;
  const SyncBadge = () => {
    if (!syncStatus) return null;
    const cfg = {
      syncing: { bg: "#F0F4FF", color: "#1A5FA8", border: "#2878D4", text: "⟳ Sincronizando con Sheets..." },
      ok:      { bg: "#EEF7EE", color: "#2A7A2A", border: "#4AA44A", text: "✓ Guardado en Sheets" },
      error:   { bg: "#FFF0EA", color: "#C84B00", border: "#E86030", text: "⚠ Error al guardar" },
      offline: { bg: "#FFF8E0", color: "#856000", border: "#C8A000", text: "📶 Sin conexión — guardado local" },
    }[syncStatus];
    if (!cfg) return null;
    return (
      <div style={{
        position: "fixed", bottom: 76, left: "50%", transform: "translateX(-50%)",
        background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
        padding: "7px 16px", fontFamily: "'Roboto Mono', monospace", fontSize: 11,
        zIndex: 500, whiteSpace: "nowrap", boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
      }}>
        {cfg.text}
      </div>
    );
  };
  const Header = () => (
    <div className="header">
      <div className="header-top">
        <div className="header-brand">
          {isAdmin && <><input type="file" accept="image/*" style={{ display: "none" }} onChange={handleLogoChange} id="logo-input" />
          <label htmlFor="logo-input" className="logo-upload-wrap" title="Clic para cambiar el logo">
            {logoUrl ? <img src={logoUrl} alt="Logo" className="logo-img" /> : <img src="data:image/jpeg;base64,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" alt="Subatir" className="logo-img" style={{background:"#fff",padding:"3px"}} />}
            <div className="logo-overlay"><span className="logo-overlay-icon">✎</span></div>
          </label></>}
          {!isAdmin && (logoUrl ? <img src={logoUrl} alt="Logo" className="logo-img" /> : <img src="data:image/jpeg;base64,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" alt="Subatir" className="logo-img" style={{background:"#fff",padding:"3px"}} />)}
          <div>
            <div className="header-name">Mantenimiento</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={handleRefresh} style={{
            background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)",
            color: "rgba(255,255,255,0.75)", padding: "6px 10px", cursor: "pointer",
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 12,
          }} title={lastSync ? `Última sync: ${lastSync.toLocaleTimeString().slice(0,5)}` : "Actualizar"}>⟳</button>
          {isAdmin && (
            <button onClick={() => setGestionTecnicos(true)} style={{
              background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)",
              color: "rgba(255,255,255,0.75)", padding: "6px 11px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 12,
              display: "flex", alignItems: "center", gap: 5,
            }}>👷 {usuarios.length}</button>
          )}
          {/* Campana de novedades — solo admin */}
          {isAdmin && (
            <button onClick={() => setVerNovedades(true)} style={{
              position: "relative", background: novedades.length > 0 ? "rgba(212,98,26,0.3)" : "rgba(255,255,255,0.07)",
              border: novedades.length > 0 ? "1px solid rgba(212,98,26,0.6)" : "1px solid rgba(255,255,255,0.14)",
              color: "#fff", padding: "6px 11px", cursor: "pointer", fontSize: 15,
              display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
            }}>
              🔔
              {novedades.length > 0 && (
                <span style={{
                  position: "absolute", top: -5, right: -5,
                  background: "var(--orange)", color: "#fff", borderRadius: "50%",
                  width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "'Roboto Mono', monospace", fontSize: 10, fontWeight: 700,
                  border: "2px solid var(--header-bg)",
                }}>{novedades.length > 9 ? "9+" : novedades.length}</span>
              )}
            </button>
          )}
          {/* Usuario actual + logout */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
            <div className="header-user" style={{ cursor: "pointer" }} onClick={() => { setCurrentUser(null); setTareas(TAREAS_INIT); }}>
              <div className="user-avatar">{initials(currentUser?.nombre || "?")}</div>
              <span className="user-name">{currentUser?.nombre?.split(" ")[0]}</span>
            </div>
            <span className={`rol-badge ${isAdmin ? "rol-admin" : "rol-tecnico"}`}>
              {isAdmin ? "ADMIN" : "TÉCNICO"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
  const Nav = () => (
    <div className="nav">
      {[
        { key: "tareas",    icon: "⚙", label: "Tareas",    badge: urgentes },
        { key: "equipos",   icon: "▣", label: "Equipos" },
        { key: "historial", icon: "≡", label: "Historial" },
        { key: "contactos", icon: "☎", label: "Contactos" },
      ].map(({ key, icon, label, badge }) => (
        <button key={key} className={`nav-btn${tab === key ? " active" : ""}`} onClick={() => setTab(key)}>
          <span className="nav-icon">{icon}</span>
          <span>{label}</span>
          {badge > 0 && <span className="badge">{badge}</span>}
        </button>
      ))}
    </div>
  );
  if (!currentUser) return (
    <><style>{css}</style><LoginScreen onLogin={handleLogin} /></>
  );
  if (loading) return (
    <>
      <style>{css}</style>
      <div className="app" style={{ alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div style={{ textAlign: "center", padding: 40 }}>
          <div style={{ fontSize: 36, marginBottom: 16, display: "inline-block", animation: "spin 1.5s linear infinite" }}>⚙</div>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 6 }}>
            Bienvenido, {currentUser.nombre.split(" ")[0]}
          </div>
          <div style={{ fontFamily: "'Roboto Mono', monospace", fontSize: 11, color: "var(--text3)" }}>
            Cargando tareas desde Google Sheets...
          </div>
        </div>
        <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
      </div>
    </>
  );
  if (gestionTecnicos && isAdmin) return (
    <><style>{css}</style>
    <div className="app">
      <GestionTecnicos onBack={() => setGestionTecnicos(false)} usuarios={usuarios} onAdd={handleAddTecnico} onRemove={handleRemoveTecnico} tareas={tareas} />
      {toast && <div className="toast">{toast}</div>}
    </div></>
  );
  if (selected) return (
    <><style>{css}</style>
    <div className="app">
      <TareaDetail tarea={selected} onBack={() => setSelected(null)} onUpdate={handleUpdate} onDelete={handleDelete} showToast={showToast} usuarios={usuarios} currentUser={currentUser} />
      <SyncBadge />
      {toast && <div className="toast">{toast}</div>}
    </div></>
  );
  if (nueva && isAdmin) return (
    <><style>{css}</style>
    <div className="app">
      <NuevaTarea onBack={() => setNueva(false)} onCreate={handleCreate} usuarios={usuarios} currentUser={currentUser} equipos={equipos}
        equipoPrefill={typeof nueva === "object" ? nueva : null} />
      <SyncBadge />
    </div></>
  );
  return (
    <><style>{css}</style>
    <div className="app">
      <Header />
      <Nav />
      {tab === "tareas"    && <TareasView tareas={tareasVisibles} onSelect={setSelected} onNueva={() => setNueva(true)} usuarios={usuarios} />}
      {tab === "equipos" && !historiaEquipo && <EquiposView tareas={tareasVisibles} equipos={equipos} setEquipos={(fn) => {
          const prev = equipos;
          const next = typeof fn === "function" ? fn(prev) : fn;
          setEquipos(next);
          // Detectar qué cambió y sincronizar
          const added   = next.filter(e => !prev.find(p => p.id === e.id));
          const removed = prev.filter(e => !next.find(n => n.id === e.id));
          const updated = next.filter(e => {
            const p = prev.find(p => p.id === e.id);
            return p && JSON.stringify(p) !== JSON.stringify(e);
          });
          [...added, ...updated].forEach(e => syncEquipo(e, "save"));
          removed.forEach(e => syncEquipo(e, "delete"));
        }} isAdmin={isAdmin} appUrl={NETLIFY_URL}
        onHistoria={eq => setHistoriaEquipo(eq)}
        onNuevaTarea={eq => { setHistoriaEquipo(null); setNueva(true); }} />}
      {tab === "equipos" && historiaEquipo && (
        <HistoriaClinica
          equipo={historiaEquipo}
          tareas={tareas}
          isAdmin={isAdmin}
          onBack={() => setHistoriaEquipo(null)}
          onNuevaTarea={(eq) => {
            setHistoriaEquipo(null);
            setNueva({ equipoId: eq.id, equipoNombre: eq.nombre });
          }}
        />
      )}
      {tab === "historial" && <HistorialView tareas={tareasVisibles} />}
      {tab === "contactos" && <ContactosView isAdmin={isAdmin} contactosInit={contactos} onUpdateContactos={setContactos} />}
      <SyncBadge />
      {toast && <div className="toast">{toast}</div>}
      {verNovedades && isAdmin && (
        <NovedadesPanel
          novedades={novedades}
          onCerrar={() => setVerNovedades(false)}
          onVerTarea={(t) => { setVerNovedades(false); setSelected(t); setTab("tareas"); }}
          onLimpiar={() => { setNovedades([]); setVerNovedades(false); }}
        />
      )}
    </div></>
  );
}
