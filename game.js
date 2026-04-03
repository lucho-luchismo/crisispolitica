const SAVE_KEY = 'crisis-politica-v02-save';

const state = {
  day: 0,
  player: null,
  stats: {
    dolar: 48,
    inflacion: 52,
    salario: 46,
    desempleo: 33,
    calle: 40,
    gobernabilidad: 50,
    organizacion: 28,
    apoyo: 50
  },
  hidden: {
    hambre: 12,
    reservas: 40,
    cohesionGabinete: 55,
    tensionJudicial: 25,
    lealtadSeguridad: 48,
    coordinacionEmpresaria: 40,
    riesgoDesplazamiento: 16
  },
  currentIndex: 0,
  events: []
};

const el = {
  statsPanel: document.getElementById('statsPanel'),
  introCard: document.getElementById('introCard'),
  sceneCard: document.getElementById('sceneCard'),
  endingCard: document.getElementById('endingCard'),
  dayValue: document.getElementById('dayValue'),
  chapterText: document.getElementById('chapterText'),
  speakerText: document.getElementById('speakerText'),
  leadText: document.getElementById('leadText'),
  dialogueText: document.getElementById('dialogueText'),
  optionsContainer: document.getElementById('optionsContainer'),
  endingTitle: document.getElementById('endingTitle'),
  endingBody: document.getElementById('endingBody'),
  playerName: document.getElementById('playerName'),
  playerGender: document.getElementById('playerGender'),
  playerBackground: document.getElementById('playerBackground'),
  playerStyle: document.getElementById('playerStyle'),
  startButton: document.getElementById('startButton'),
  loadButton: document.getElementById('loadButton'),
  saveButton: document.getElementById('saveButton'),
  restartButton: document.getElementById('restartButton'),
  endingRestartButton: document.getElementById('endingRestartButton')
};

function clamp(n) {
  return Math.max(0, Math.min(100, n));
}

function renderStats() {
  const labels = {
    dolar: 'Dólar',
    inflacion: 'Inflación',
    salario: 'Salario real',
    desempleo: 'Desempleo',
    calle: 'Calle',
    gobernabilidad: 'Gobernabilidad',
    organizacion: 'Organización',
    apoyo: 'Apoyo popular'
  };

  el.statsPanel.innerHTML = Object.entries(state.stats).map(([key, value]) => `
    <div class="stat">
      <div class="stat-header">
        <span>${labels[key]}</span>
        <span class="stat-value">${value}</span>
      </div>
      <div class="bar"><span style="width:${value}%"></span></div>
    </div>
  `).join('');
  el.dayValue.textContent = state.day;
}

function applyBackgroundModifiers() {
  const bg = state.player.background;
  const style = state.player.style;

  if (bg === 'sindical') {
    state.stats.organizacion += 8;
    state.stats.apoyo += 4;
    state.hidden.coordinacionEmpresaria += 3;
  } else if (bg === 'academica') {
    state.stats.gobernabilidad += 2;
    state.hidden.tensionJudicial += 2;
    state.stats.organizacion += 4;
  } else if (bg === 'politica') {
    state.stats.gobernabilidad += 8;
    state.hidden.cohesionGabinete += 6;
  } else if (bg === 'outsider') {
    state.stats.apoyo += 10;
    state.stats.gobernabilidad -= 6;
    state.hidden.cohesionGabinete -= 5;
  }

  if (style === 'moderado') {
    state.stats.gobernabilidad += 4;
    state.stats.apoyo -= 2;
  } else if (style === 'confrontativo') {
    state.stats.apoyo += 4;
    state.hidden.tensionJudicial += 4;
    state.hidden.coordinacionEmpresaria += 4;
  } else if (style === 'tecnico') {
    state.stats.dolar -= 4;
    state.stats.inflacion -= 3;
    state.stats.apoyo -= 4;
  } else if (style === 'militante') {
    state.stats.organizacion += 6;
    state.stats.apoyo += 2;
    state.hidden.coordinacionEmpresaria += 5;
  }

  Object.keys(state.stats).forEach(k => state.stats[k] = clamp(state.stats[k]));
  Object.keys(state.hidden).forEach(k => state.hidden[k] = clamp(state.hidden[k]));
}

async function loadEvents() {
  const res = await fetch('data/events.json');
  state.events = await res.json();
}

function startGame() {
  const name = el.playerName.value.trim() || 'Presidencia';
  state.player = {
    name,
    gender: el.playerGender.value,
    background: el.playerBackground.value,
    style: el.playerStyle.value
  };

  applyBackgroundModifiers();
  state.day = 3;
  state.currentIndex = 0;

  el.introCard.classList.add('hidden');
  el.endingCard.classList.add('hidden');
  el.sceneCard.classList.remove('hidden');

  renderStats();
  renderScene();
}

function renderScene() {
  const event = state.events[state.currentIndex];
  if (!event) {
    return renderEnding();
  }

  el.chapterText.textContent = event.chapter;
  el.speakerText.textContent = event.speaker;
  el.leadText.textContent = event.lead;
  el.dialogueText.textContent = event.dialogue;
  el.optionsContainer.innerHTML = '';

  event.options.forEach((option) => {
    const button = document.createElement('button');
    button.innerHTML = `<strong>${option.label}</strong><br><span>${option.text}</span>`;
    button.addEventListener('click', () => chooseOption(option));
    el.optionsContainer.appendChild(button);
  });

  renderStats();
}

