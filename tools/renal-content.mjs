import fs from 'node:fs';
const folder = 'public/content/linda/',
  read = (name) => JSON.parse(fs.readFileSync(name + '.json')),
  write = (name, x) => fs.writeFileSync(name + '.json', JSON.stringify(x, null, 2) + '\n');
const c = read(folder + 'classmate'),
  a = read(folder + 'anatomy'),
  d = read(folder + 'dialogue'),
  z = read('assets-src/zones/zones_config');
const zone = (id) => c.zones.find((v) => v.id === id);
const gate = (id, to, position, radius, maxBusScale, arrival) => ({
  id,
  to,
  position,
  radius,
  maxBusScale,
  arrival,
});
const aim = (position, lookAt) => ({ position, lookAt });
const artery = aim([0, 0, 4], [0, 0, 1]),
  neph = aim([-8, 7, 2], [-8, 7, -2]),
  urine = aim([16.3, 61.13, -10], [13, 60, -10]);
const renal = gate('bloodstream_to_renal_vessels', 'renal_vessels', [2.3, -1.9, 0.1], 0.45, 0.22, artery);
zone('bloodstream').entrances = zone('bloodstream').entrances.map((g) =>
  ['urinary', 'renal_vessels'].includes(g.to) ? renal : g,
);
function install(id, title, model, scale, spawn, entrances) {
  const cfg = {
    id,
    title,
    model: 'models/linda/zones/' + model + '.glb',
    system: 'urinary',
    unitScale: scale,
    spawn,
    entrances,
    minimapRegion: 'abdomen',
    teleport: 'debug',
  };
  if (zone(id)) Object.assign(zone(id), cfg);
  else c.zones.push(cfg);
  z[id] = { unitScale: scale, spawn, entrances };
}
install('renal_vessels', 'Renal vessels & glomerulus', 'renal_vessels', 0.0001, artery, [
  gate('renal_vessels_to_bloodstream', 'bloodstream', [0, 0, 5.85], 0.66, 0.18),
  gate('phase_filtration', 'nephron', [2, 15, -13.62], 0.32, 0.01, neph),
]);
install('nephron', 'Nephron & collecting duct', 'nephron', 0.00001, neph, [
  gate('nephron_to_urinary', 'urinary', [6, -17.62, 1], 0.69, 0.09, urine),
]);
install('urinary', 'Kidneys, Ureters & Bladder', 'urinary_route', 0.004, urine, [
  gate('urinary_to_nephron', 'nephron', [17.81, 61.91, -10], 0.56, 0.24, aim([6, -16, 1], [6, -13, 1])),
  gate('right_to_nephron', 'nephron', [-17.81, 57.91, -10], 0.56, 0.24, aim([6, -16, 1], [6, -13, 1])),
  gate('urinary_to_exterior', 'exterior', [0, -20.08, 2.73], 0.59, 0.27),
]);
zone('reproductive_tract').teleport = 'debug';
const clinic = c.scenarios.find((s) => s.id === 'clinic');
clinic.entrances = clinic.entrances.filter(
  (e) => !['enter_urethra', 'enter_vagina', 'enter_pelvis'].includes(e.id),
);
clinic.entrances.push(
  {
    ...gate('enter_urethra', 'urinary', [0, 0.947, -0.104], 0.017, 0.27, aim([0, -18, 1.76], [0, -15, 0.67])),
    bone: 'hips',
    boneOffset: [0, -0.136, -0.057],
  },
  {
    ...gate(
      'enter_vagina',
      'reproductive_tract',
      [0, 0.908, -0.079],
      0.019,
      0.27,
      zone('reproductive_tract').spawn,
    ),
    bone: 'hips',
    boneOffset: [0, -0.161, -0.018],
  },
);
for (const id of ['renal_vessels', 'nephron', 'urinary']) {
  d.omni['enterZone:' + id] = {
    renal_vessels: [
      'Follow the artery into a glomerular loop. At the filter, shrink to minimum size to simulate filtration.',
      'The ship phases across the barrier for teaching. Red cells and most albumin stay on the blood side.',
    ],
    nephron: [
      'This is the urinary space of Bowman’s capsule. Follow filtrate along a long-loop nephron.',
      'The proximal tubule reclaims water and solutes. The collecting duct adjusts water recovery under vasopressin.',
    ],
    urinary: [
      'Urine travels from papilla through calyces, pelvis and ureter. Look for the ureteric jets in the bladder.',
      'Stretch signals travel to the spinal cord. Pontine coordination lets the detrusor contract while the outlet relaxes.',
    ],
  }[id];
  d.classmate['enterZone:' + id] = [
    {
      renal_vessels: 'Blood in, water and small solutes across. My red cells stay on board.',
      nephron: 'My kidneys take back most of that water before it ever reaches the bladder.',
      urinary: 'See the two openings on the back wall? One from each ureter.',
    }[id],
  ];
  d.classmateUnaware['scanZone:' + id] = ['That was a strange little twinge.'];
  d.classmateUnaware['enterZone:' + id] = ['I think I’ll stretch for a minute.'];
}
function entry(id, zone, name, latin, fn, fact, line, system = 'urinary') {
  const e = a[id] ?? {};
  a[id] = {
    ...e,
    name,
    latin,
    system,
    zone,
    function: fn,
    funFact: fact,
    omniLines: [line, fact],
    minimapRegion: e.minimapRegion ?? 'abdomen',
    teleport: false,
  };
}
const data = `renal_segmental_artery|Segmental artery|Arteria segmentalis|Supplies one vascular segment of the kidney.|Neighbouring segments have limited collateral supply.|Follow this branch from the renal artery into the kidney.
interlobar_artery|Interlobar artery|Arteria interlobaris|Carries blood between adjacent medullary pyramids.|These arteries run through the renal columns.|Look for the turn at the base of the pyramid.
arcuate_artery|Arcuate artery|Arteria arcuata|Arches along the corticomedullary boundary.|Small cortical radiate arteries arise along the arch.|The curve marks the border between medulla and cortex.
cortical_radiate_artery|Cortical radiate artery|Arteria interlobularis|Distributes arterial blood into the cortex and gives off afferent arterioles.|Interlobular artery is another name for this branch.|We are heading into the cortex.
afferent_arteriole|Afferent arteriole|Arteriola glomerularis afferens|Delivers blood to a glomerular capillary tuft.|Changes in arteriolar tone help stabilize glomerular filtration.|This is the inlet to a glomerulus.
efferent_arteriole|Efferent arteriole|Arteriola glomerularis efferens|Drains the glomerulus toward a second capillary bed.|Juxtamedullary efferent arterioles give rise to the vasa recta.|Blood leaves here after some plasma water has been filtered.
glomerulus|Glomerular capillary tuft|Glomerulus|Filters plasma water and small solutes under pressure into the capsular space.|Glomerular capillaries lie between two arterioles.|Blood cells stay in the tuft. The filtrate enters Bowman’s space.
glomerular_filtration_barrier|Glomerular filtration barrier|Barriera filtrationis glomerularis|Fenestrated endothelium, glomerular basement membrane and podocyte slit diaphragms restrict passage of cells and large proteins.|The real slits are much narrower than the ship. The one-way crossing is a simulation.|Shrink fully to phase across. Red cells and most albumin stay in the blood.
podocytes|Podocytes|Podocyti|Wrap the capillaries with interlocking foot processes separated by filtration slits.|Slit diaphragms span the gaps between neighbouring foot processes.|These cells form the visceral layer of Bowman’s capsule.
bowman_capsule|Bowman’s capsule|Capsula glomeruli|Collects glomerular filtrate in the space between visceral and parietal layers.|A renal corpuscle consists of a glomerulus and its capsule.|This is the first space on the filtrate side.
urinary_pole|Urinary pole|Polus urinarius|Conducts filtrate from the capsule into the proximal tubule.|The vascular pole is where the arterioles enter and leave.|The tubule begins here.
proximal_convoluted_tubule|Proximal convoluted tubule|Pars convoluta tubuli proximalis|Reabsorbs most filtered sodium and water and normally almost all filtered glucose.|The brush border increases the area available for transport.|Look for the dense brush border.
proximal_straight_tubule|Proximal straight tubule|Pars recta tubuli proximalis|Continues reabsorption and secretion on the way to the thin limb.|This segment is also called the thick descending limb.|The proximal tubule straightens toward the medulla.
loop_of_henle_descending_thin|Thin descending limb|Pars descendens tenuis ansae nephroni|Water leaves permeable portions of this limb into the concentrated medullary interstitium.|Long loops extend deep into the medulla.|Follow the thin wall down toward the hairpin.
loop_of_henle_ascending_thin|Thin ascending limb|Pars ascendens tenuis ansae nephroni|Permits passive sodium chloride movement with little water permeability.|A thin ascending segment is characteristic of long loops.|The fluid is now moving back toward the cortex.
thick_ascending_limb|Thick ascending limb|Pars recta tubuli distalis|Reabsorbs salt through the NKCC2 cotransporter while remaining poorly permeable to water.|Salt transport here helps generate the medullary osmotic gradient.|This segment dilutes tubular fluid.
macula_densa|Macula densa|Macula densa|Senses tubular sodium chloride delivery near the vascular pole.|Its signals influence afferent arteriolar tone and renin release.|These closely spaced cells are a feedback sensor.
juxtaglomerular_apparatus|Juxtaglomerular apparatus|Apparatus juxtaglomerularis|Coordinates tubular feedback and renin secretion.|It includes macula densa, granular cells and extraglomerular mesangial cells.|The tubule returns near its own glomerulus here.
distal_convoluted_tubule|Distal convoluted tubule|Tubulus contortus distalis|Fine-tunes sodium chloride and calcium reabsorption.|Its brush border is much less prominent than in the proximal tubule.|Look for a smoother lumen after the ascending limb.
connecting_tubule|Connecting tubule|Tubulus reuniens|Connects the distal tubule to the collecting system and regulates electrolytes.|Multiple nephrons ultimately share collecting ducts.|This is the link to the collecting duct.
collecting_duct|Collecting duct|Ductus colligens|Controls final water recovery and helps regulate acid–base balance.|Vasopressin recruits aquaporin-2 channels to principal cell membranes.|Intercalated cells help regulate acid–base balance.
papillary_duct|Papillary duct|Ductus papillaris|Drains converging collecting ducts into a minor calyx.|These ducts open at the perforated area on the renal papilla.|Urine is about to leave the collecting ducts.
vasa_recta|Straight vessels|Vasa recta|Perfuse the medulla while limiting loss of its osmotic gradient.|Hairpin vessels act as countercurrent exchangers.|These vessels run beside the loop of Henle.
peritubular_capillaries|Peritubular capillaries|Capillaria peritubularia|Receive water and solutes reabsorbed from renal tubules.|They arise downstream of the glomerulus.|These small vessels return recovered substances to circulation.
renal_papilla|Renal papilla|Papilla renalis|Delivers urine from papillary ducts into a minor calyx.|The openings form the area cribrosa.|This is the tip of a medullary pyramid.
minor_calyx|Minor calyx|Calyx renalis minor|Collects urine around a renal papilla.|This model uses human calyces. Canids instead have a renal crest.|Follow the cup toward a major calyx.
major_calyx|Major calyx|Calyx renalis major|Channels urine from minor calyces into the renal pelvis.|Several small cups converge into a larger channel.|The next chamber is the renal pelvis.
ureteropelvic_junction|Ureteropelvic junction|Junctio ureteropelvica|Funnels urine from the renal pelvis into the ureter.|This transition is a common site of obstruction.|The funnel narrows here.
ureteric_orifice|Ureteric orifice|Ostium ureteris|Admits intermittent jets of urine into the bladder.|The oblique intramural course helps limit reflux during filling.|Two openings mark the upper corners of the trigone.
detrusor_muscle|Detrusor muscle|Musculus detrusor vesicae|Smooth muscle of the bladder wall contracts during voiding.|Parasympathetic pelvic nerves stimulate its contraction.|The dome shows the muscle layer beneath the lining.
internal_urethral_orifice|Internal urethral orifice|Ostium urethrae internum|Connects the bladder neck to the urethra.|It is the inferior vertex of the trigone.|This opening leads out of the bladder.
external_urethral_orifice|External urethral orifice|Ostium urethrae externum|Opens from the urethra into the vestibule.|In human female anatomy it lies anterior to the vaginal opening.|This is the end of the urinary route.`;
data.split('\n').forEach((row, i) => {
  const [id, ...v] = row.split('|');
  entry(
    id,
    i < 9 ? 'renal_vessels' : i < 24 ? 'nephron' : 'urinary',
    ...v,
    i < 7 || i === 22 || i === 23 ? 'circulatory' : 'urinary',
  );
});

