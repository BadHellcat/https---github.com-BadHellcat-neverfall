export const CELL_MM = 300

// English plural: the first form for exactly 1, the last form otherwise (the middle form is kept for API compatibility).
export function plural(n, [one, , many]) {
  return Math.abs(n) === 1 ? one : many
}

export const fmt = (n) => Number(n).toLocaleString('en-US')

export const kinds = [
  {
    id: 'caravan',
    title: 'Caravan',
    text: 'Outside and inside: storage chest, awning, kitchen, drawers and a table in the cabin',
  },
  {
    id: 'storage',
    title: 'Storage system',
    text: 'A rack or wall of drawers, shelves and panels — for the garage, car, kitchen or nursery',
  },
  {
    id: 'case',
    title: 'Case or flight case',
    text: 'For your equipment, tools or instruments, with a soft shaped foam insert',
  },
  {
    id: 'custom',
    title: 'Other product',
    text: 'Describe your idea in your own words — we will design and build it to size',
  },
]

/* storage system */

export const limits = { cols: [1, 6], rows: [1, 4] }

export const modules = {
  drawer: { title: 'Pull-out drawer', hint: 'For tools, cookware, small items', w: 1, h: 1 },
  deep: { title: 'Deep drawer', hint: 'For large items', w: 1, h: 2 },
  shelf: { title: 'Open shelf', hint: 'Everything in view and within reach', w: 1, h: 1 },
  molle: { title: 'Slotted panel', hint: 'MOLLE: attach bags, pouches, holders', w: 1, h: 1, product: 'molle' },
  hooks: { title: 'Hooks', hint: 'Magnetic, no drilling', w: 1, h: 1, product: 'hooks' },
  case: { title: 'Case with foam insert', hint: 'Soft pockets for every item', w: 1, h: 1, product: 'lozhement' },
  bin: { title: 'Basket', hint: 'For toys, textiles, consumables', w: 1, h: 1 },
  cabinet: { title: 'Cabinet with a door', hint: 'Closed storage', w: 1, h: 2 },
  table: { title: 'Fold-down table', hint: 'Magnetic tabletop', w: 2, h: 1, product: 'table' },
}

export const mounts = [
  { id: 'wall', title: 'On the wall' },
  { id: 'floor', title: 'On legs' },
  { id: 'car', title: 'In the trunk' },
]

export const finishes = [
  { id: 'steel', title: 'Steel', swatch: '#e6e9f1', ink: '#4157a3' },
  { id: 'black', title: 'Black', swatch: '#2a2f42', ink: '#ffffff' },
  { id: 'white', title: 'White', swatch: '#ffffff', ink: '#4157a3' },
  { id: 'blue', title: 'Blue', swatch: '#4157a3', ink: '#ffffff' },
]

export const templates = [
  {
    id: 'garage',
    title: 'Garage',
    cols: 4,
    rows: 3,
    mount: 'wall',
    finish: 'steel',
    items: [
      ['molle', 0, 0], ['molle', 1, 0], ['hooks', 2, 0], ['shelf', 3, 0],
      ['case', 0, 1], ['drawer', 1, 1], ['drawer', 2, 1], ['deep', 3, 1],
      ['drawer', 0, 2], ['drawer', 1, 2], ['drawer', 2, 2],
    ],
  },
  {
    id: 'car',
    title: 'Trunk',
    cols: 3,
    rows: 2,
    mount: 'car',
    finish: 'black',
    items: [['table', 0, 0], ['case', 2, 0], ['drawer', 0, 1], ['drawer', 1, 1], ['drawer', 2, 1]],
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    cols: 5,
    rows: 2,
    mount: 'floor',
    finish: 'white',
    items: [
      ['hooks', 0, 0], ['shelf', 1, 0], ['shelf', 2, 0], ['molle', 3, 0], ['cabinet', 4, 0],
      ['drawer', 0, 1], ['drawer', 1, 1], ['drawer', 2, 1], ['drawer', 3, 1],
    ],
  },
  {
    id: 'kids',
    title: 'Nursery',
    cols: 4,
    rows: 3,
    mount: 'floor',
    finish: 'blue',
    items: [
      ['hooks', 0, 0], ['shelf', 1, 0], ['shelf', 2, 0], ['hooks', 3, 0],
      ['bin', 0, 1], ['shelf', 1, 1], ['cabinet', 2, 1], ['bin', 3, 1],
      ['bin', 0, 2], ['bin', 1, 2], ['bin', 3, 2],
    ],
  },
]

/* caravan salon */

export const caravanLayouts = [
  {
    id: 'expedition',
    title: 'Expedition',
    state: { awning: true, drawers: 4, molle: 2, table: true, boxes: 2, rack: true, spare: true, ladder: true, hooks: true, inKitchen: true, inDrawers: 6, inMolle: true, inLockers: 3, inTable: true, inBed: 2, inSofa: 2, inCases: true },
  },
  {
    id: 'camp',
    title: 'Camping',
    state: { awning: true, drawers: 2, molle: 1, table: true, boxes: 0, rack: false, spare: false, ladder: false, hooks: true, inKitchen: true, inDrawers: 4, inMolle: false, inLockers: 1, inTable: true, inBed: 2, inSofa: 0, inCases: false },
  },
  {
    id: 'cargo',
    title: 'Luggage',
    state: { awning: false, drawers: 4, molle: 1, table: false, boxes: 3, rack: true, spare: true, ladder: true, hooks: false, inKitchen: false, inDrawers: 0, inMolle: true, inLockers: 2, inTable: false, inBed: 2, inSofa: 2, inCases: true },
  },
]

