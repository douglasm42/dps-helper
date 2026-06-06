const TYPE_ORDER = ["Production", "Logistics", "Turret", "Defense"];
const TIER_ORDER = ["None", "Blue", "Red", "Yellow", "Purple", "Green", "White"];
const TIER_ICONS = {
  Blue: "t-matrix", Red: "e-matrix", Yellow: "c-matrix",
  Purple: "i-matrix", Green: "g-matrix", White: "u-matrix"
};
const TIER_NAMES = {
  Blue: "Electromagnetic Matrix",
  Red: "Energy Matrix",
  Yellow: "Chemical Matrix",
  Purple: "Information Matrix",
  Green: "Gravity Matrix",
  White: "Universe Matrix"
};

const MACHINE_OPTIONS = {
  Smelter: [
    { name: "Arc Smelter", icon: "smelter", speed: 1 },
    { name: "Plane Smelter", icon: "smelter-2", speed: 2 },
    { name: "Negentropy Smelter", icon: "smelter-3", speed: 3 }
  ],
  AssemblingMachine: [
    { name: "Assembling Machine Mk.I", icon: "assembler-1", speed: 0.75 },
    { name: "Assembling Machine Mk.II", icon: "assembler-2", speed: 1 },
    { name: "Assembling Machine Mk.III", icon: "assembler-3", speed: 1.5 },
    { name: "Re-composing Assembler", icon: "assembler-4", speed: 2 }
  ],
  ChemicalPlant: [
    { name: "Chemical Plant", icon: "chemical-plant", speed: 1 },
    { name: "Quantum Chemical Plant", icon: "chemical-plant-2", speed: 2 }
  ],
  MatrixLab: [
    { name: "Matrix Lab", icon: "lab", speed: 1 },
    { name: "Self-evolution Lab", icon: "lab-2", speed: 2 }
  ]
};

let machineSpeeds = {};
for (const key of Object.keys(MACHINE_OPTIONS)) {
  machineSpeeds[key] = MACHINE_OPTIONS[key][0].speed;
}

function setMachineSpeed(key, value) {
  machineSpeeds[key] = parseFloat(value);
  update();
}

function buildMachineSelectors(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  const wrapper = document.createElement("div");
  wrapper.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:.9rem;margin-bottom:12px;";
  for (const [key, options] of Object.entries(MACHINE_OPTIONS)) {
    const select = document.createElement("select");
    select.style.cssText = "background:#1e1e2e;color:#cdd6f4;border:1px solid #585b70;border-radius:4px;padding:4px 8px;font-size:.8rem;";
    select.onchange = () => setMachineSpeed(key, select.value);
    options.forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.speed;
      option.textContent = opt.name;
      select.appendChild(option);
    });
    select.value = machineSpeeds[key];
    const label = document.createElement("span");
    label.textContent = key + ": ";
    label.style.cssText = "color:#a6adc8;font-size:.8rem;";
    wrapper.appendChild(label);
    wrapper.appendChild(select);
    wrapper.appendChild(document.createTextNode(" "));
  }
  container.appendChild(wrapper);
}

let BUILDING_DATA = {};
let ITEM_TYPES = {};
let ITEM_ICONS = {};
let MATERIAL_TIER = {};
let sortField = "count";

function build(data) {
  ITEM_TYPES = {};
  ITEM_ICONS = {};
  data.items.forEach(i => { ITEM_TYPES[i.name] = i.type; ITEM_ICONS[i.name] = i.icon; });

  MATERIAL_TIER = {};
  data.recipes.forEach(r => {
    const tier = r.tier_color || "None";
    r.results.forEach(res => {
      if (!MATERIAL_TIER[res.item]) MATERIAL_TIER[res.item] = tier;
    });
  });

  const recipeForItem = {};
  data.recipes.forEach(r => {
    r.results.forEach(res => { recipeForItem[res.item] ||= r; });
  });

  const buildingTypes = new Set(TYPE_ORDER);
  const buildings = data.items.filter(i =>
    buildingTypes.has(i.type) && recipeForItem[i.name] && i.name !== "FullAccumulator"
  );
  const seen = new Set();
  buildings.forEach(b => {
    if (seen.has(b.name)) return;
    seen.add(b.name);
    const rec = recipeForItem[b.name];
    BUILDING_DATA[b.name] = {
      type: b.type,
      time: rec.time,
      ingredients: rec.ingredients.map(x => ({ item: x.item, count: x.count })),
      made_in: rec.made_in,
      tier: rec.tier_color
    };
  });

  buildMachineSelectors("machine-speed-selectors");
  renderSidebar();
  update();
}