for (const [id, fn, fact] of [
  [
    'renal_artery',
    'Carries blood through segmental, interlobar, arcuate and cortical radiate arteries to the afferent arterioles.',
    'Afferent and efferent resistance both influence glomerular capillary pressure.',
  ],
  [
    'renal_cortex',
    'Outer region containing renal corpuscles, convoluted tubules and medullary rays.',
    'The cortical labyrinth lies between medullary rays.',
  ],
  [
    'renal_medulla',
    'Contains tubular loops and collecting ducts that help concentrate urine.',
    'Human medullary pyramids end in papillae. Canid pyramids fuse into a renal crest.',
  ],
  [
    'renal_pelvis',
    'Receives urine from major calyces and funnels it into the ureter.',
    'Smooth muscle waves move urine onward even against gravity.',
  ],
  [
    'urethra',
    'Conducts urine from bladder to vestibule. Female continence involves bladder-neck smooth muscle, the striated urethral sphincter and pelvic support.',
    'There is no separate ring equivalent to the male internal urethral sphincter.',
  ],
  [
    'left_kidney',
    'Filters plasma and regulates water, electrolytes and acid–base balance.',
    'This human-reference kidney lies higher than its right partner. In canids the right kidney is generally more cranial.',
  ],
  [
    'right_kidney',
    'Filters plasma, regulates extracellular fluid and participates in endocrine signalling.',
    'The liver displaces the right kidney slightly downward in this human layout.',
  ],
]) {
  const v = a[id];
  Object.assign(v, { function: fn, funFact: fact, omniLines: [fn, fact] });
}
a.urethra.lindaLines = [
  'That muscle works with the tissues supporting the urethra to keep the outlet closed.',
];
a.glomerular_filtration_barrier.needsReview = true;
delete a.ureteropelvic_junction.needsReview;
write(folder + 'classmate', c);
write(folder + 'anatomy', a);
write(folder + 'dialogue', d);
write('assets-src/zones/zones_config', z);
