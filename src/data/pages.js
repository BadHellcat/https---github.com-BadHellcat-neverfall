export const directions = [
  {
    id: 'storage',
    title: 'Storage systems',
    text: 'Walls, racks and modules for the garage, kitchen, warehouse and kids\' room',
    image: '/media/cat-storage.webp',
  },
  {
    id: 'cases',
    title: 'Cases and flight cases',
    text: 'Protection for equipment and tools, EVA foam inserts cut for your set-up',
    image: '/media/cat-cases.webp',
  },
  {
    id: 'expedition',
    title: 'Expedition equipment',
    text: 'Gear is secured, nothing rattles, and it unfolds in minutes',
    image: '/media/cat-expedition.webp',
  },
  {
    id: 'autokitchen',
    title: 'Car kitchens',
    text: 'Pull-out modules with cookware, a stove and a fridge, built to fit your trunk',
    image: '/media/cat-autokitchen.webp',
  },
  {
    id: 'camping',
    title: 'Camping',
    text: 'Furniture and accessories that make time outdoors comfortable',
    image: '/media/cat-camping.webp',
  },
  {
    id: 'cinema',
    title: 'Solutions for the film industry',
    text: 'Cases and mobile solutions for film equipment and film sets',
    image: '/media/use-cinema.webp',
  },
]

export const productTags = {
  lozhement: ['cases', 'cinema'],
  kovrik: ['camping', 'expedition'],
  table: ['autokitchen', 'camping', 'expedition'],
  molle: ['storage', 'expedition'],
  hooks: ['storage'],
  fire: ['partner'],
}

export const catalogFilters = [
  { id: 'all', title: 'All' },
  ...directions.map((d) => ({ id: d.id, title: d.title })),
  { id: 'partner', title: 'Partners' },
]

export const marquee = ['Made to your size', 'Stainless steel', 'EVA foam inserts', 'One standard', 'In-house production', 'Shipping available']

export const aboutStats = [
  { value: 20, suffix: '+', label: 'years of combined experience' },
  { value: 2, suffix: '', label: 'production teams' },
  { value: 6, suffix: '', label: 'stages of the full cycle' },
  { value: 1, suffix: ' year', label: 'warranty on all products' },
]

export const cycleNotes = {
  Design: 'Measuring, 3D model, load calculation',
  Prototyping: 'Trial sample and fitting',
  Manufacturing: 'Laser, bending, welding, painting',
  Testing: 'Checked in real conditions',
  Tuning: 'Adjusted to your space',
  Support: 'Service, spare parts, add-ons',
}

export const directionImages = {
  'Home and space': '/media/use-kitchen.webp',
  Mobility: '/media/use-car.webp',
  Expeditions: '/media/use-expedition.webp',
  'Equipment protection': '/media/use-cases.webp',
}

export const nextSteps = [
  { title: 'We call you back', text: 'Within a working day we clarify the task and dimensions' },
  { title: 'We prepare a project', text: 'We take measurements or build a 3D model and give you a price' },
  { title: 'We build it', text: 'We manufacture, deliver and, if needed, install it' },
]

// Map embed URL (e.g. a Google Maps or OpenStreetMap embed). Left empty on purpose: add your own map embed here.
export const mapWidget = ''
