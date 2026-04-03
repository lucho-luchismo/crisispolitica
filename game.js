const STORAGE_KEY = "crisis-politica-save-v1";

const defaultState = {
  player: null,
  currentEventId: "intro",
  day: 1,
  chapter: "Prólogo",
  stats: {
    dollar: 55,
    inflation: 62,
    salary: 45,
    unemployment: 38,
    street: 44,
    governability: 48,
    popularOrg: 28,
    popularSupport: 46,
  },
  hidden: {
    hunger: 25,
    reserves: 50,
    cabinet: 55,
    judiciary: 40,
    security: 42,
    business: 48,
    governors: 45,
    union: 50,
    media: 45,
    narcotics: 18,
    repression: 10,
    risk: 15,
  },
  log: [],
};

let events = null;
let state = structuredClone(defaultState);

const els = {
  stats: document.getElementById("stats"),
  sceneTitle: document.getElementById("sceneTitle"),
  sceneSpeaker: document.getElementById("sceneSpeaker"),
  sceneBody: document.getElementById("sceneBody"),
  choices: document.getElementById("choices"),
  chapterBadge: document.getElementById("chapterBadge"),
  dayBadge: document.getElementById("dayBadge"),
  playerSummary: document.getElementById("playerSummary"),
  factionSummary: document.getElementById("factionSummary"),
  phenomenaSummary: document.getElementById("phenomenaSummary"),
  log: document.getElementById("log"),
  sceneBackground: document.getElementById("sceneBackground"),
  speakerPortrait: document.getElementById("speakerPortrait"),
  modal: document.getElementById("characterModal"),
  startBtn: document.getElementById("startBtn"),
  playerName: document.getElementById("playerName"),
  playerGender: document.getElementById("playerGender"),
  playerOrigin: document.getElementById("playerOrigin"),
  saveBtn: document.getElementById("saveBtn"),
  resetBtn: document.getElementById("resetBtn"),
};

const statLabels = {
  dollar: "Dólar",
  inflation: "Inflación",
  salary: "Salario real",
  unemployment: "Desempleo",
  street: "Calle",
  governability: "Gobernabilidad",
  popularOrg: "Organización popular",
  popularSupport: "Apoyo popular",
};

function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

function applyOrigin(origin) {
  const effects = {
    sindical: { salary: 4, popularOrg: 6, union: 8, business: -5 },
    academica: { popularSupport: 3, governability: -2, judiciary: 3, media: 2 },
    politica: { governability: 6, governors: 7, cabinet: 5, popularOrg: -2 },
    outsider: { popularSupport: 6, governability: -5, business: -2, media: 4 },
  }[origin];

  Object.entries(effects).forEach(([key, value]) => {
    if (state.stats[key] !== undefined) state.stats[key] = clamp(state.stats[key] + value);
    if (state.hidden[key] !== undefined) state.hidden[key] = clamp(state.hidden[key] + value);
  });
}

function saveGame() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  addLog("Sistema", "Partida guardada en el navegador.");
  render();
}

function loadGame() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    state = parsed;
    return true;
  } catch {
    return false;
  }
}

function resetGame() {
  localStorage.removeItem(STORAGE_KEY);
  state = structuredClone(defaultState);
  els.modal.classList.add("open");
  render();
}

function addLog(title, text) {
  state.log.unshift({ title, text });
  state.log = state.log.slice(0, 12);
}

function getPhenomena() {
  const items = [];
  if (state.stats.street >= 60) items.push("La conflictividad callejera está alta y tiende a volverse más política.");
  else if (state.stats.street >= 40) items.push("Hay conflictividad social sostenida, todavía parcialmente contenible.");
  else items.push("La calle sigue activa, pero sin desbordes generales por ahora.");

  if (state.stats.popularOrg >= 60) items.push("Crece la organización popular: coordinadoras, cuerpos de delegados y articulación territorial.");
  else if (state.stats.popularOrg >= 35) items.push("La organización popular gana densidad desigual, con focos obreros y territoriales.");
  else items.push("La organización desde abajo sigue fragmentada.");

  if (state.hidden.repression >= 50) items.push("La represión ya es un hecho visible del régimen y reorganiza apoyos y odios.");
  if (state.hidden.narcotics >= 30) items.push("El narcotráfico empieza a intervenir en conflictos territoriales y crisis provinciales.");
  if (state.hidden.hunger >= 45) items.push("La emergencia alimentaria se vuelve tema nacional.");
  return items;
}

