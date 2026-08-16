const generateCode = (prefix, value, pad = 4) => {
  const num = String(value || '1').padStart(pad, '0');
  return `${prefix}${num}`;
};

const generateId = (prefix, seq) => `${prefix}-${String(seq).padStart(6, '0')}`;

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

const padNum = (n, width = 6) => String(n).padStart(width, '0');

module.exports = { generateCode, generateId, slugify, padNum };
