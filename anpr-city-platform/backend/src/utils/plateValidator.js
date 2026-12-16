/**
 * Indian Vehicle License Plate Validator and Normalizer
 * Standard RTO: [State 2L][RTO 1-2D][Series 0-3L][Number 1-4D]
 * Bharat Series: [Year 2D]BH[Number 4D][Series 1-2L]
 */

const INDIAN_STATES = new Set([
  'AN', 'AP', 'AR', 'AS', 'BR', 'CG', 'CH', 'DD', 'DL', 'DN',
  'GA', 'GJ', 'HP', 'HR', 'JH', 'JK', 'KA', 'KL', 'LA', 'LD',
  'MH', 'ML', 'MN', 'MP', 'MZ', 'NL', 'OD', 'OR', 'PB', 'PY',
  'RJ', 'SK', 'TN', 'TR', 'TS', 'UA', 'UK', 'UP', 'WB'
]);

const IGNORED_WORDS = new Set([
  'SPEED', 'STOP', 'PASS', 'CAMERA', 'CAM', 'IND', 'INDIA', 'TATA',
  'HONDA', 'TOYOTA', 'HYUNDAI', 'MAHINDRA', 'SUZUKI', 'MARUTI',
  'GOODS', 'POLICE', 'HIGHWAY', 'NH48', 'LIMIT', 'SLOW', 'TOLL',
  'GOVERNMENT', 'SERVICE', 'TRANSPORT', 'FASTAG', 'DIESEL', 'PETROL'
]);

const DIGIT_TO_LETTER = {
  '0': 'O', '1': 'I', '2': 'Z', '3': 'E', '4': 'A',
  '5': 'S', '6': 'G', '7': 'T', '8': 'B'
};

const LETTER_TO_DIGIT = {
  'O': '0', 'Q': '0', 'D': '0',
  'I': '1', 'L': '1', 'T': '1', 'J': '1',
  'Z': '2', 'E': '3', 'A': '4', 'S': '5',
  'G': '6', 'B': '8'
};

function fixDigit(c, allowFour = false) {
  if (/[0-9]/.test(c)) return c;
  if (allowFour && ['A', 'L', 'R', 'K', 'X'].includes(c)) return '4';
  return LETTER_TO_DIGIT[c] || c;
}

function fixLetter(c) {
  if (/[A-Z]/.test(c)) return c;
  return DIGIT_TO_LETTER[c] || c;
}

/**
 * Normalizes raw OCR plate text by removing symbols, correcting inverted two-line plates,
 * and fixing common character confusions.
 *
 * @param {string} rawText
 * @returns {{ cleaned: string, normalized: string, isValid: boolean, isBharatSeries: boolean, formatted: string }}
 */
