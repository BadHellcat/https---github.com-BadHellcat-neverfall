export const contacts = {
  // TODO: replace the placeholders below with your real contact details.
  phones: [
    { label: '[Your phone number]', href: '#contact-form' },
  ],
  email: '[your-email@example.com]',
  address: '[Your showroom address]',
  hours: 'Mon–Sat, 9:00–20:00',
  dayOff: 'Sunday — closed',
  // IANA time zone used for the "open now" indicator, e.g. 'Europe/London'. TODO: set your own.
  timeZone: 'UTC',
  // Link to your map (Google Maps, OpenStreetMap, etc.). Leave empty to hide the map links.
  map: '',
  // Add your own links (Telegram, Instagram, etc.); entries with an empty href are shown as plain text.
  social: [
    { label: 'Telegram', href: '' },
    { label: 'Instagram', href: 'https://www.instagram.com/hex_camp' },
  ].filter((s) => s.href),
  // Contact QR code image (the original image was removed because it pointed to the old contact details).
  qr: '',
}

export const hero = {
  tagline: 'Build your ideas',
  lede: 'Modular storage systems, expedition gear and camping solutions. Made to your size and shipped to you.',
}

export const chapters = [
  {
    id: 'road',
    focus: 'car',
    index: '01',
    kicker: 'Vehicle',
    title: 'Your order on the road',
    text: 'Car kitchens and storage systems for your vehicle. Pull-out modules with cookware, a stove and a fridge are built to fit your trunk.',
    image: '/media/use-car.webp',
    products: ['table', 'lozhement'],
  },
  {
    id: 'garage',
    focus: 'wall',
    index: '02',
    kicker: 'Garage and workshop',
    title: 'Tools always within reach',
    text: 'Garage storage systems: stainless-steel MOLLE panels, drill-free magnetic hooks and drawers with foam inserts for every wrench.',
    image: '/media/use-garage.webp',
    products: ['molle', 'hooks'],
  },
  {
    id: 'expedition',
    focus: 'camp',
    index: '03',
    kicker: 'Expeditions and camping',
    title: 'The expedition starts in the garage',
    text: 'Expedition equipment, camping furniture and accessories. Everything is secured, nothing rattles, and it unfolds in minutes.',
    image: '/media/use-expedition.webp',
    products: ['kovrik', 'table'],
  },
  {
    id: 'cases',
    focus: 'rack',
    index: '04',
    kicker: 'Cases and flight cases',
    title: 'Equipment protection proven in film production',
    text: 'Cases for equipment, tools, instruments and specialist gear. EVA foam inserts precisely cut for your set-up.',
    image: '/media/use-cases.webp',
    products: ['lozhement'],
  },
  {
    id: 'kitchen',
    focus: 'kitchen',
    index: '05',
    kicker: 'Home',
    title: 'A kitchen without the clutter',
    text: 'Kitchen storage systems built on the same standard as in the car. Modules can be added gradually.',
    image: '/media/use-kitchen.webp',
    products: ['hooks'],
  },
  {
    id: 'kids',
    focus: 'kids',
    index: '06',
    kicker: "Kids' room",
    title: 'From the nursery to the expedition',
    text: "Storage systems for a child's room: the cells grow with your child. Our systems work at home, in vehicles, at camp and on film sets.",
    image: '/media/use-kids.webp',
    products: [],
  },
]

