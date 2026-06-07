const TYPE_ORDER = ["Production", "Logistics", "Turret", "Defense"];
const TIER_ORDER = ["None", "Blue", "Red", "Yellow", "Purple", "Green", "White"];
const TIER_ICONS = {
  Blue: "t-matrix", Red: "e-matrix", Yellow: "c-matrix",
  Purple: "i-matrix", Green: "g-matrix", White: "u-matrix"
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

const BELT_OPTIONS = [
  { name: "Belt Mk.I", speed: 6, icon: "belt-1" },
  { name: "Belt Mk.II", speed: 12, icon: "belt-2" },
  { name: "Belt Mk.III", speed: 30, icon: "belt-3" }
];

let machineSpeeds = {};
for (const key of Object.keys(MACHINE_OPTIONS)) {
  machineSpeeds[key] = MACHINE_OPTIONS[key][0].speed;
}
let beltSpeed = BELT_OPTIONS[1].speed;
let displayMode = "sec";

let _changeCallbacks = [];

function onDataChange(fn) {
  _changeCallbacks.push(fn);
}

function _notifyChange() {
  _changeCallbacks.forEach(fn => fn());
}

function setMachineSpeed(key, value) {
  machineSpeeds[key] = parseFloat(value);
  _notifyChange();
}

function setBeltSpeed(value) {
  beltSpeed = parseFloat(value);
  _notifyChange();
}

function setDisplayMode(value) {
  displayMode = value;
  _notifyChange();
}

function getMachineOption(machineType) {
  const options = MACHINE_OPTIONS[machineType];
  if (!options) return null;
  const speed = machineSpeeds[machineType] || 1;
  return options.find(o => o.speed === speed) || options[0];
}

function formatRateValue(n) {
  if (n === 0) return "0";
  const intDigits = Math.floor(Math.log10(Math.abs(n))) + 1;
  if (intDigits >= 3) return Math.ceil(n).toString();
  const decPlaces = Math.max(0, 3 - intDigits);
  const factor = Math.pow(10, decPlaces);
  return parseFloat((Math.ceil(n * factor) / factor).toFixed(decPlaces)).toString();
}

function formatRateDisplay(itemsPerSec) {
  if (displayMode === "min") return formatRateValue(itemsPerSec * 60) + "/min";
  if (displayMode === "belt_pct" || displayMode === "abs_belts" || displayMode === "belt_frac") {
    const opt = BELT_OPTIONS.find(o => o.speed === beltSpeed) || BELT_OPTIONS[1];
    const beltTag = `<img style="width:1em;height:1em;vertical-align:middle;margin-left:2px;" src="icons/${opt.icon}.png" alt="">`;
    if (displayMode === "belt_pct") return formatRateValue(itemsPerSec / beltSpeed * 100) + "% " + beltTag;
    if (displayMode === "abs_belts") return Math.ceil(itemsPerSec / beltSpeed) + " " + beltTag;
    return formatRateValue(itemsPerSec / beltSpeed) + " " + beltTag;
  }
  return formatRateValue(itemsPerSec) + "/s";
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
  const beltIcon = document.createElement("img");
  beltIcon.src = "icons/" + (BELT_OPTIONS.find(o => o.speed === beltSpeed) || BELT_OPTIONS[1]).icon + ".png";
  beltIcon.style.cssText = "width:0.8em;height:0.8em;vertical-align:middle;";
  beltIcon.alt = "";
  wrapper.appendChild(beltIcon);
  const beltLabel = document.createElement("span");
  beltLabel.textContent = " Belt: ";
  beltLabel.style.cssText = "color:#a6adc8;font-size:.8rem;";
  wrapper.appendChild(beltLabel);
  const beltSelect = document.createElement("select");
  beltSelect.style.cssText = "background:#1e1e2e;color:#cdd6f4;border:1px solid #585b70;border-radius:4px;padding:4px 8px;font-size:.8rem;";
  beltSelect.onchange = () => {
    setBeltSpeed(beltSelect.value);
    const opt = BELT_OPTIONS.find(o => o.speed == beltSelect.value);
    if (opt) beltIcon.src = "icons/" + opt.icon + ".png";
  };
  BELT_OPTIONS.forEach(opt => {
    const option = document.createElement("option");
    option.value = opt.speed;
    option.textContent = opt.name;
    beltSelect.appendChild(option);
  });
  beltSelect.value = beltSpeed;
  wrapper.appendChild(beltSelect);
  const modeLabel = document.createElement("span");
  modeLabel.textContent = "Mode: ";
  modeLabel.style.cssText = "color:#a6adc8;font-size:.8rem;";
  wrapper.appendChild(modeLabel);
  const modeSelect = document.createElement("select");
  modeSelect.style.cssText = "background:#1e1e2e;color:#cdd6f4;border:1px solid #585b70;border-radius:4px;padding:4px 8px;font-size:.8rem;";
  modeSelect.onchange = () => setDisplayMode(modeSelect.value);
  [
    { value: "sec", label: "per second" },
    { value: "min", label: "per minute" },
    { value: "belt_pct", label: "Belt %" },
    { value: "abs_belts", label: "ABS Belts" },
    { value: "belt_frac", label: "Belts fractions" }
  ].forEach(opt => {
    const option = document.createElement("option");
    option.value = opt.value;
    option.textContent = opt.label;
    modeSelect.appendChild(option);
  });
  modeSelect.value = displayMode;
  wrapper.appendChild(modeSelect);
  container.appendChild(wrapper);
}