function normalizeAndValidatePlate(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { cleaned: '', normalized: '', isValid: false, isBharatSeries: false, formatted: '' };
  }

  // 1. Strip special characters, spaces, punctuation
  let clean = rawText.toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Valid Indian plates are 8 to 11 characters (Standard: 8-10, BH: 9-10)
  if (clean.length < 8 || clean.length > 11) {
    return { cleaned: clean, normalized: clean, isValid: false, isBharatSeries: false, formatted: clean };
  }

  // Check if string is an ignored non-plate keyword
  if (IGNORED_WORDS.has(clean)) {
    return { cleaned: clean, normalized: clean, isValid: false, isBharatSeries: false, formatted: clean };
  }

  // Reject purely numeric or purely alphabetic strings
  if (/^[0-9]+$/.test(clean) || /^[A-Z]+$/.test(clean)) {
    return { cleaned: clean, normalized: clean, isValid: false, isBharatSeries: false, formatted: clean };
  }

  // 2. Handle inverted 2-line plates (e.g. "E0263MH04" -> "MH04E0263")
  const c0 = fixLetter(clean[0]);
  const c1 = fixLetter(clean[1]);
  const startsWithState = INDIAN_STATES.has(clean.slice(0, 2)) || INDIAN_STATES.has(c0 + c1);

  if (!startsWithState) {
    for (const state of INDIAN_STATES) {
      const pos = clean.lastIndexOf(state);
      if (pos >= 3 && pos + 2 <= clean.length) {
        clean = clean.slice(pos) + clean.slice(0, pos);
        break;
      }
    }
  }

  // 3. Check Bharat Series: YY BH #### XX (e.g. 21BH1234AA)
  const bhMatch = clean.match(/^([0-9]{2})([B8][H#])([0-9OIDLQ]{4})([A-Z0-9]{1,2})$/);
  if (bhMatch) {
    const yy = bhMatch[1];
    const num = bhMatch[3].split('').map(c => LETTER_TO_DIGIT[c] || c).join('');
    const ser = bhMatch[4].split('').map(c => DIGIT_TO_LETTER[c] || c).join('');
    const rebuilt = `${yy}BH${num}${ser}`;
    const formatted = `${yy} BH ${num} ${ser}`;
    return {
      cleaned: clean,
      normalized: rebuilt,
      isValid: true,
      isBharatSeries: true,
      formatted
    };
  }

  // 4. Standard Series: [State 2L][RTO 1-2D][Series 0-3L][Number 1-4D]
  const candState = clean.slice(0, 2);
  let bestState = null;

  if (INDIAN_STATES.has(candState)) {
    bestState = candState;
  } else if (INDIAN_STATES.has(c0 + c1)) {
    bestState = c0 + c1;
  }

  if (bestState && INDIAN_STATES.has(bestState)) {
    const rem = clean.slice(2);

    // Parse from front:
    // First 1 or 2 digits are RTO code
    let rtoChars = [];
    let idx = 0;

    // Check first character after state
    if (idx < rem.length) {
      const d0 = fixDigit(rem[idx], true);
      if (/[0-9]/.test(d0)) {
        rtoChars.push(d0);
        idx++;
        // Check second character: is it a digit, or is it a letter followed by digits?
        if (idx < rem.length) {
          const d1 = fixDigit(rem[idx], true);
          const nextChar = rem[idx + 1];
          // If rem has enough characters for 2 digits RTO + number
          if (/[0-9]/.test(d1)) {
            // If there are at least 1 more character for number, take 2 digits for RTO
            if (rem.length - idx >= 2 || (rem.length - idx === 1 && !/[A-Z]/.test(nextChar || ''))) {
              rtoChars.push(d1);
              idx++;
            }
          }
        }
      }
    }

    let rto = rtoChars.join('');

    // Next 0 to 3 characters are series letters
    const seriesChars = [];
    while (idx < rem.length && seriesChars.length < 3) {
      const c = rem[idx];
      // If we encounter a definite digit and there's 1-4 chars left, this is the number part
      const remainingLen = rem.length - idx;
      if (/[0-9]/.test(c) && remainingLen <= 4) {
        break;
      }
      const fc = fixLetter(c);
      if (/[A-Z]/.test(fc)) {
        seriesChars.push(fc);
        idx++;
      } else {
        break;
      }
    }

    let series = seriesChars.join('');

    // Remaining characters are the registration number (1 to 4 digits)
    const numChars = [];
    while (idx < rem.length && numChars.length < 4) {
      const d = fixDigit(rem[idx]);
      if (/[0-9]/.test(d)) {
        numChars.push(d);
        idx++;
      } else {
        break;
      }
    }

    let num = numChars.join('');

    // Fallback: if front-to-back failed to capture number, parse from back
    if (!rto || !num) {
      const endDigits = [];
      let k = rem.length - 1;
      while (k >= 0 && endDigits.length < 4) {
        const d = fixDigit(rem[k]);
        if (/[0-9]/.test(d)) {
          endDigits.push(d);
          k--;
        } else {
          break;
        }
      }
      num = endDigits.reverse().join('');
      const middle = endDigits.length ? rem.slice(0, k + 1) : rem;
      const fallbackRto = [];
      let m = 0;
      while (m < middle.length && fallbackRto.length < 2) {
        const d = fixDigit(middle[m], true);
        if (/[0-9]/.test(d)) {
          fallbackRto.push(d);
          m++;
        } else {
          break;
        }
      }
      rto = fallbackRto.join('');
      const fallbackSeries = [];
      for (const c of middle.slice(m)) {
        const fc = fixLetter(c);
        if (/[A-Z]/.test(fc)) fallbackSeries.push(fc);
      }
      series = fallbackSeries.slice(0, 3).join('');
    }

    if (rto && series && num) {
      // Modern Indian plates require exactly 4 digits for the vehicle number
      const paddedNum = num.length <= 4 ? num.padStart(4, '0') : num;
      const rebuilt = `${bestState}${rto}${series}${paddedNum}`;
      const stdRegex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;
      const isValid = stdRegex.test(rebuilt) && INDIAN_STATES.has(bestState);

      if (isValid) {
        const formatted = `${bestState} ${rto.padStart(2, '0')} ${series} ${paddedNum}`;
        return {
          cleaned: clean,
          normalized: rebuilt,
          isValid: true,
          isBharatSeries: false,
          formatted
        };
      }
    }
  }

  // Strict direct regex fallback on clean string: [State 2L][RTO 1-2D][Series 1-3L][Number 4D]
  const directMatch = clean.match(/^([A-Z]{2})([0-9]{1,2})([A-Z]{1,3})([0-9]{4})$/);
  if (directMatch && INDIAN_STATES.has(directMatch[1])) {
    const [, st, rt, sr, nm] = directMatch;
    const formatted = `${st} ${rt.padStart(2, '0')} ${sr} ${nm}`;
    return {
      cleaned: clean,
      normalized: clean,
      isValid: true,
      isBharatSeries: false,
      formatted
    };
  }

  return {
    cleaned: clean,
    normalized: clean,
    isValid: false,
    isBharatSeries: false,
    formatted: clean
  };
}

/**
 * Checks if raw plate text matches official vehicle number format.
 * @param {string} rawText
 * @returns {boolean}
 */
function isValidVehiclePlate(rawText) {
  const result = normalizeAndValidatePlate(rawText);
  return result.isValid;
}

module.exports = {
  INDIAN_STATES,
  IGNORED_WORDS,
  normalizeAndValidatePlate,
  isValidVehiclePlate
};
