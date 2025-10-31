const DOM = {
  breedSearch: document.getElementById("breedSearch"),
  breedSuggestions: document.getElementById("breedSuggestions"),
  subBreedSelect: document.getElementById("subBreedSelect"),
  imageCount: document.getElementById("imageCount"),
  gallery: document.getElementById("gallery"),
  loader: document.getElementById("loader"),
  statusMessage: document.getElementById("statusMessage"),
  modal: document.getElementById("modal"),
  modalImg: document.getElementById("modalImg"),
  modalText: document.getElementById("modalText"),
  closeModal: document.getElementById("closeModal"),
  historyModal: document.getElementById("historyModal"),
  showHistoryBtn: document.getElementById("showHistory"),
  closeHistoryModal: document.getElementById("closeHistoryModal"),
  searchHistory: document.getElementById("searchHistory"),
  themeButtons: document.querySelectorAll('.theme-btn')
};

let allBreeds = [], breedsData = {}, expandedBreeds = [], filteredBreeds = [];
let currentSelectedBreed = "", highlightedIndex = -1;
let searchTimeout;



async function fetchBreeds() {
  const res = await fetch("https://dog.ceo/api/breeds/list/all");
  const data = await res.json();
  allBreeds = Object.keys(data.message);
  breedsData = data.message;
  
  // Crear lista expandida que incluye razas principales y subrazas
  expandedBreeds = [];
  
  for (const breed of allBreeds) {
    // Agregar la raza principal
    expandedBreeds.push({
      displayName: breed,
      breed: breed,
      subBreed: "",
      type: "main", // Identificar como raza principal
      hasSubBreeds: breedsData[breed] && breedsData[breed].length > 0
    });
    
    // Agregar las subrazas si existen
    const subBreeds = breedsData[breed];
    if (subBreeds && subBreeds.length > 0) {
      for (const subBreed of subBreeds) {
        expandedBreeds.push({
          displayName: `${breed} ${subBreed}`,
          breed: breed,
          subBreed: subBreed,
          type: "sub", // Identificar como subraza
          parentBreed: breed
        });
      }
    }
  }
}

async function showSuggestions(searchText) {
  if (!searchText.trim()) {
    hideSuggestions();
    return;
  }

  const searchLower = searchText.toLowerCase();
  filteredBreeds = expandedBreeds.filter(breedObj => 
    breedObj.displayName.toLowerCase().includes(searchLower)
  );

  const mainBreeds = filteredBreeds.filter(b => b.type === 'main');
  const subBreeds = filteredBreeds.filter(b => b.type === 'sub');
  filteredBreeds = [...mainBreeds, ...subBreeds];

  if (filteredBreeds.length === 0) {
    hideSuggestions();
    return;
  }

  DOM.breedSuggestions.innerHTML = '';
  const limitedBreeds = filteredBreeds.slice(0, 8);

  for (const breedObj of limitedBreeds) {
    const suggestionItem = document.createElement('div');
    suggestionItem.className = `suggestion-item ${breedObj.type === 'main' ? 'main-breed' : 'sub-breed'}`;

    const textSpan = document.createElement('span');
    textSpan.textContent = breedObj.displayName;
    textSpan.className = 'suggestion-text';

    if (breedObj.type === 'main' && breedObj.hasSubBreeds) {
      const indicator = document.createElement('span');
      indicator.className = 'has-subbreeds-indicator';
      indicator.textContent = ' ▼';
      indicator.title = 'Esta raza tiene subrazas';
      textSpan.appendChild(indicator);
    }

    if (breedObj.type === 'sub') {
      const indicator = document.createElement('span');
      indicator.className = 'sub-breed-indicator';
      indicator.textContent = '  ↳ ';
      textSpan.insertBefore(indicator, textSpan.firstChild);
    }

    suggestionItem.appendChild(textSpan);
    suggestionItem.addEventListener('click', () => selectBreedFromSuggestion(breedObj));
    DOM.breedSuggestions.appendChild(suggestionItem);
  }

  DOM.breedSuggestions.classList.remove('hidden');
  highlightedIndex = -1;
  if (limitedBreeds.length > 0) {
    loadPreviewImages(limitedBreeds[0].breed, limitedBreeds[0].subBreed);
  }
}

const buildImageCard = (img) => {
  const card = document.createElement('div');
  card.className = 'card';
  const imgEl = document.createElement('img');
  imgEl.src = img;
  const breedName = extractBreedName(img);
  const label = document.createElement('p');
  label.textContent = breedName;
  card.appendChild(imgEl);
  card.appendChild(label);
  card.addEventListener('click', () => {
    DOM.modalImg.src = img;
    DOM.modalText.textContent = `Raza: ${breedName}`;
    DOM.modal.classList.remove('hidden');
  });
  return card;
};

