#!/usr/bin/env ruby
require 'json'

BASE = "/home/douglas/tools/dsp/AssetRipper_export_20260605_221934/ExportedProject/Assets/Resources/prototypes"

ITEM_TYPES = {
  0 => "Unknown", 1 => "Resource", 2 => "Material", 3 => "Component",
  4 => "Product", 5 => "Logistics", 6 => "Production",
  7 => "Decoration", 8 => "Turret", 9 => "Defense", 10 => "DarkFog",
  11 => "Matrix"
}

RECIPE_MADE_IN = {
  0 => "None", 1 => "Smelter", 2 => "ChemicalPlant", 3 => "OilRefinery",
  4 => "AssemblingMachine", 5 => "MiniatureParticleCollider",
  6 => "EnergyExchanger", 7 => "RayReceiver", 8 => "Fractionator",
  15 => "MatrixLab"
}

# Matrix item names by color (lowest to highest tier)
MATRIX_TIERS = [
  { name: "ElectromagneticMatrix", color: "Blue" },
  { name: "EnergyMatrix",          color: "Red" },
  { name: "StructureMatrix",       color: "Yellow" },
  { name: "InformationMatrix",     color: "Purple" },
  { name: "GravityMatrix",         color: "Green" },
  { name: "UniverseMatrix",        color: "White" },
].freeze

