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

const MACHINE_INFO = {
  Smelter:                    { icon: "smelter",          name: "Arc Smelter" },
  ChemicalPlant:              { icon: "chemical-plant",   name: "Chemical Plant" },
  OilRefinery:                { icon: "oil-refinery",     name: "Oil Refinery" },
  AssemblingMachine:          { icon: "assembler-1",      name: "Assembling Machine Mk.I" },
  MiniatureParticleCollider:  { icon: "hadron-collider",  name: "Miniature Particle Collider" },
  Fractionator:               { icon: "fractionator",     name: "Fractionator" },
  MatrixLab:                  { icon: "lab",              name: "Matrix Lab" }
};

let RECIPES = [];
let ITEM_TYPES = {};
let ITEM_ICONS = {};
let TECH_ICONS = {};
let sortField = "id";
let sortDir = 1;

let machineSpeeds = {};
for (const key of Object.keys(MACHINE_OPTIONS)) {
  machineSpeeds[key] = MACHINE_OPTIONS[key][0].speed;
}

const TIER_ICONS = {
  Blue: "t-matrix", Red: "e-matrix", Yellow: "c-matrix",
  Purple: "i-matrix", Green: "g-matrix", White: "u-matrix"
};

function setMachineSpeed(key, value) {
  machineSpeeds[key] = parseFloat(value);
  render();
}

function buildMachineSelectors(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  const wrapper = document.createElement("div");
  wrapper.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:.9rem;";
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

function getMachineOption(machineType) {
  const options = MACHINE_OPTIONS[machineType];
  if (!options) return null;
  const speed = machineSpeeds[machineType] || 1;
  return options.find(o => o.speed === speed) || options[0];
}

function itemBadge(name) {
  if (ITEM_ICONS[name]) {
    return `<img class="item-icon" src="icons/${ITEM_ICONS[name]}.png" title="${name}" alt="${name}">`;
  }
  return name;
}

function build(data) {
  data.items.forEach(i => { ITEM_TYPES[i.name] = i.type; ITEM_ICONS[i.name] = i.icon; });

  const techMap = {};
  TECH_ICONS = {};
  data.techs.forEach(t => {
    TECH_ICONS[t.name] = t.icon;
    t.unlock_ids.forEach(rid => { techMap[rid] = t.name; });
  });

  RECIPES = data.recipes.map(r => ({
    id: r.id, n: r.name, m: r.made_in, t: r.time,
    i: r.ingredients.map(x => [x.item, x.count]),
    r: r.results.map(x => [x.item, x.count]),
    u: techMap[r.id] || "", c: r.tier_color || "None"
  }));

  buildMachineSelectors("machine-speed-selectors");
  render();
}

function render() {
  const q = document.getElementById("search").value.toLowerCase();
  const machine = document.getElementById("machine-filter").value;
  const rows = RECIPES.filter(r => {
    if (q && !r.n.toLowerCase().includes(q) &&
        !r.i.some(x => x[0].toLowerCase().includes(q)) &&
        !r.r.some(x => x[0].toLowerCase().includes(q)))
      return false;
    if (machine && r.m !== machine) return false;
    return true;
  });

  const TIER_ORDER = ["None", "Blue", "Red", "Yellow", "Purple", "Green", "White"];
  rows.sort((a, b) => {
    let va, vb;
    if (sortField === "name") { va = a.n; vb = b.n; }
    else if (sortField === "machine") { va = a.m; vb = b.m; }
    else if (sortField === "time") { va = a.t; vb = b.t; }
    else if (sortField === "tier") { va = TIER_ORDER.indexOf(a.c); vb = TIER_ORDER.indexOf(b.c); }
    return (va < vb ? -1 : va > vb ? 1 : 0) * sortDir;
  });

  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const speed = machineSpeeds[r.m] || 1;
    const rate = (n, t) => ((n / t) * speed).toFixed(2).replace(/\.?0+$/, "");
    const ings = r.i.map(x => `${x[1]}x ${itemBadge(x[0])} <span class="rate">${rate(x[1], r.t)}/s</span>`).join("<br>");
    const ress = r.r.map(x => `${x[1]}x ${itemBadge(x[0])} <span class="rate">${rate(x[1], r.t)}/s</span>`).join("<br>");
    const selOpt = getMachineOption(r.m);
    const mi = selOpt || MACHINE_INFO[r.m];
    const recipeIcon = ITEM_ICONS[r.n] || (r.r.length > 0 ? ITEM_ICONS[r.r[0][0]] : null);
    const recipeImg = recipeIcon ? `<img class="item-icon" src="icons/${recipeIcon}.png" title="${r.n}" alt="${r.n}">` : "";
    const techIcon = r.u && TECH_ICONS[r.u] ? `<img class="item-icon" src="icons/${TECH_ICONS[r.u]}.png" title="${r.u}" alt="${r.u}">` : "";
    const techContent = techIcon || r.u || "";
    tr.innerHTML = `
      <td>${recipeImg}</td>
      <td>${mi ? `<img class="item-icon" src="icons/${mi.icon}.png" title="${mi.name}" alt="${mi.name}"> ${selOpt ? selOpt.speed + "x" : ""}` : r.m}</td>
      <td class="num">${parseFloat(r.t.toFixed(4))}s</td>
      <td>${ings}</td>
      <td>${ress}</td>
      <td>${techContent}</td>
      <td>${r.c !== "None" ? `<img class="item-icon" src="icons/${TIER_ICONS[r.c]}.png" title="${r.c}" alt="${r.c}">` : ""}</td>`;
    tbody.appendChild(tr);
  });
  document.getElementById("count").textContent = `${rows.length} / ${RECIPES.length} recipes`;
}

function sortBy(field) {
  if (sortField === field) sortDir *= -1;
  else { sortField = field; sortDir = 1; }
  document.querySelectorAll("th").forEach(th => th.classList.remove("asc", "desc"));
  const idx = {name:0,machine:1,time:2,tier:6}[field];
  const th = document.querySelectorAll("th")[idx];
  if (th) th.classList.add(sortDir === 1 ? "asc" : "desc");
  render();
}

fetch("dsp_latest_flat.json").then(r => r.json()).then(build);
