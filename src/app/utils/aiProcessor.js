



















function detectLanguage(text) {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'Telugu';
  if (/[\u0900-\u097F]/.test(text)) {
    // Marathi-specific words
    if (/\b(मला|तुम्ही|आहे|करा|द्या|घ्या|नाही|आज|उद्या|लागेल|सांगा)\b/i.test(text)) return 'Marathi';
    return 'Hindi';
  }
  return 'English';
}

function detectSkill(text) {
  const lower = text.toLowerCase();
  if (/plumber|pipe|nal|paani|pani|water|tap|leakage|leak|bathroom|toilet|drainage|drain/.test(lower)) return 'plumber';
  if (/electric|bijli|wiring|fan|light|switch|socket|mcb|sparking|short|power|current/.test(lower)) return 'electrician';
  if (/carpent|furniture|darwaza|wood|almari|table|chair|shelf|rack|door|window|cabinet/.test(lower)) return 'carpenter';
  if (/paint|rang|colour|color|wall|polish|varnish/.test(lower)) return 'painter';
  if (/mechanic|gaadi|car|bike|vehicle|engine|tire|tyre|oil|brake/.test(lower)) return 'mechanic';
  if (/clean|saaf|jhadu|sweep|wash|mop|dust|housekeep|safai/.test(lower)) return 'cleaner';
  if (/ac|fridge|refrigerator|washing machine|tv|geyser|microwave|appliance|repair|technician/.test(lower)) return 'technician';
  return 'other';
}

function detectUrgency(text) {
  const lower = text.toLowerCase();
  if (/leak|jal raha|sparking|emergency|urgent|fire|burst|flood|short circuit|urgently|bahut jaldi|abhi|sos|crisis/.test(lower)) return 'emergency';
  if (/aaj|today|abhi|now|jaldi|quick|fast|asap|turant/.test(lower)) return 'high';
  return 'normal';
}

function detectDate(text) {
  const lower = text.toLowerCase();
  if (/parso|day after|परसों|परसो/.test(lower)) return 'day after tomorrow';
  if (/kal\b|tomorrow|कल/.test(lower)) return 'tomorrow';
  if (/aaj\b|today|आज/.test(lower)) return 'today';
  return 'flexible';
}

function detectTime(text) {
  const timeMatch = text.match(/(\d{1,2})\s*(baje|am|pm|AM|PM|:00|बजे)/i);
  if (timeMatch) {
    const hour = parseInt(timeMatch[1]);
    const suffix = timeMatch[2].toLowerCase();
    if (suffix === 'baje' || suffix === 'बजे') {
      return hour < 12 ? `${hour}:00 AM` : `${hour}:00 PM`;
    }
    return `${hour}:00 ${suffix.toUpperCase()}`;
  }
  if (/subah|morning|सुबह/.test(text.toLowerCase())) return 'Morning (9 AM – 12 PM)';
  if (/shaam|evening|शाम/.test(text.toLowerCase())) return 'Evening (5 PM – 8 PM)';
  if (/dopahar|afternoon|दोपहर/.test(text.toLowerCase())) return 'Afternoon (12 PM – 4 PM)';
  if (/raat|night|रात/.test(text.toLowerCase())) return 'Night (after 8 PM)';
  return 'flexible';
}

function detectLocation(text) {
  const patterns = [
  /(?:in|at|near|mein|me|pe|par)\s+([A-Za-z\u0900-\u097F\u0C00-\u0C7F]+(?:\s+[A-Za-z\u0900-\u097F\u0C00-\u0C7F]+)?)\s*(?:area|colony|nagar|sector|road|street|ward)?/i,
  /([A-Za-z]+(?:\s+[A-Za-z]+)?)\s+(?:mein|me|area|colony|nagar|sector)/i];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1] && match[1].length > 2) return match[1].trim();
  }
  return null;
}

function detectIntent(text) {
  const lower = text.toLowerCase();
  if (/status|kya hua|kitna|progress|update|ho gaya|kab aayega/.test(lower)) return 'CHECK_STATUS';
  if (/cancel|band kar|nahi chahiye|mat aao|mat bhejo|रद्द/.test(lower)) return 'CANCEL_JOB';
  if (/lagega|rupaye|rs\s*\.|₹|price|charge|rate|quote|paisa|cost/.test(lower)) return 'SEND_QUOTE';
  if (/accept|theek hai|ok|done|aa jao|aajao|bhej do|agree/.test(lower)) return 'ACCEPT_JOB';
  if (/dobara|phir se|repeat|same as|wahi|फिर से/.test(lower)) return 'REPEAT_BOOKING';
  if (/chahiye|book|need|want|mujhe|repair|fix|lagao|send|please|help|karo|karwa/.test(lower)) return 'POST_JOB';
  return 'POST_JOB';
}