ITEM_NAME_MAP = {
  "water" => "Water", "iron-ore" => "IronOre", "copper-ore" => "CopperOre",
  "silicium-ore" => "SiliconOre", "titanium-ore" => "TitaniumOre",
  "stone-ore" => "StoneOre", "coal-ore" => "CoalOre", "oil" => "CrudeOil",
  "gas-hydrate" => "FireIce", "diamond-ore" => "Kimberlite",
  "fractal-silica" => "FractalSilicon", "grating-ore" => "OpticalGratingCrystal",
  "bamboo-crystal" => "SpiniformStalagmiteCrystal",
  "mono-mag-ore" => "MonopoleMagnet", "wood" => "Log", "plant-fuel" => "PlantFuel",
  "soil-pile" => "SoilPile", "iron-plate" => "IronIngot", "magnet" => "Magnet",
  "steel-plate" => "Steel", "copper-plate" => "CopperIngot",
  "silicium-single-crystal" => "HighPuritySilicon", "titanium-plate" => "TitaniumIngot",
  "titanium-alloy" => "TitaniumAlloy", "stone-brick" => "Stone",
  "graphite" => "EnergeticGraphite", "glass" => "Glass", "prism" => "Prism",
  "diamond" => "Diamond", "silicium-high-purity" => "CrystalSilicon",
  "refined-oil" => "RefinedOil", "plastic" => "Plastic",
  "sulphuric-acid" => "SulfuricAcid", "crystal-rubber" => "OrganicCrystal",
  "titan-crystal" => "TitaniumCrystal", "titan-glass" => "TitaniumGlass",
  "hydrogen" => "Hydrogen", "deuterium" => "Deuterium", "anti-matter" => "Antimatter",
  "graphene" => "Graphene", "nanotube" => "CarbonNanotube",
  "frame-material" => "FrameMaterial", "casimir-crystal" => "CasimirCrystal",
  "strange-matter-generator" => "StrangeMatter", "explosive" => "CombustiveUnit",
  "high-explosive" => "ExplosiveUnit", "particle-explosive" => "CrystalExplosive",
  "terrain-tool" => "Foundation", "accelerator-1" => "AccelerantMK1",
  "accelerator-2" => "AccelerantMK2", "accelerator-3" => "AccelerantMK3",
  "gear-wheel" => "Gear", "magnetism-wire" => "Electromagnet",
  "electric-motor" => "Motor", "mag-turbine" => "ElectromagneticTurbine",
  "hyper-magnetism-ring" => "SuperMagneticRing",
  "partical-capacitor" => "ParticleContainer",
  "photon-capacitor-full" => "CriticalPhoton", "gravity-lens" => "GravitonLens",
  "space-warper" => "SpaceWarper", "circuit-board" => "CircuitBoard",
  "micro-component" => "MicrocrystallineComponent", "processor" => "Processor",
  "plane-filter" => "PlaneFilter", "quantum-processor" => "QuantumChip",
  "plasma-generator" => "PlasmaExciter", "particle-wide-band" => "ParticleBroadband",
  "fusion-capacitor" => "AnnihilationConstraintSphere",
  "photo-shifter" => "PhotonCombiner", "fuel-thruster" => "Thruster",
  "ion-thruster" => "ReinforcedThruster", "engine" => "Engine",
  "solar-collector" => "SolarSail", "dyson-sphere-component" => "DysonSphereComponent",
  "rocket" => "Rocket", "bullet" => "Bullet", "bullet-titanium" => "TitaniumBullet",
  "bullet-alloy" => "SuperAlloyBullet", "cannonball" => "CannonShell",
  "cannonball-cluster" => "HighExplosiveShell", "cannonball-alloy" => "CrystalShell",
  "capsule-energy" => "PlasmaCapsule", "capsule-antimatter" => "AntimatterCapsule",
  "missile" => "Missile", "missile-supersonic" => "SupersonicMissile",
  "missile-graviton" => "GravitonMissile", "em-disturb" => "EMDisturbCapsule",
  "em-suppress" => "EMSuppressCapsule", "hydrogen-energy-fuel" => "HydrogenFuelRod",
  "deuterium-energy-fuel" => "DeuteronFuelRod",
  "antimatter-energy-fuel" => "AntimatterFuelRod",
  "virtual-energy-fuel" => "VirtualFuelRod", "belt-1" => "ConveyorMK1",
  "belt-2" => "ConveyorMK2", "belt-3" => "ConveyorMK3",
  "inserter-1" => "InserterMK1", "inserter-2" => "InserterMK2",
  "inserter-3" => "InserterMK3", "inserter-4" => "InserterMK4",
  "splitter-4dir" => "Splitter", "monitor" => "TrafficMonitor",
  "piler" => "Piler", "storage-1" => "StorageMK1", "storage-2" => "StorageMK2",
  "logistic-station" => "PlanetaryLogisticsStation",
  "interstellar-logistic-station" => "InterstellarLogisticsStation",
  "orbital-collector" => "OrbitalCollector", "storage-tank" => "FluidStorageTank",
  "delivery-machine" => "LogisticsDistributor", "tesla-coil" => "WirelessPowerTower",
  "charging-pole" => "SatelliteSubstation", "wind-turbine" => "WindTurbine",
  "fuel-plant" => "ThermalPowerPlant", "solar-panel" => "SolarPanel",
  "accumulator" => "Accumulator", "accumulator-full" => "FullAccumulator",
  "ray-receiver" => "RayReceiver", "energy-exchanger" => "EnergyExchanger",
  "fusion-reactor" => "ArtificialStar",
  "fusion-power-station" => "MiniFusionPowerStation",
  "orbital-substation" => "SatelliteSubstation",
  "geothermal-power-station" => "GeothermalPowerStation",
  "mining-drill" => "MiningMachine", "smelter" => "ArcSmelter",
  "assembler-1" => "AssemblingMachineMK1", "assembler-2" => "AssemblingMachineMK2",
  "assembler-3" => "AssemblingMachineMK3", "water-pump" => "WaterPump",
  "oil-extractor" => "OilExtractor", "oil-refinery" => "OilRefinery",
  "chemical-plant" => "ChemicalPlant",
  "hadron-collider" => "MiniatureParticleCollider",
  "em-rail-ejector" => "EMRailEjector",
  "vertical-launching-silo" => "VerticalLaunchingSilo", "spray-coater" => "SprayCoater",
  "fractionator" => "Fractionator", "smelter-2" => "PlaneSmelter",
  "mining-drill-mk2" => "AdvancedMiningMachine", "chemical-plant-2" => "ChemicalPlantMK2",
  "assembler-4" => "AssemblingMachineMK4", "smelter-3" => "SmelterMK3",
  "lighthouse" => "LaserTower", "lab" => "MatrixLab", "lab-2" => "MatrixLabMK2",
  "turret-gauss" => "GaussTurret", "turret-laser" => "LaserTurret",
  "turret-cannon" => "CannonTurret", "turret-plasma" => "PlasmaTurret",
  "turret-missile" => "MissileTurret", "turret-disturb" => "DisturbTurret",
  "turret-signal" => "SignalTower", "turret-shield" => "ShieldGenerator",
  "battle-base" => "BattleBase", "turret-plasma-ground" => "GroundPlasmaTurret",
  "logistic-drone" => "LogisticsDrone", "logistic-vessel" => "LogisticsVessel",
  "delivery-drone" => "LogisticsCourier", "fighter-shield" => "GroundFighterE",
  "fighter-plasma" => "GroundFighterA", "fighter-laser" => "GroundFighterF",
  "warship-plasma" => "SpaceFighterA", "warship-laser" => "SpaceFighterF",
  "memory" => "DFMemoryUnit", "silicon-neuron" => "DFSiliconNeuron",
  "reassembler" => "DFReassembler", "negentropy" => "DFSingularity",
  "virtual-particle" => "DFVirtualParticle", "energy-fragment" => "DFEnergyFragment",
  "t-matrix" => "ElectromagneticMatrix", "e-matrix" => "EnergyMatrix",
  "c-matrix" => "StructureMatrix", "i-matrix" => "InformationMatrix",
  "g-matrix" => "GravityMatrix", "u-matrix" => "UniverseMatrix",
}