export const products = {
  lozhement: {
    slug: 'eva-foam-insert',
    badge: 'Foam insert',
    title: 'Foam insert for your equipment',
    lede: 'Precise cutting, custom sizes',
    text: 'Made to measure for cameras, optics, tools and specialist equipment. We will measure for free and suggest a configuration for your gear.',
    price: 'Price on request',
    image: '/media/p-lozhement.jpg',
    specs: [
      ['Material', 'EVA'],
      ['Insert', 'Cut for your set-up'],
      ['Production time', '14–21 working days'],
    ],
    features: ['Custom-made insert', '1-year warranty'],
  },
  kovrik: {
    slug: 'seat-pad-cushion',
    badge: 'Seat pad',
    title: 'Seat pad cushion',
    lede: 'Waterproof, light and soft',
    text: 'A universal, waterproof, light and soft cushion-mat makes an expedition as comfortable as possible in any weather, keeps you warm and keeps your spirits up. Treat yourself and surprise your friends with a colourful print.',
    price: 'Price on request',
    image: '/media/p-kovrik.jpeg',
    specs: [
      ['Thickness', '20 mm'],
      ['Width', '360 mm'],
      ['Length', '460 mm'],
      ['Weight', '240 g'],
    ],
    features: [
      'Water-repellent material',
      'Removable cover (washable)',
      'Rolls up',
      'Latex foam filling',
      'Bright print of your choice',
    ],
  },
  fire: {
    slug: 'robotic-fire-suppression-system',
    badge: 'Partner',
    title: 'Robotic fire suppression system',
    lede: 'Targeted extinguishing without human involvement',
    text: 'An automated system based on controllable fire monitors that detects the source of a fire, calculates its coordinates and delivers the extinguishing agent precisely. Works in automatic, remote or manual mode. Reliable protection for warehouses, industrial sites and public buildings.',
    note: "This is our partner's product. It is more advantageous through us: we offer a personal discount and take care of the order for you.",
    price: 'Price on request',
    image: '/media/p-fire.webp',
    specs: [],
    features: ['Fast response', 'Prompt, targeted extinguishing', 'Minimised damage', 'Informative', 'Cost-effective'],
  },
  table: {
    slug: 'magnetic-table',
    badge: 'Table',
    title: 'Magnetic table',
    lede: 'A camping table for your vehicle',
    text: 'A compact magnetic camping table for your vehicle. Hanging tabletop with MOLLE perforation for attaching accessories. Folding design. The ideal solution for cooking and coffee breaks in the outdoors.',
    price: 'Price on request',
    image: '/media/p-table.webp',
    specs: [
      ['Length', '475 mm'],
      ['Width', '275 mm'],
      ['Height (without magnets)', '30 mm'],
      ['Material', 'Stainless steel'],
      ['Metal thickness', '2 mm'],
      ['Magnets', 'Ø43×6 mm'],
      ['Weight', '2.4 kg'],
    ],
    features: ['Stainless steel', 'Quick installation (magnets)', 'Folding design', 'MOLLE panel'],
  },
  molle: {
    slug: 'molle-panel',
    badge: 'MOLLE',
    title: 'MOLLE panel',
    lede: 'A modular platform for gear',
    text: 'A universal modular platform for organising space and mounting gear. Made of stainless steel. Overlanding, car camping, fishing, hunting, garage, workshop — anywhere you need quick access to your equipment.',
    price: 'Price on request',
    image: '/media/p-molle.webp',
    specs: [
      ['Length', '475 mm'],
      ['Width', '287 mm'],
      ['Height (to the ribs)', '10 mm'],
      ['Material', 'Stainless steel'],
      ['Metal thickness', '2 mm'],
      ['Weight', '1.4 kg'],
    ],
    features: ['MOLLE standard', 'Reinforced construction', 'Convenient shape', 'Stainless steel'],
  },
  hooks: {
    slug: 'magnetic-hooks',
    badge: 'Hooks',
    title: 'Magnetic hooks',
    lede: 'No drilling, no damage to surfaces',
    text: 'A universal solution for organising space without drilling walls. Warehouse, garage, workshop, vehicle, kitchen — anywhere you need quick access to your things without installation.',
    price: 'Price on request',
    image: '/media/p-hooks.webp',
    specs: [
      ['Length (without magnets)', '51 mm'],
      ['Material', 'Stainless steel'],
      ['Metal thickness', '2 mm'],
      ['Magnets', 'Ø31×6 mm'],
      ['Weight (single)', '39 g'],
      ['Weight (double)', '47 g'],
    ],
    features: ['Secure magnetic mounting', 'Surface protection', 'Stainless steel', 'Compact and strong', 'Wide range of uses'],
  },
}