async function loadPreviewImages(breed, subBreed = "") {
  if (!breed) return;
  const count = Math.min(6, parseInt(DOM.imageCount.value) || 6);
  const url = `https://dog.ceo/api/breed/${breed}${subBreed ? '/' + subBreed : ''}/images/random/${count}`;
  
  try {
    DOM.loader.classList.remove('hidden');
    DOM.statusMessage.classList.add('hidden');
    const data = await fetch(url).then(r => r.json());
    
    if (data.status === 'success' && data.message?.length > 0) {
      DOM.gallery.innerHTML = '';
      const displayName = subBreed ? `${breed} ${subBreed}` : breed;
      const preview = document.createElement('div');
      preview.className = 'preview-indicator';
      preview.innerHTML = `<p>Vista previa de: <strong>${displayName}</strong></p>`;
      DOM.gallery.appendChild(preview);
      data.message.forEach(img => DOM.gallery.appendChild(buildImageCard(img)));
    }
  } catch (error) {
    console.error('Error loading preview images:', error);
  } finally {
    DOM.loader.classList.add('hidden');
  }
}

function hideSuggestions() {
  DOM.breedSuggestions.classList.add('hidden');
  highlightedIndex = -1;
}

// Función para seleccionar una raza desde las sugerencias
async function selectBreedFromSuggestion(breedObj) {
  await selectBreed(breedObj.breed, breedObj.subBreed);
  hideSuggestions();
}

function navigateSuggestions(direction) {
  const suggestions = DOM.breedSuggestions.querySelectorAll('.suggestion-item');
  if (suggestions.length === 0) return;
  
  if (highlightedIndex >= 0) {
    suggestions[highlightedIndex].classList.remove('highlighted');
  }
  
  if (direction === 'down') {
    highlightedIndex = (highlightedIndex + 1) % suggestions.length;
  } else if (direction === 'up') {
    highlightedIndex = highlightedIndex <= 0 ? suggestions.length - 1 : highlightedIndex - 1;
  }
  
  suggestions[highlightedIndex].classList.add('highlighted');
  DOM.breedSearch.value = filteredBreeds[highlightedIndex].displayName;
}





async function selectBreed(breed, subBreed = "") {
  currentSelectedBreed = breed;
    const displayName = subBreed ? `${breed} ${subBreed}` : breed;
  DOM.breedSearch.value = displayName;
  await loadSubBreeds(breed);
  if (subBreed) DOM.subBreedSelect.value = subBreed;
  await loadImages();
}

async function loadSubBreeds(breed) {
  DOM.subBreedSelect.innerHTML = '<option value="">Subraza (si aplica)</option>';
  DOM.subBreedSelect.disabled = true;
  if (breed) {
    const data = await fetch(`https://dog.ceo/api/breed/${breed}/list`).then(r => r.json());
    if (data.message.length > 0) {
      DOM.subBreedSelect.disabled = false;
      data.message.forEach(sub => {
        const option = document.createElement("option");
        option.value = sub;
        option.textContent = sub;
        DOM.subBreedSelect.appendChild(option);
      });
    }
  }
}

DOM.breedSearch.addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => showSuggestions(e.target.value.trim()), 300);
});

DOM.breedSearch.addEventListener('keydown', async (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    navigateSuggestions('down');
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    navigateSuggestions('up');
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (highlightedIndex >= 0 && filteredBreeds[highlightedIndex]) {
      await selectBreedFromSuggestion(filteredBreeds[highlightedIndex]);
    } else {
      const searchText = e.target.value.trim().toLowerCase();
      if (!searchText) {
        currentSelectedBreed = "";
        currentSelectedSubBreed = "";
        DOM.gallery.innerHTML = "";
        hideSuggestions();
        return;
      }
      const matchedBreed = expandedBreeds.find(b => b.displayName.toLowerCase() === searchText);
      if (matchedBreed) {
        await selectBreed(matchedBreed.breed, matchedBreed.subBreed);
        hideSuggestions();
      } else {
        DOM.gallery.innerHTML = "<p>Raza no encontrada. Intenta con el nombre exacto.</p>";
        currentSelectedBreed = "";
        currentSelectedSubBreed = "";
        hideSuggestions();
      }
    }
  } else if (e.key === 'Escape') {
    hideSuggestions();
  }
});

document.addEventListener('click', (e) => {
  if (!DOM.breedSearch.contains(e.target) && !DOM.breedSuggestions.contains(e.target)) {
    hideSuggestions();
  }
});

DOM.subBreedSelect.addEventListener("change", async () => {
  if (currentSelectedBreed) await loadImages();
});

