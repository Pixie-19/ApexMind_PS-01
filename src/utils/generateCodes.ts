/**
 * Utility functions to auto-generate GSTIN and HSN codes
 */

/**
 * Generate a realistic GSTIN (15-digit Goods and Services Tax Identification Number)
 * Format: SS AAPAP0000A1Z5 (2-state + 10-PAN + 1-entity + 1-check + 1-digit)
 */
export function generateGSTIN(partyName?: string): string {
  // Common Indian state codes (2 digits)
  const stateCodes = [
    '27', // Delhi
    '06', // Haryana
    '09', // Karnataka
    '08', // Gujarat
    '19', // Maharashtra
    '33', // Tamil Nadu
    '32', // Uttar Pradesh
    '21', // Punjab
    '20', // Odisha
    '10', // West Bengal
  ];

  const randomState = stateCodes[Math.floor(Math.random() * stateCodes.length)];

  // Generate 10-digit PAN-like number (AABBU format variations)
  const pan = generatePAN();

  // Entity code (usually 1 for main entity)
  const entityCode = '1';

  // Random digit
  const randomDigit = Math.floor(Math.random() * 10);

  // Simple check digit calculation (in real GSTIN it's complex, this is simplified)
  const checkDigit = ((parseInt(randomState + pan.replace(/[A-Z]/g, '0') + entityCode + randomDigit) * 10) % 10).toString();

  return `${randomState}${pan}${entityCode}${randomDigit}${checkDigit}`;
}

/**
 * Generate a PAN-like 10-character string for GSTIN
 */
function generatePAN(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let pan = '';

  // First 5 chars: letters (industry + name prefix)
  for (let i = 0; i < 5; i++) {
    pan += chars[Math.floor(Math.random() * chars.length)];
  }

  // Next 4 chars: digits (year + serial)
  for (let i = 0; i < 4; i++) {
    pan += Math.floor(Math.random() * 10);
  }

  // Last char: letter
  pan += chars[Math.floor(Math.random() * chars.length)];

  return pan;
}

/**
 * Generate HSN Code based on item description
 * HSN codes are 4-6 digit codes for product categories
 */
export function generateHSNCode(itemDescription?: string): string {
  const description = (itemDescription || '').toLowerCase();

  // Map common items to HSN codes - expanded with more products
  const hsnMap: Record<string, string> = {
    // Electronics & Machinery
    laptop: '8471',
    computer: '8471',
    phone: '8517',
    iphone: '8517',
    tablet: '8471',
    monitor: '8528',
    printer: '8443',
    scanner: '8443',
    mouse: '8471',
    keyboard: '8471',
    charger: '8504',
    cable: '8544',

    // Food & Beverages - Common Products
    chocolate: '1704',
    kitkat: '1704',
    candy: '1704',
    biscuit: '1905',
    cookie: '1905',
    juice: '2009',
    beverage: '2009',
    coffee: '0901',
    tea: '0902',
    milk: '0401',
    yogurt: '0403',
    cheese: '0406',
    butter: '0405',
    bread: '1905',
    cake: '1905',
    oil: '1515',
    ghee: '1512',
    rice: '1006',
    wheat: '1001',
    sugar: '1701',
    salt: '2501',
    spice: '0910',
    potato: '0701',
    vegetable: '0701',
    tomato: '0702',
    onion: '0703',
    garlic: '0703',
    fruit: '0801',
    apple: '0801',
    banana: '0803',
    orange: '0805',
    nuts: '0801',
    almond: '0801',
    cashew: '0801',

    // Clothing & Textiles
    shirt: '6205',
    pants: '6203',
    dress: '6204',
    jacket: '6211',
    shoes: '6403',
    socks: '6115',
    underwear: '6108',
    sweater: '6110',
    cloth: '6204',
    fabric: '5408',

    // Books & Stationery
    book: '4901',
    notebook: '4820',
    pen: '9608',
    pencil: '9609',
    paper: '4802',
    envelope: '4819',
    stationery: '4820',
    marker: '9609',

    // Office Equipment
    desk: '9403',
    chair: '9401',
    cabinet: '9403',
    table: '9403',

    // Tools & Hardware
    hammer: '8205',
    screwdriver: '8205',
    wrench: '8207',
    nail: '7308',
    screw: '7318',
    bolt: '7318',
    tool: '8205',

    // Furniture
    sofa: '9401',
    bed: '9402',
    wardrobe: '9403',
    lamp: '9405',
    furniture: '9401',

    // Toys & Games
    toy: '9503',
    game: '9504',
    puzzle: '9503',
    doll: '9503',

    // Home & Kitchen
    fork: '8211',
    spoon: '8211',
    knife: '8211',
    plate: '6912',
    bowl: '6912',
    cup: '7013',
    glass: '7007',
    pot: '7310',
    pan: '7210',
    utensil: '8211',

    // Services (if mentioned as items)
    service: '9999',
    consultation: '9999',
    repair: '9999',
    maintenance: '9999',
    installation: '9999',
  };

  // Check for exact or partial match
  for (const [key, hsnCode] of Object.entries(hsnMap)) {
    if (description.includes(key)) {
      return hsnCode;
    }
  }

  // Check for specific patterns
  if (description.includes('electronic') || description.includes('digital')) {
    return '8471';
  }
  if (description.includes('food') || description.includes('drink')) {
    return '2106';
  }
  if (description.includes('cloth') || description.includes('fabric')) {
    return '6204';
  }
  if (description.includes('metal')) {
    return '7308';
  }
  if (description.includes('plastic')) {
    return '3916';
  }
  if (description.includes('rubber')) {
    return '4005';
  }
  if (description.includes('wood')) {
    return '4401';
  }
  if (description.includes('ceramic') || description.includes('pottery')) {
    return '6910';
  }
  if (description.includes('glass')) {
    return '7007';
  }

  // Default HSN code for general goods
  return '9999';
}

/**
 * Generate multiple HSN codes for a list of items
 */
export function generateHSNCodesForItems(
  items: Array<{ description?: string }>
): string[] {
  return items.map((item) => generateHSNCode(item.description));
}
