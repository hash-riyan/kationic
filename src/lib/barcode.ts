/**
 * Kationic Barcode Utility
 * Supports EAN-13 auto-generation, checksum calculation, and vector SVG barcode rendering.
 */

/**
 * Calculates EAN-13 Check Digit based on GS1 algorithm
 * @param digits12 First 12 digits of barcode
 */
export function calculateEan13Checksum(digits12: string): number {
  const clean = digits12.replace(/\D/g, '').slice(0, 12);
  if (clean.length < 12) return 0;

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(clean[i], 10);
    sum += i % 2 === 0 ? digit : digit * 3;
  }

  const remainder = sum % 10;
  return remainder === 0 ? 0 : 10 - remainder;
}

/**
 * Generates a valid 13-digit EAN-13 barcode with country code (896 = Pakistan)
 */
export function generateRandomEan13(prefix = '8964'): string {
  // 896 = Pakistan GS1 prefix, followed by random merchant/product digits
  const randomDigitsNeeded = 12 - prefix.length;
  let middle = '';
  for (let i = 0; i < randomDigitsNeeded; i++) {
    middle += Math.floor(Math.random() * 10).toString();
  }
  const digits12 = prefix + middle;
  const checksum = calculateEan13Checksum(digits12);
  return digits12 + checksum.toString();
}

/**
 * Validates whether a barcode is a valid EAN-13 string
 */
export function isValidEan13(code: string): boolean {
  const clean = code.replace(/\D/g, '');
  if (clean.length !== 13) return false;
  const checksum = calculateEan13Checksum(clean.slice(0, 12));
  return parseInt(clean[12], 10) === checksum;
}

// EAN-13 encoding patterns: L-code, G-code, R-code
const L_CODES = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011'
];
const G_CODES = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111'
];
const R_CODES = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100'
];

// First digit parity structure for left 6 digits
const FIRST_DIGIT_STRUCTURE = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
];

/**
 * Encodes an EAN-13 barcode into a bit-string of '1' (bar) and '0' (space)
 */
export function encodeEan13ToBitstring(barcode: string): string {
  let clean = barcode.replace(/\D/g, '');
  if (clean.length < 13) {
    clean = clean.padEnd(12, '0');
    clean = clean + calculateEan13Checksum(clean);
  } else if (clean.length > 13) {
    clean = clean.slice(0, 13);
  }

  const firstDigit = parseInt(clean[0], 10);
  const structure = FIRST_DIGIT_STRUCTURE[firstDigit] || 'LLLLLL';

  let bitString = '101'; // Left guard pattern

  // Left 6 digits (digits 1 to 6)
  for (let i = 1; i <= 6; i++) {
    const digit = parseInt(clean[i], 10);
    const codeType = structure[i - 1];
    bitString += codeType === 'L' ? L_CODES[digit] : G_CODES[digit];
  }

  bitString += '01010'; // Center guard pattern

  // Right 6 digits (digits 7 to 12)
  for (let i = 7; i <= 12; i++) {
    const digit = parseInt(clean[i], 10);
    bitString += R_CODES[digit];
  }

  bitString += '101'; // Right guard pattern

  return bitString;
}

/**
 * Returns SVG path data for rendering crisp scannable barcode bars
 */
export function generateBarcodeSvgElements(
  barcode: string,
  width = 200,
  height = 54
): { rects: Array<{ x: number; width: number; height: number }>; barcodeText: string } {
  const bitString = encodeEan13ToBitstring(barcode);
  const totalModules = bitString.length;
  const moduleWidth = width / (totalModules + 10); // add padding margins
  const offsetX = moduleWidth * 5;

  const rects: Array<{ x: number; width: number; height: number }> = [];

  for (let i = 0; i < bitString.length; i++) {
    if (bitString[i] === '1') {
      // Guard bars are slightly longer than regular data bars
      const isGuard = i < 3 || (i >= 45 && i < 50) || i >= totalModules - 3;
      const barHeight = isGuard ? height : height - 8;
      rects.push({
        x: offsetX + i * moduleWidth,
        width: moduleWidth + 0.1, // minor overlap to prevent subpixel rendering gaps
        height: barHeight
      });
    }
  }

  let cleanText = barcode.replace(/\D/g, '');
  if (cleanText.length !== 13) {
    cleanText = cleanText.padEnd(12, '0');
    cleanText += calculateEan13Checksum(cleanText);
  }

  return { rects, barcodeText: cleanText };
}