function chooseOption(option) {
  applyEffects(option.effects || {});
  state.day += option.dayAdvance || 9;
  state.currentIndex += 1;

  if (checkImmediateEnding()) return;
  if (state.currentIndex >= state.events.length) {
    renderEnding();
  } else {
    renderScene();
  }
}

function applyEffects(effects) {
  for (const [group, values] of Object.entries(effects)) {
    if (!state[group]) continue;
    for (const [key, amount] of Object.entries(values)) {
      if (key in state[group]) {
        state[group][key] = clamp(state[group][key] + amount);
      }
    }
  }

  // Relaciones sistémicas básicas
  if (state.stats.dolar > 70) state.stats.inflacion = clamp(state.stats.inflacion + 4);
  if (state.stats.inflacion > 70) {
    state.stats.salario = clamp(state.stats.salario - 5);
    state.hidden.hambre = clamp(state.hidden.hambre + 5);
  }
  if (state.stats.desempleo > 65) {
    state.stats.calle = clamp(state.stats.calle + 4);
    state.stats.organizacion = clamp(state.stats.organizacion + 3);
  }
  if (state.stats.salario < 35) state.stats.calle = clamp(state.stats.calle + 4);
  if (state.stats.calle > 70 && state.stats.organizacion > 55) {
    state.hidden.riesgoDesplazamiento = clamp(state.hidden.riesgoDesplazamiento + 6);
  }
  if (state.hidden.tensionJudicial > 70 && state.stats.gobernabilidad < 35) {
    state.hidden.riesgoDesplazamiento = clamp(state.hidden.riesgoDesplazamiento + 8);
  }
  if (state.hidden.coordinacionEmpresaria > 70) {
    state.stats.dolar = clamp(state.stats.dolar + 4);
    state.stats.gobernabilidad = clamp(state.stats.gobernabilidad - 3);
  }
  if (state.hidden.hambre > 60) state.stats.apoyo = clamp(state.stats.apoyo - 6);

  renderStats();
}

function checkImmediateEnding() {
  if (state.hidden.riesgoDesplazamiento >= 90 || state.stats.gobernabilidad <= 8) {
    renderEnding('Desplazamiento', 'El cerco se cerró antes de que pudieras ordenar la escena. Gobernadores, juzgados y operadores encontraron la forma de adelantar el final.');
    return true;
  }
  if (state.stats.organizacion >= 82 && state.stats.calle >= 82 && state.stats.gobernabilidad <= 28) {
    renderEnding('La situación abierta', 'La autoridad formal siguió existiendo, pero dejó de ordenar el país. Comités, asambleas y coordinaciones empezaron a decidir por su cuenta.');
    return true;
  }
  if (state.stats.apoyo <= 10 && state.hidden.hambre >= 70) {
    renderEnding('Desfondamiento', 'La caída social volvió irreconocible cualquier relato oficial. El gobierno siguió unos días más, pero ya no conducía nada.');
    return true;
  }
  return false;
}

function renderEnding(forcedTitle, forcedBody) {
  el.sceneCard.classList.add('hidden');
  el.endingCard.classList.remove('hidden');

  let title = forcedTitle;
  let body = forcedBody;

  if (!title) {
    if (state.stats.gobernabilidad >= 58 && state.stats.apoyo >= 50 && state.stats.organizacion < 55) {
      title = 'Equilibrio nacional-popular';
      body = 'Conseguiste reunir sectores incompatibles durante más tiempo del que parecía posible. La tensión siguió ahí, contenida apenas por acuerdos sucesivos y una administración cuidadosa del conflicto.';
    } else if (state.stats.organizacion >= 60 && state.stats.apoyo >= 45) {
      title = 'Ascenso desde abajo';
      body = 'Los conflictos dejaron de pedir permiso. Fábricas, universidades y barrios comenzaron a enlazarse entre sí, y el gobierno quedó obligado a decidir si acompañaba, contenía o simplemente corría detrás.';
    } else if (state.hidden.lealtadSeguridad >= 60 && state.stats.calle < 45) {
      title = 'Orden restaurado';
      body = 'La paz llegó con un costo visible. El orden volvió a las tapas, aunque debajo de la superficie siguió creciendo algo más áspero.';
    } else {
      title = 'Mandato en suspenso';
      body = 'No hubo resolución clara. La administración siguió en pie, aunque cada actor importante empezó a mirar más allá de vos.';
    }
  }

  el.endingTitle.textContent = title;
  el.endingBody.textContent = body;
}

function saveGame() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  alert('Partida guardada en este navegador.');
}

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) {
    alert('No hay una partida guardada.');
    return;
  }

  const saved = JSON.parse(raw);
  Object.assign(state, saved);

  el.introCard.classList.add('hidden');
  el.endingCard.classList.add('hidden');

  if (state.currentIndex >= state.events.length) {
    renderEnding();
  } else {
    el.sceneCard.classList.remove('hidden');
    renderScene();
  }
}

function restartGame() {
  localStorage.removeItem(SAVE_KEY);
  window.location.reload();
}

el.startButton.addEventListener('click', startGame);
el.loadButton.addEventListener('click', loadGame);
el.saveButton.addEventListener('click', saveGame);
el.restartButton.addEventListener('click', restartGame);
el.endingRestartButton.addEventListener('click', restartGame);

loadEvents().then(renderStats);