export const productOrder = ['lozhement', 'kovrik', 'table', 'molle', 'hooks', 'fire']

export const categories = [
  { id: 'storage', title: 'Storage systems', image: '/media/cat-storage.webp' },
  { id: 'cases', title: 'Cases and flight cases', image: '/media/cat-cases.webp' },
  { id: 'expedition', title: 'Expedition equipment', image: '/media/cat-expedition.webp' },
  { id: 'autokitchen', title: 'Car kitchens', image: '/media/cat-autokitchen.webp' },
  { id: 'camping', title: 'Camping', image: '/media/cat-camping.webp' },
  { id: 'cinema', title: 'Solutions for the film industry', image: '/media/p-lozhement.jpg' },
]

export const uses = [
  { title: 'Car kitchens and vehicle storage systems', image: '/media/use-car.webp' },
  { title: 'Garage storage systems', image: '/media/use-garage.webp' },
  { title: 'Expedition equipment', image: '/media/use-expedition.webp' },
  { title: 'Cases and flight cases', image: '/media/use-cases.webp' },
  { title: 'Kitchen storage systems', image: '/media/use-kitchen.webp' },
  { title: 'Camping furniture', image: '/media/use-camp-furniture.webp' },
  { title: 'Camping accessories', image: '/media/use-camp-accessories.webp' },
  { title: 'Warehouse storage systems', image: '/media/use-warehouse.webp' },
  { title: "Kids' room storage systems", image: '/media/use-kids.webp' },
  { title: 'Mobile solutions for film equipment', image: '/media/use-cinema.webp' },
]

export const steps = [
  { title: 'Design', tag: 'Measuring · 3D', text: 'We discuss your needs, take measurements and build a 3D model. We calculate loads and ergonomics.', image: '/media/step-1.png' },
  { title: 'Made to size', tag: 'In-house production', text: 'We cut, bend and weld exactly to your dimensions. We inspect every seam and coating.', image: '/media/step-2.png' },
  { title: 'Delivery', tag: 'Shipping', text: 'We ship in secure packaging. You get a tracking number and the parcel is insured.', image: '/media/step-3.png' },
  { title: 'Assembly and installation', tag: 'Easy assembly', text: 'We install on site, or you assemble it yourself following the instructions — your choice.', image: '/media/step-4.png' },
]

export const production = {
  tools: ['Laser', 'Bending', 'Milling'],
  caption: 'From cutting to assembly — HEX production, [Your city]',
}

export const advantages = [
  { title: 'In-house production', text: 'Laser cutting, bending and a powder-coating booth — no subcontractors and no markups' },
  { title: 'Engineering support', text: 'Our designer checks every project for loads and ergonomics' },
  { title: 'Warranty and service', text: '1-year warranty, spare parts and add-ons at any time' },
  { title: 'Wholesale and B2B', text: 'We equip car service centres, warehouses and rental fleets turnkey' },
]

export const about = {
  lede: 'A union of two production teams with more than 20 years of combined experience in developing and manufacturing professional equipment and storage systems.',
  story: [
    'We have behind us hikes, expeditions, travel and outdoor recreation with all kinds of gear. We know how quickly the romance wears off in daily life: nowhere to put things, equipment rattling around, and kit lying dead weight for months. In production it is the same: tools and fixtures must be at hand.',
    'The result is a new brand of modular storage systems and camping solutions, HEXSPACE, created for those who value order, reliability and flawless performance in any conditions.',
  ],
  stat: { value: 20, suffix: '+', label: 'years of combined experience of two production teams' },
  origin: {
    title: 'CineBOX and FilmCase',
    text: 'Film equipment and specialised cases for top rental companies and state TV channels',
  },
  method: {
    title: 'Full cycle',
    text: 'Design, prototyping, manufacturing, testing, tuning and support',
  },
  critical: 'Our equipment has been used in projects of the highest responsibility: from filming in extreme locations to delivering equipment into space.',
  cycle: ['Design', 'Prototyping', 'Manufacturing', 'Testing', 'Tuning', 'Support'],
  directions: [
    { title: 'Home and space', text: 'Apartment, workshop, garage and warehouse' },
    { title: 'Mobility', text: 'Vehicles and mobile kitchens' },
    { title: 'Expeditions', text: 'Camping, expeditions and outdoor recreation' },
    { title: 'Equipment protection', text: 'Cases for equipment, tools, instruments and specialist gear' },
  ],
  quote: 'The harder the task, the more interesting and well thought-out the solution should be.',
  mission: 'To create systems that are on a par with the best in the world',
  missionText: 'They withstand harsh operating conditions and let you focus on what matters — your work, project, journey or life. HEXSPACE — engineering quality proven in real projects and ready for any of your tasks.',
  showroom: 'Showroom. Visits by appointment. We will show you samples and go through your task on the spot.',
}