def read_proto_file(path)
  text = File.read(path, encoding: 'UTF-8')
  entries = []
  current = nil
  text.each_line do |line|
    if line =~ /^\s+-\s+(\w+):\s*(.*)/
      current = { $1 => $2.strip }
      entries << current
    elsif current && line =~ /^\s+(\w+):\s*(.*)/
      current[$1] = $2.strip
    elsif current && line =~ /^\s+(\w+):\s*$/
      current[$1] = nil
    end
  end
  entries
end

def decode_ints(hex)
  return [] if hex.nil? || hex.empty?
  hex.scan(/.{8}/).map { |h| h.scan(/../).reverse.join.to_i(16) }
end

def icon_to_en(icon_path)
  return nil if icon_path.nil? || icon_path.empty?
  name = icon_path.sub('Icons/ItemRecipe/', '')
  ITEM_NAME_MAP[name] || name.split('-').map(&:capitalize).join
end

# Parse items
items_raw = read_proto_file("#{BASE}/ItemProtoSet.asset")
items_by_id = {}
items_raw.each do |r|
  id = r['ID'].to_i
  next if id == 0
  en = icon_to_en(r['IconPath']) || "Item#{id}"
  items_by_id[id] = {
    id: id, name: en, name_cn: r['Name'] || '',
    type: ITEM_TYPES[r['Type'].to_i] || "Unknown",
    type_id: r['Type'].to_i, stack_size: (r['StackSize'] || "0").to_i,
    is_fluid: r['IsFluid'] == "1", grid_index: (r['GridIndex'] || "0").to_i
  }
end
items_by_id[1000] = { id: 1000, name: "Water", name_cn: "水", type: "Resource", type_id: 1, stack_size: 20, is_fluid: true, grid_index: 1107 }

