const { normalizeAndValidatePlate, isValidVehiclePlate } = require('./src/utils/plateValidator');

const testCases = [
  // Valid Indian plates (Standard format: State + RTO + Series 1-3L + 4 Digits)
  { input: 'DL 01 AB 1234', expectedValid: true },
  { input: 'DL01AB1234', expectedValid: true },
  { input: 'MH 12 DE 5678', expectedValid: true },
  { input: 'MH12DE5678', expectedValid: true },
  { input: 'KA 04 MH 1234', expectedValid: true },
  { input: 'HR26DK8337', expectedValid: true },
  { input: 'UP 16 BT 9921', expectedValid: true },
  { input: 'CH01CI7427', expectedValid: true },
  { input: 'CHOICI7427', expectedValid: true }, // with common OCR letter confusion
  { input: 'DL 1 C 1234', expectedValid: true },  // 1-digit RTO, 1-letter series, 4 digits
  { input: 'KL 02 MN 1829', expectedValid: true }, // from user screenshot (VALID)
  { input: 'KA 02 NL 1829', expectedValid: true }, // from user screenshot (VALID)
  { input: 'KA 02 MM 1829', expectedValid: true }, // from user screenshot (VALID)
  { input: 'KA 02 MI 9091', expectedValid: true }, // from user screenshot (VALID)
  { input: 'KL 02 MI 7256', expectedValid: true }, // from user screenshot (VALID)
  { input: '21BH1234AA', expectedValid: true },   // Bharat series
  { input: '22 BH 5678 AB', expectedValid: true },// Bharat series with spaces

  // Invalid cases from USER'S SCREENSHOT (Must be REJECTED!)
  { input: 'JK 78 5582', expectedValid: false },   // Missing series letters!
  { input: 'SK 57 7557', expectedValid: false },   // Missing series letters!
  { input: 'JK 85 538', expectedValid: false },    // Missing series letters + 3 digits!
  { input: 'GJ 23 265', expectedValid: false },    // Missing series letters + 3 digits!
  { input: 'DL 23 4733', expectedValid: false },   // Missing series letters!
  { input: 'TN 85 588', expectedValid: false },    // Highlighted by user: Missing series + 3 digits!

  // Invalid detections that must be rejected
  { input: '40', expectedValid: false },           // Speed limit
  { input: '80', expectedValid: false },           // Speed limit
  { input: '12345', expectedValid: false },        // Pure numbers
  { input: 'SPEED', expectedValid: false },        // Traffic word
  { input: 'STOP', expectedValid: false },         // Traffic word
  { input: 'CAMERA', expectedValid: false },       // Camera watermark
  { input: 'PASS', expectedValid: false },         // Word
  { input: 'IND', expectedValid: false },          // HSRP tag
  { input: 'ABCDEF', expectedValid: false },       // Random letters
  { input: 'US 12 AB 1234', expectedValid: false },// Invalid state code (US)
  { input: '57XI', expectedValid: false },         // Garbage
  { input: 'TI0LZE', expectedValid: false },       // Garbage
  { input: 'TATA', expectedValid: false },         // Brand logo
  { input: '', expectedValid: false },             // Empty
  { input: null, expectedValid: false }            // Null
];

console.log('Running Plate Validator Tests...\n');
let passed = 0;
let failed = 0;

for (const tc of testCases) {
  const res = normalizeAndValidatePlate(tc.input);
  const isValid = res.isValid;
  const ok = isValid === tc.expectedValid;

  if (ok) {
    passed++;
    console.log(`[PASS] Input: "${tc.input}" => Valid: ${isValid}, Normalized: "${res.normalized}", Formatted: "${res.formatted}"`);
  } else {
    failed++;
    console.error(`[FAIL] Input: "${tc.input}" => Got: ${isValid}, Expected: ${tc.expectedValid}`);
  }
}

console.log(`\nTests Completed: ${passed} Passed, ${failed} Failed`);
if (failed > 0) {
  process.exit(1);
}