DOM.imageCount.addEventListener("change", async () => {
  if (currentSelectedBreed) await loadImages();
});



async function loadImages() {
  const breed = currentSelectedBreed;
  const subBreed = DOM.subBreedSelect.value;
  const count = DOM.imageCount.value;
  
  if (!breed) {
    DOM.gallery.innerHTML = "";
    showStatusMessage("Por favor, selecciona una raza de perro.");
    return;
  }
  
  const url = `https://dog.ceo/api/breed/${breed}${subBreed ? '/' + subBreed : ''}/images/random/${count}`;
  DOM.loader.classList.remove("hidden");
  DOM.statusMessage.classList.add("hidden");

  try {
    const data = await fetch(url).then(r => r.json());
    DOM.gallery.innerHTML = "";
    if (data.message?.length > 0) {
      data.message.forEach(img => DOM.gallery.appendChild(buildImageCard(img)));
    }
  } catch (error) {
    console.error('Error loading images:', error);
    showStatusMessage("Error al cargar las imágenes. Por favor, intenta de nuevo.", true);
  } finally {
    DOM.loader.classList.add("hidden");
  }
}

const showStatusMessage = (msg, isErr = false) => {
  DOM.statusMessage.textContent = msg;
  DOM.statusMessage.classList.toggle('error', isErr);
  DOM.statusMessage.classList.remove('hidden');
};

const extractBreedName = url => {
  const idx = url.split("/").indexOf("breeds");
  return idx !== -1 && url.split("/").length > idx + 1 ? url.split("/")[idx + 1].replace("-", " ") : "Desconocido";
};

DOM.closeModal.addEventListener("click", () => DOM.modal.classList.add("hidden"));

const applyTheme = theme => {
  document.body.removeAttribute('data-theme');
  if (theme !== 'light') document.body.setAttribute('data-theme', theme);
  DOM.themeButtons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-theme') === theme));
};


const setTheme = theme => {
  applyTheme(theme);
  localStorage.setItem('selectedTheme', theme);
};

// Nota: la carga de tema se realiza con applyTheme(savedTheme) más abajo; no se necesita una función wrapper adicional.

DOM.themeButtons.forEach(btn => btn.addEventListener('click', () => setTheme(btn.getAttribute('data-theme'))));

// Funciones de localStorage (historial)
function getHistory() {
  return JSON.parse(localStorage.getItem('dogSearchHistory') || '[]');
}

function saveToHistory(breed, subBreed = '') {
  let history = getHistory();
  history.unshift({ breed, subBreed, timestamp: new Date().toISOString(), id: Date.now() });
  localStorage.setItem('dogSearchHistory', JSON.stringify(history.slice(0, 50)));
}

function deleteFromHistory(id) {
  let history = getHistory();
  localStorage.setItem('dogSearchHistory', JSON.stringify(history.filter(item => item.id !== id)));
  renderHistory();
}

// Renderizado del historial
function renderHistory() {
  const history = getHistory();
  DOM.searchHistory.innerHTML = history.length
    ? history.map(item => `
    <div class="history-item">
      <div class="history-info">
        <span class="history-breed">${item.subBreed ? `${item.breed} ${item.subBreed}` : item.breed}</span>
        <span class="history-date">${formatDate(item.timestamp)}</span>
      </div>
      <div class="history-actions">
        <button class="history-button" onclick="searchFromHistory('${item.breed}', '${item.subBreed}')">🔍 Buscar</button>
        <button class="history-button" onclick="deleteFromHistory(${item.id})">🗑️ Eliminar</button>
      </div>
    </div>
  `).join('') : '<p>No hay búsquedas guardadas.</p>';
}

const formatDate = dateStr => new Date(dateStr).toLocaleString('es-ES', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
});

function showHistoryModal() {
  renderHistory();
  DOM.historyModal.classList.remove('hidden');
}

// deleteFromHistory ahora definido junto a utilidades de historial y llama a renderHistory

const searchFromHistory = (breed, subBreed) => {
  DOM.historyModal.classList.add('hidden');
  selectBreed(breed, subBreed);
};

DOM.showHistoryBtn.addEventListener('click', showHistoryModal);
DOM.closeHistoryModal.addEventListener('click', () => DOM.historyModal.classList.add('hidden'));

const originalSelectBreed = selectBreed;
selectBreed = async function(breed, subBreed = "") {
  await originalSelectBreed(breed, subBreed);
  saveToHistory(breed, subBreed);
};

// Inicializar tema guardado sin ejecutar loadSavedTheme
const savedTheme = localStorage.getItem('selectedTheme') || 'light';
applyTheme(savedTheme);

fetchBreeds();