function getFactions() {
  const describe = (v) => v >= 60 ? "favorable" : v >= 40 ? "inestable" : "hostil";
  return [
    `Gobernadores: ${describe(state.hidden.governors)}.`,
    `Empresariado: ${describe(state.hidden.business)}.`,
    `Sindicalismo: ${describe(state.hidden.union)}.`,
    `Poder judicial: ${describe(100 - state.hidden.judiciary)} hacia tus reformas; tensión ${state.hidden.judiciary}/100.`,
    `Fuerzas de seguridad: ${describe(state.hidden.security)} respecto del mando político.`
  ];
}

function renderStats() {
  els.stats.innerHTML = "";
  Object.entries(statLabels).forEach(([key, label]) => {
    const value = state.stats[key];
    const row = document.createElement("div");
    row.className = "stat-row";
    row.innerHTML = `
      <div class="stat-top"><span>${label}</span><span class="stat-value">${value}</span></div>
      <div class="stat-bar"><div class="stat-fill" style="width:${value}%"></div></div>
    `;
    els.stats.appendChild(row);
  });
}

function renderPlayer() {
  if (!state.player) {
    els.playerSummary.innerHTML = `<p>Sin iniciar partida.</p>`;
    return;
  }

  els.playerSummary.innerHTML = `
    <p><strong>${state.player.name}</strong></p>
    <p>${state.player.genderLabel}</p>
    <p>Trayectoria: ${state.player.originLabel}</p>
    <p>Día actual: ${state.day}</p>
  `;
}

function renderLog() {
  els.log.innerHTML = state.log.length
    ? state.log.map(entry => `<div class="log-entry"><strong>${entry.title}</strong><div>${entry.text}</div></div>`).join("")
    : `<p>Sin decisiones registradas todavía.</p>`;
}

function renderSidebars() {
  els.phenomenaSummary.innerHTML = `<ul class="small-list">${getPhenomena().map(i => `<li>${i}</li>`).join("")}</ul>`;
  els.factionSummary.innerHTML = `<ul class="small-list">${getFactions().map(i => `<li>${i}</li>`).join("")}</ul>`;
}

function getEnding() {
  const s = state.stats;
  const h = state.hidden;

  if (h.risk >= 65 || (s.governability <= 20 && h.judiciary >= 60 && h.governors <= 30)) {
    return {
      title: "Desplazamiento institucional",
      speaker: "Sistema",
      portrait: "assets/portraits/sistema.svg",
      background: "assets/backgrounds/congreso.svg",
      body: [
        "La combinación de crisis política, cerco judicial y fractura territorial desemboca en una salida institucional forzada. No hubo tanques en la calle, pero tampoco mando real desde la presidencia.",
        "Gobernadores, bloques parlamentarios, medios y operadores del poder resolvieron que tu ciclo terminó antes de consolidarse. La formalidad constitucional sobrevive; tu gobierno, no."
      ]
    };
  }

  if (h.repression >= 55 && s.popularSupport <= 35 && h.business >= 55) {
    return {
      title: "Orden conservador",
      speaker: "Sistema",
      portrait: "assets/portraits/sistema.svg",
      background: "assets/backgrounds/operativo.svg",
      body: [
        "Conseguiste estabilizar parcialmente la situación a fuerza de represión, disciplina social y señales sólidas al capital concentrado.",
        "El país queda ordenado desde arriba, pero atravesado por muertos, miedo y un resentimiento social que no desaparece: sólo cambia de forma."
      ]
    };
  }

  if (s.popularOrg >= 65 && s.street >= 60 && h.business <= 35) {
    return {
      title: "Ascenso obrero y poder en disputa",
      speaker: "Sistema",
      portrait: "assets/portraits/sistema.svg",
      background: "assets/backgrounds/movilizacion.svg",
      body: [
        "La organización popular desbordó el formato de protesta y empezó a funcionar como poder real: coordinadoras, fábricas tomadas, territorialidad y solidaridad obrera-estudiantil.",
        "Todavía no hay resolución definitiva. Hay una crisis abierta de mando. Tu presidencia puede conducir parte del proceso o ser superada por él."
      ]
    };
  }

  if (s.governability >= 60 && s.popularSupport >= 55 && h.governors >= 55 && h.union >= 55) {
    return {
      title: "Construcción nacional-popular",
      speaker: "Sistema",
      portrait: "assets/portraits/sistema.svg",
      background: "assets/backgrounds/plaza.svg",
      body: [
        "Lograste articular una salida nacional-popular: sindicatos integrados, gobernadores alineados, sectores empresarios contenidos y conflicto social moderado sin desaparición completa.",
        "No resolviste todas las contradicciones del país, pero construiste una hegemonía efectiva y una vía autónoma de conducción política."
      ]
    };
  }

  return {
    title: "Gobierno en tensión permanente",
    speaker: "Sistema",
    portrait: "assets/portraits/sistema.svg",
    background: "assets/backgrounds/casa-rosada.svg",
    body: [
      "Terminaste este primer tramo de gobierno sin derrumbe ni hegemonía. Nada quedó cerrado. La economía sigue condicionando, la calle no se va y los actores de poder continúan midiéndote.",
      "Es una administración pragmática de la crisis: sobrevivís, pero todavía no imponés una salida histórica definida."
    ]
  };
}