export const caravanModules = [
  { id: 'awning', title: 'Awning', hint: 'Canopy over the side, posts and string lights', key: 'awning', where: 'out' },
  { id: 'drawers', title: 'Pull-out storage chest', hint: 'Drawers on the side that slide outward', key: 'drawers', max: 4, unit: ['drawer', 'drawers', 'drawers'], where: 'out' },
  { id: 'molle', title: 'MOLLE panels', hint: 'On the side: bags, knives, mounts', key: 'molle', max: 2, unit: ['panel', 'panels', 'panels'], product: 'molle', where: 'out' },
  { id: 'table', title: 'Magnetic table', hint: 'Folds down from the side', key: 'table', product: 'table', where: 'out' },
  { id: 'boxes', title: 'Roof boxes', hint: 'Hard boxes on the roof rack', key: 'boxes', max: 3, unit: ['box', 'boxes', 'boxes'], where: 'out' },
  { id: 'rack', title: 'Roof rack', hint: 'Crossbars, jerry cans and a shovel', key: 'rack', where: 'out' },
  { id: 'spare', title: 'Spare wheel', hint: 'Mount at the rear', key: 'spare', where: 'out' },
  { id: 'ladder', title: 'Ladder', hint: 'On the rear wall, up to the roof', key: 'ladder', where: 'out' },
  { id: 'hooks', title: 'Magnetic hooks', hint: 'At the rear, no drilling', key: 'hooks', product: 'hooks', where: 'out' },
  { id: 'inKitchen', title: 'Kitchen unit', hint: 'Cabinet, stove, sink and fridge', key: 'inKitchen', where: 'in' },
  { id: 'inDrawers', title: 'Kitchen drawers', hint: 'Slide out under the countertop', key: 'inDrawers', max: 6, needs: 'inKitchen', unit: ['drawer', 'drawers', 'drawers'], where: 'in' },
  { id: 'inMolle', title: 'MOLLE in the cabin', hint: 'Panel on the far wall', key: 'inMolle', product: 'molle', where: 'in' },
  { id: 'inLockers', title: 'Wall lockers', hint: 'Above the windows, door folds up', key: 'inLockers', max: 3, unit: ['locker', 'lockers', 'lockers'], where: 'in' },
  { id: 'inTable', title: 'Cabin table', hint: 'Between the sofas', key: 'inTable', where: 'in' },
  { id: 'inBed', title: 'Drawers under the bed', hint: 'Two deep drawers at the rear', key: 'inBed', max: 2, unit: ['drawer', 'drawers', 'drawers'], where: 'in' },
  { id: 'inSofa', title: 'Sofa drawers', hint: 'Under the side seat by the entrance', key: 'inSofa', max: 2, unit: ['drawer', 'drawers', 'drawers'], where: 'in' },
  { id: 'inCases', title: 'Cases', hint: 'A stack on the front sofa', key: 'inCases', product: 'lozhement', where: 'in' },
]

/* case */

export const caseTypes = [
  { id: 'plastic', title: 'Plastic case', text: 'Light and moisture-proof — for travel and filming' },
  { id: 'alu', title: 'Aluminium flight case', text: 'Rigid body for heavy and expensive equipment' },
  { id: 'insert', title: 'Foam insert only', text: 'We will cut a soft insert for your existing case or box' },
]

export const caseContents = [
  { id: 'camera', title: 'Camera and lenses' },
  { id: 'drone', title: 'Drone' },
  { id: 'tools', title: 'Tools' },
  { id: 'devices', title: 'Instruments and sensors' },
  { id: 'laptop', title: 'Laptop and electronics' },
  { id: 'other', title: 'Other' },
]

export const caseSizes = [
  { id: 's', title: 'Small', dims: [400, 300, 150] },
  { id: 'm', title: 'Medium', dims: [550, 420, 200] },
  { id: 'l', title: 'Large', dims: [800, 500, 300] },
]

export const foams = [
  { id: 'black', title: 'Black', color: '#30354a', cut: '#0f121c', edge: 'rgba(255, 255, 255, 0.5)' },
  { id: 'grey', title: 'Grey', color: '#a9b0c2', cut: '#6a7187', edge: '#3f4559' },
  { id: 'blue', title: 'Blue', color: '#4f66b5', cut: '#25346b', edge: 'rgba(255, 255, 255, 0.55)' },
  { id: 'duo', title: 'Two-tone', color: '#30354a', cut: '#e2a93b', edge: '#fff1cf', accent: '#e2a93b', hint: 'You can see at a glance what is missing' },
]

export const caseOptions = [
  { id: 'wheels', title: 'Wheels and telescopic handle' },
  { id: 'lock', title: 'Key locks' },
  { id: 'logo', title: 'Logo or lettering' },
  { id: 'strap', title: 'Shoulder strap' },
]

/* custom */

export const customPlaces = ['Home', 'Garage', 'Vehicle', 'Expedition', 'Business', 'Other']

export const materials = [
  'Stainless steel',
  'Aluminium',
  'Painted steel',
  'Plywood or wood',
  'EVA and soft materials',
  'Not sure — please advise',
]

export const deadlines = ['Not urgent', 'Within a month', 'Urgent']

export const ideas = [
  'Box for a generator',
  'Rack for SUP boards',
  'Boat organiser',
  'Car roof box',
]
