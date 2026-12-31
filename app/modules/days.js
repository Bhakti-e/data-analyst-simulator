// The days built so far, in order.
import { makeDay1 } from './day1.js';
import { day2 } from './day2.js';
import { day3 } from './day3.js';
import { makeCaseDay } from './caseday.js';
import { makeFinalDay } from './final.js';
import { CONTENT } from '../career/content.js';
import { previewReview } from '../wording.js';

// A case that is missing or malformed leaves its day out rather than breaking the page.
const usable = job => job && Array.isArray(job.options) && job.options.length === 3 && Array.isArray(job.rubric?.criteria)
  && typeof job.from === 'string' && typeof job.title === 'string';

// messy is the shipped final project data. Without it the final project is left out.
export function makeDays(review, noteReview, cases, messy) {
  const career = Array.isArray(cases) && noteReview
    ? Object.keys(CONTENT).map(n => cases.find(job => job?.day === Number(n))).filter(usable).map(job => makeCaseDay(job, CONTENT[job.day], noteReview))
    : [];
  return [makeDay1(previewReview(review)), day2, day3, ...career, ...(messy ? [makeFinalDay(messy)] : [])];
}