# Parse recipes
recipes_raw = read_proto_file("#{BASE}/RecipeProtoSet.asset")
recipes_by_id = {}
recipes_raw.each do |r|
  id = r['ID'].to_i
  next if id == 0
  type_id = r['Type'].to_i
  item_ids = decode_ints(r['Items'])
  item_counts = decode_ints(r['ItemCounts'])
  result_ids = decode_ints(r['Results'])
  result_counts = decode_ints(r['ResultCounts'])
  ts = (r['TimeSpend'] || "0").to_i
  recipes_by_id[id] = {
    id: id, type_id: type_id, made_in: RECIPE_MADE_IN[type_id] || "Unknown",
    handcraft: r['Handcraft'] == "1", time: ts / 60.0,
    ing_ids: item_ids, ing_counts: item_counts,
    res_ids: result_ids, res_counts: result_counts
  }
end

# Build matrix ID lookup (name → {id, color}) from the already-parsed items
matrix_by_id = {}
MATRIX_TIERS.each do |m|
  found = items_by_id.values.find { |i| i[:name] == m[:name] }
  if found
    matrix_by_id[found[:id]] = m[:color]
  end
end

# Parse techs
techs_raw = read_proto_file("#{BASE}/TechProtoSet.asset")
techs = []
techs_raw.each do |r|
  id = r['ID'].to_i
  next if id == 0
  item_ids = decode_ints(r['Items'])
  item_counts = decode_ints(r['ItemPoints'])
  # Determine color from highest-tier matrix among required items
  max_idx = -1
  color = nil
  item_ids.each do |iid|
    c = matrix_by_id[iid]
    if c
      idx = MATRIX_TIERS.index { |m| m[:color] == c }
      if idx && idx > max_idx
        max_idx = idx
        color = c
      end
    end
  end
  techs << {
    id: id, name_cn: r['Name'] || '',
    unlock_ids: decode_ints(r['UnlockRecipes']),
    pre_ids: decode_ints(r['PreTechs']),
    hash_needed: (r['HashNeeded'] || "0").to_i(16),
    color_name: color || "None",
    items: item_ids.each_with_index.map { |iid, idx|
      { id: iid, count: item_counts[idx] || 0 }
    }
  }
end

# --- Build name mapping via dsp.json (match by ingredient/result IDs only) ---
dsp = JSON.parse(File.read("/home/douglas/tools/dsp/dsp.json"))
name_to_id = items_by_id.map { |id, it| [it[:name], id] }.to_h

id_to_name = {}

# Build mapping: for each dsp.json recipe, find the game recipe that produces
# the same set of result items from the same set of ingredient items
# (ignore count differences since game was rebalanced)
dsp["recipes"].each do |rname, rdata|
  dsp_ing_ids = rdata["ingredients"].map { |i| name_to_id[i["item"]] }.compact.sort
  dsp_res_ids = rdata["results"].map { |r| name_to_id[r["item"]] }.compact.sort
  dsp_type = rdata["made_in"]

  # Skip if item names not found (mining pseudo-recipes, outdated names)
  next if dsp_ing_ids.empty? && dsp_res_ids.empty?
  next if dsp_ing_ids.any?(&:nil?) || dsp_res_ids.any?(&:nil?)

  match = recipes_by_id.values.find do |rec|
    next false unless rec[:made_in] == dsp_type
    next false unless rec[:ing_ids].sort == dsp_ing_ids
    next false unless rec[:res_ids].sort == dsp_res_ids
    true
  end

  if match
    id_to_name[match[:id]] = rname
  end
end

puts "Matched #{id_to_name.size} / #{dsp['recipes'].size} from dsp.json"

# Generate names for remaining recipes
recipes_list = recipes_by_id.values.sort_by { |r| r[:id] }
recipes_list.each do |r|
  next if id_to_name[r[:id]]

  rnames = r[:res_ids].map { |rid| items_by_id[rid]&.dig(:name) || "Item#{rid}" }
  base = rnames.join('And')
  case r[:type_id]
  when 1 then base += 'Smelting'
  when 3 then base += 'Refining'
  when 8 then base += 'Fractionating'
  end
  id_to_name[r[:id]] = base