const issueDescriptions = {
  plumber: ['Bathroom pipe leakage', 'Tap repair needed', 'Drainage blockage', 'Water supply issue'],
  electrician: ['Electrical wiring issue', 'Sparking / short circuit', 'Fan / light not working', 'MCB tripping'],
  carpenter: ['Furniture repair', 'Door / window fixing', 'Custom woodwork', 'Cabinet installation'],
  painter: ['Interior wall painting', 'Exterior painting', 'Touch-up work', 'Polish / varnish'],
  mechanic: ['Vehicle engine repair', 'Bike / car servicing', 'Tire / brake repair', 'Oil change'],
  cleaner: ['Deep house cleaning', 'Post-construction cleaning', 'Sofa / carpet cleaning', 'Kitchen cleaning'],
  technician: ['AC service / repair', 'Fridge not cooling', 'Washing machine repair', 'Geyser / water heater'],
  other: ['General home repair', 'Miscellaneous task']
};

function detectIssueDescription(text, skill) {
  const lower = text.toLowerCase();
  const skillDescs = issueDescriptions[skill] || issueDescriptions.other;
  if (skill === 'plumber') {
    if (/leak|drip/.test(lower)) return 'Pipe leakage / water leak';
    if (/block|jam|drain/.test(lower)) return 'Drainage blockage';
    if (/tap|faucet/.test(lower)) return 'Tap repair / replacement';
  }
  if (skill === 'electrician') {
    if (/spark/.test(lower)) return 'Sparking / short circuit — URGENT';
    if (/fan/.test(lower)) return 'Fan not working';
    if (/wiring/.test(lower)) return 'Electrical wiring issue';
  }
  if (skill === 'technician') {
    if (/ac/.test(lower)) return 'AC servicing / repair';
    if (/fridge|refrigerator/.test(lower)) return 'Fridge repair';
    if (/washing/.test(lower)) return 'Washing machine repair';
  }
  return skillDescs[0];
}

export function processInput(text) {
  const intent = detectIntent(text);
  const language = detectLanguage(text);
  const confidence = Math.round((0.82 + Math.random() * 0.15) * 100) / 100;

  if (intent === 'SEND_QUOTE') {
    const priceMatch = text.match(/(\d+)/);
    const quotedPrice = priceMatch ? parseInt(priceMatch[1]) : null;
    const includesMaterial = !/alag|separate|extra|nahi|not included|वेगळे|अलग/.test(text.toLowerCase());
    return {
      intent: 'SEND_QUOTE',
      quoted_price: quotedPrice,
      currency: 'INR',
      includes_material: includesMaterial,
      additional_notes: includesMaterial ? null : 'Material charges will be billed separately',
      language_detected: language,
      confidence_score: confidence
    };
  }

  if (intent === 'CHECK_STATUS') {
    return { intent: 'CHECK_STATUS', language_detected: language, confidence_score: confidence };
  }
  if (intent === 'CANCEL_JOB') {
    return { intent: 'CANCEL_JOB', language_detected: language, confidence_score: confidence };
  }
  if (intent === 'ACCEPT_JOB') {
    return { intent: 'ACCEPT_JOB', language_detected: language, confidence_score: confidence };
  }

  const skill = detectSkill(text);
  const urgency = detectUrgency(text);
  const isEmergency = urgency === 'emergency';

  return {
    intent,
    skill,
    issue_description: detectIssueDescription(text, skill),
    urgency,
    preferred_date: detectDate(text),
    preferred_time: detectTime(text),
    location_if_mentioned: detectLocation(text),
    language_detected: language,
    confidence_score: confidence,
    is_emergency: isEmergency,
    reason: isEmergency ? 'Keywords indicating emergency detected (leak/sparking/urgent)' : undefined
  };
}

export const sampleInputs = [
{
  label: 'Pipe Leak (Hindi)',
  text: 'Mujhe kal subah 9 baje plumber chahiye. Bathroom mein pipe leak ho raha hai, urgent hai.'
},
{
  label: 'Bijli Emergency (Hindi)',
  text: 'Bijli sparking ho rahi hai, short circuit lag raha hai. Abhi electrician chahiye, emergency!'
},
{
  label: 'AC Repair (English)',
  text: 'AC is not cooling properly. Need a technician parso afternoon in Bandra area.'
},
{
  label: 'Worker Quote (Hindi)',
  text: '1200 rupaye lagega sir, material alag se lagega.'
},
{
  label: 'Status Check (Hindi)',
  text: 'Mera job ka status kya hai? Kab aayega worker?'
},
{
  label: 'Marathi - Painter',
  text: 'मला उद्या सकाळी पेंटर हवा आहे. घराला रंग द्यायचा आहे.'
},
{
  label: 'Telugu - Carpenter',
  text: 'నాకు రేపు వడ్రంగి కావాలి. తలుపు సరిచేయాలి.'
}];