export const faq = [
  {
    q: 'How long does made-to-size production take?',
    a: 'It all depends on the specific task. Ready-made items from stock ship in 1–2 days. If a custom design for your project is needed, we discuss the timing personally: we take into account the construction, materials, finish and current workload.',
  },
  {
    q: 'Can I add modules later?',
    a: 'Yes. The HEX principle is versatility: all modules are built on a single standard and are fully compatible. You can start with one cell and grow the system gradually, adding exactly what you need at any given moment.',
  },
  {
    q: 'Do you deliver to my city?',
    a: 'Yes, we ship to most locations — and even further if needed. Delivery times and costs are calculated individually. You choose the carrier — the main thing is that it operates in [your city].',
  },
  {
    q: 'Is on-site installation available?',
    a: 'Yes. On-site installation is possible in cities where we have a presence. If not, we send instructions and video materials. A video consultation is available if needed.',
  },
]

export const service = [
  {
    id: 'delivery',
    title: 'Delivery',
    lede: 'We deliver to your location. The method and cost depend on the size of the order and the region — we state the exact amount when the order is placed.',
    blocks: [
      {
        title: '[Your city] and surrounding area',
        items: ['Our own delivery within 1–3 days after the order is ready', 'Carrying up to your floor — by agreement'],
      },
      {
        title: 'Other regions',
        items: ['By freight carriers of your choice', 'To the carrier terminal or to your door — your choice', 'Typically 3–20 days depending on the region'],
      },
    ],
    flow: [
      ['Request and quote', 'You place an order and the manager calculates delivery for your address and the order size.'],
      ['Dispatch', 'We hand it over to our local delivery or to a freight carrier.'],
      ['Receipt', 'We bring it to your address or to a pickup point. You inspect and accept the order.'],
    ],
    note: 'The manager confirms exact delivery times and costs when the order is placed. Pickup from our warehouse in [your city] is by prior appointment.',
  },
  {
    id: 'payment',
    title: 'Payment',
    lede: 'We accept payment in a convenient way — for private customers and companies. We work under a contract and provide the full set of documents.',
    blocks: [
      {
        title: 'Private customers',
        items: ['Online by card on the website or via a payment link', 'Cash to the courier or on pickup', 'For made-to-size items — prepayment, with the balance on receipt'],
      },
      {
        title: 'Companies',
        items: ['Bank transfer against an invoice', 'Work under a supply contract', 'Invoice, delivery note and all accompanying documents'],
      },
    ],
    note: 'The manager confirms the final price, including delivery and configuration, before payment.',
  },
  {
    id: 'warranty',
    title: 'Warranty',
    lede: '1-year warranty on all products. We manufacture on our own equipment and stand behind the quality. The warranty covers the main structural elements.',
    blocks: [
      {
        title: 'What is covered',
        items: ['Corrosion under normal use', 'Powder-coating defects', 'Weld defects', 'Hardware failure not caused by the user'],
      },
      {
        title: 'What is not covered',
        items: ['Violation of installation and operating rules', 'Exceeding the stated load on a shelf or platform', 'Mechanical damage after the order was received'],
      },
    ],
    note: 'Write to us by email or through the form, attach a photo of the defect and the order number — we will reply within one working day. Custom-sized products cannot be returned or exchanged, except in cases of manufacturing defects.',
  },
]