function renderSidebar() {
  const list = document.getElementById("building-list");
  list.innerHTML = "";
  TIER_ORDER.forEach(tier => {
    const tierNames = Object.keys(BUILDING_DATA).filter(n => BUILDING_DATA[n].tier === tier);
    if (tierNames.length === 0) return;
    const tierDiv = document.createElement("div");
    tierDiv.className = "tier-group";
    const h3 = document.createElement("h3");
    if (tier !== "None" && TIER_ICONS[tier]) {
      const img = document.createElement("img");
      img.className = "item-icon-small";
      img.src = `icons/${TIER_ICONS[tier]}.png`;
      img.title = tier;
      img.alt = tier;
      img.style.marginRight = "4px";
      h3.appendChild(img);
    }
    h3.appendChild(document.createTextNode(tier !== "None" ? tier + " Tier" : tier));
    h3.onclick = () => {
      const items = tierDiv.querySelectorAll(".building-item");
      const allDisabled = [...items].every(item => item.classList.contains("disabled"));
      items.forEach(item => item.classList.toggle("disabled", !allDisabled));
      update();
    };
    tierDiv.appendChild(h3);
    TYPE_ORDER.forEach(type => {
      const names = tierNames.filter(n => BUILDING_DATA[n].type === type).sort();
      if (names.length === 0) return;
      const typeDiv = document.createElement("div");
      typeDiv.className = "type-group";
      const h4 = document.createElement("h4");
      h4.textContent = type;
      h4.onclick = (e) => {
        e.stopPropagation();
        const items = typeDiv.querySelectorAll(".building-item");
        const allDisabled = [...items].every(item => item.classList.contains("disabled"));
        items.forEach(item => item.classList.toggle("disabled", !allDisabled));
        update();
      };
      typeDiv.appendChild(h4);
      names.forEach(name => {
        const item = document.createElement("div");
        item.className = "building-item";
        item.dataset.name = name;
        const icon = document.createElement("img");
        icon.className = "item-icon-small";
        icon.src = ITEM_ICONS[name] ? `icons/${ITEM_ICONS[name]}.png` : "";
        icon.alt = "";
        item.appendChild(icon);
        const span = document.createElement("span");
        span.textContent = name;
        item.appendChild(span);
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          item.classList.toggle("disabled");
          update();
        });
        typeDiv.appendChild(item);
      });
      tierDiv.appendChild(typeDiv);
    });
    list.appendChild(tierDiv);
  });
}

function selectAll() {
  document.querySelectorAll("#building-list .building-item").forEach(item => item.classList.remove("disabled"));
  update();
}
function deselectAll() {
  document.querySelectorAll("#building-list .building-item").forEach(item => item.classList.add("disabled"));
  update();
}

function sortBy(field) {
  sortField = field;
  update();
}

function update() {
  const selected = [...document.querySelectorAll("#building-list .building-item:not(.disabled)")].map(item => item.dataset.name);
  document.getElementById("summary-bar").textContent = `${selected.length} building(s) selected.`;

  const mats = {};
  selected.forEach(name => {
    const b = BUILDING_DATA[name];
    const speed = machineSpeeds[b.made_in] || 1;
    b.ingredients.forEach(ing => {
      if (!mats[ing.item]) mats[ing.item] = { buildings: new Set(), rate: 0 };
      mats[ing.item].buildings.add(name);
      mats[ing.item].rate += (ing.count / b.time) * speed;
    });
  });

  let entries = Object.entries(mats);
  if (sortField === "name") entries.sort((a, b) => a[0].localeCompare(b[0]));
  else if (sortField === "type") entries.sort((a, b) => (ITEM_TYPES[a[0]]||"").localeCompare(ITEM_TYPES[b[0]]||""));
  else if (sortField === "tier") entries.sort((a, b) => TIER_ORDER.indexOf(MATERIAL_TIER[a[0]]||"None") - TIER_ORDER.indexOf(MATERIAL_TIER[b[0]]||"None"));
  else if (sortField === "count") entries.sort((a, b) => b[1].buildings.size - a[1].buildings.size || b[1].rate - a[1].rate);
  else if (sortField === "rate") entries.sort((a, b) => b[1].rate - a[1].rate);

  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">Select buildings to see material rates.</td></tr>';
    return;
  }

  entries.forEach(([name, info], idx) => {
    const tr = document.createElement("tr");
    const type = ITEM_TYPES[name] || "?";
    const tier = MATERIAL_TIER[name] || "None";
    const iconSrc = ITEM_ICONS[name] ? `icons/${ITEM_ICONS[name]}.png` : "";
    tr.innerHTML = `
      <td class="num">${idx + 1}</td>
      <td><img class="item-icon" src="${iconSrc}" title="${name}" alt="${name}"></td>
      <td><span class="badge badge-${type}">${type}</span></td>
      <td>${tier !== "None" ? `<img class="item-icon" src="icons/${TIER_ICONS[tier]}.png" title="${tier}" alt="${tier}">` : ""}</td>
      <td class="num">${info.buildings.size}</td>
      <td class="num">${info.rate.toFixed(3)}</td>`;
    tbody.appendChild(tr);
  });
}

fetch("dsp_latest_flat.json").then(r => r.json()).then(build);