function renderEvent() {
  if (!state.player) {
    els.sceneTitle.textContent = "Crear personaje";
    els.sceneSpeaker.textContent = "Sistema";
    els.sceneBody.innerHTML = `<p>Definí tu perfil inicial para empezar la partida.</p>`;
    els.choices.innerHTML = "";
    return;
  }

  const event = state.currentEventId === "ending_check" ? getEnding() : events[state.currentEventId];

  els.chapterBadge.textContent = event.chapter || "Balance";
  els.dayBadge.textContent = `Día ${state.day}`;
  els.sceneTitle.textContent = event.title;
  els.sceneSpeaker.textContent = event.speaker;
  els.sceneBody.innerHTML = event.body.map(p => `<p>${p}</p>`).join("");
  els.sceneBackground.src = event.background;
  els.speakerPortrait.src = event.portrait;

  if (state.currentEventId === "ending_check") {
    els.choices.innerHTML = `<button class="choice-btn" id="restartInline"><span class="choice-title">Volver a empezar</span><span class="choice-desc">Reiniciar esta versión del prototipo.</span></button>`;
    document.getElementById("restartInline").addEventListener("click", resetGame);
    return;
  }

  els.choices.innerHTML = "";
  event.choices.forEach(choice => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-desc">${choice.description}</span>`;
    btn.addEventListener("click", () => applyChoice(choice, event));
    els.choices.appendChild(btn);
  });
}

function applyChoice(choice, event) {
  Object.entries(choice.effects || {}).forEach(([key, delta]) => {
    if (state.stats[key] !== undefined) state.stats[key] = clamp(state.stats[key] + delta);
    if (state.hidden[key] !== undefined) state.hidden[key] = clamp(state.hidden[key] + delta);
  });

  state.currentEventId = choice.next;
  if (events[choice.next]) {
    state.day = events[choice.next].day;
    state.chapter = events[choice.next].chapter;
  }

  addLog(event.title, choice.log);
  autoAdjustments();
  render();
}

function autoAdjustments() {
  if (state.stats.inflation >= 70) {
    state.stats.salary = clamp(state.stats.salary - 4);
    state.hidden.hunger = clamp(state.hidden.hunger + 5);
  }
  if (state.stats.unemployment >= 50) {
    state.stats.street = clamp(state.stats.street + 3);
    state.hidden.hunger = clamp(state.hidden.hunger + 4);
  }
  if (state.hidden.repression >= 35) {
    state.stats.popularOrg = clamp(state.stats.popularOrg + 2);
  }
  if (state.stats.dollar >= 70) {
    state.stats.inflation = clamp(state.stats.inflation + 3);
  }
}

function render() {
  renderStats();
  renderPlayer();
  renderSidebars();
  renderLog();
  renderEvent();
}

async function init() {
  events = await fetch("data/events.json").then(r => r.json());
  const loaded = loadGame();
  if (loaded && state.player) {
    els.modal.classList.remove("open");
  }
  render();
}

els.startBtn.addEventListener("click", () => {
  const name = els.playerName.value.trim() || "Alex Valle";
  const gender = els.playerGender.value;
  const origin = els.playerOrigin.value;
  const originLabel = els.playerOrigin.options[els.playerOrigin.selectedIndex].text;

  state = structuredClone(defaultState);
  state.player = {
    name,
    gender,
    genderLabel: gender === "presidente" ? "Presidente" : gender === "presidenta" ? "Presidenta" : "Figura presidencial",
    origin,
    originLabel,
  };
  applyOrigin(origin);
  addLog("Asunción", `${state.player.name} inició su mandato con trayectoria ${originLabel.toLowerCase()}.`);
  els.modal.classList.remove("open");
  render();
});

els.saveBtn.addEventListener("click", saveGame);
els.resetBtn.addEventListener("click", resetGame);

init();
