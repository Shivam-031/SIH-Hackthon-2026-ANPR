const app = require('./src/app');
const { normalizeAndValidatePlate } = require('./src/utils/plateValidator');

console.log('--- Testing Plate Filtering Logic ---');

const mockMlDetections = [
  { plate_text: '40', vehicle_type: 'car', confidence: 0.95 },
  { plate_text: 'SPEED', vehicle_type: 'unknown', confidence: 0.88 },
  { plate_text: 'DL 01 AB 1234', vehicle_type: 'sedan', confidence: 0.98 },
  { plate_text: '12345', vehicle_type: 'unknown', confidence: 0.91 },
  { plate_text: 'MH12DE5678', vehicle_type: 'suv', confidence: 0.96 },
  { plate_text: 'STOP', vehicle_type: 'truck', confidence: 0.85 },
  { plate_text: '21BH1234AA', vehicle_type: 'sedan', confidence: 0.97 },
  { plate_text: 'CAMERA', vehicle_type: 'bus', confidence: 0.75 },
  { plate_text: 'IND', vehicle_type: 'car', confidence: 0.89 }
];

const filtered = [];
let discarded = 0;

for (const evt of mockMlDetections) {
  const plateCandidate = evt.plate_text || '';
  const validation = normalizeAndValidatePlate(plateCandidate);
  const isFormatMatched = validation.isValid || (Boolean(evt.matched_format) && validation.cleaned.length >= 6);

  if (!isFormatMatched) {
    discarded++;
    console.log(`[DISCARDED] Non-vehicle text "${plateCandidate}"`);
    continue;
  }

  const finalPlate = validation.formatted || validation.normalized;
  filtered.push({ ...evt, plate_number: finalPlate });
  console.log(`[KEPT] Valid vehicle plate "${finalPlate}" (from "${plateCandidate}")`);
}

console.log(`\nResults: ${filtered.length} valid plates kept, ${discarded} non-vehicle artifacts discarded.`);

if (filtered.length !== 3) {
  console.error('ERROR: Expected exactly 3 valid plates to be kept!');
  process.exit(1);
}

if (discarded !== 6) {
  console.error('ERROR: Expected exactly 6 non-vehicle detections to be discarded!');
  process.exit(1);
}

console.log('ALL FILTERING CHECKS PASSED SUCCESSFULLY!\n');

