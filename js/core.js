/* DOM helpers, canvas and context */
const $ = s => document.querySelector(s);
const cv = $('#cv'), g = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