end

# Handle duplicate names (alternative recipes for same item)
seen = Hash.new(0)
id_to_name.each { |id, name| seen[name] += 1 }
id_to_name.each do |id, name|
  next if seen[name] == 1
  r = recipes_by_id[id]
  ings = r[:ing_ids].map { |iid| items_by_id[iid]&.dig(:name) || "Item#{iid}" }.join('And')
  res = r[:res_ids].map { |rid| items_by_id[rid]&.dig(:name) || "Item#{rid}" }.join('And')
  id_to_name[id] = "#{res}From#{ings}"
end

# Build unlocked_by mapping
recipe_unlocked_by = {}
recipe_unlock_tech = {}
techs.each do |t|
  t[:unlock_ids].each do |rid|
    recipe_unlocked_by[rid] ||= "Tech#{t[:id]}"
    recipe_unlock_tech[rid] ||= t
  end
end

# Resolve uncolored techs by walking prerequisite chain
techs_by_id = {}
techs.each { |t| techs_by_id[t[:id]] = t }

def resolve_tech_color(tech_id, techs_by_id, visited = [])
  tech = techs_by_id[tech_id]
  return "None" if tech.nil?
  return tech[:color_name] if tech[:color_name] != "None"
  return "None" if visited.include?(tech_id)
  visited.push(tech_id)
  tech[:pre_ids].each do |pid|
    c = resolve_tech_color(pid, techs_by_id, visited)
    return c if c != "None"
  end
  "None"
end

techs.each do |t|
  next unless t[:color_name] == "None"
  t[:color_name] = resolve_tech_color(t[:id], techs_by_id)
end

# Build lookup from tech ID to color name
tech_color = {}
techs.each { |t| tech_color[t[:id]] = t[:color_name] }

# Build output
items_out = items_by_id.values.sort_by { |i| i[:id] }
recipes_out = recipes_list.map do |r|
  ub = recipe_unlocked_by[r[:id]]
  ut = recipe_unlock_tech[r[:id]]
  {
    id: r[:id], name: id_to_name[r[:id]],
    made_in: r[:made_in], time: r[:time],
    ingredients: r[:ing_ids].each_with_index.map { |iid, idx|
      it = items_by_id[iid]
      { item: it&.dig(:name) || "Item#{iid}", count: r[:ing_counts][idx] }
    },
    results: r[:res_ids].each_with_index.map { |rid, idx|
      it = items_by_id[rid]
      { item: it&.dig(:name) || "Item#{rid}", count: r[:res_counts][idx] }
    },
    handcraftable: r[:handcraft],
    unlocked_by: ub,
    tier_color: ut ? tech_color[ut[:id]] : "None"
  }
end

techs_out = techs.sort_by { |t| t[:id] }.map do |t|
  items_req = t[:items].map { |it|
    item = items_by_id[it[:id]]
    { item: item&.dig(:name) || "Item#{it[:id]}", count: it[:count] }
  }
  { id: t[:id], name_cn: t[:name_cn],
    unlock_ids: t[:unlock_ids], pre_ids: t[:pre_ids],
    hash_needed: t[:hash_needed],
    color_name: t[:color_name],
    items: items_req }
end

OUT_DIR = '/home/douglas/tools/dsp/material_bus'
File.write("#{OUT_DIR}/dsp_latest_flat.json", JSON.pretty_generate({
  items: items_out, recipes: recipes_out, techs: techs_out
}))

items_hash = {}
items_out.each { |i| items_hash[i[:name]] = i }
recipes_hash = {}
recipes_out.each { |r| recipes_hash[r[:name]] = r }
File.write('/home/douglas/tools/dsp/dsp_latest.json', JSON.pretty_generate({
  items: items_hash, recipes: recipes_hash
}))

puts "#{items_out.size} items, #{recipes_out.size} recipes, #{techs_out.size} techs"
puts "Done!"
