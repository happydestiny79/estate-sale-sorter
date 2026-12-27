/*
 * Estate Sale Sorter — item catalogue + SVG artwork.
 * Each item: { id, name, detail, base, svg }. `base` is the pre-range value;
 * logic.js jitters it slightly so the same object can be worth a little more
 * or less depending on the lot.
 */
(function (root) {
  'use strict';

  const STROKE = 'stroke="#2b2118" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';

  const ITEMS = {
    Glass: [
      {
        id: 'vase', name: 'Floral vase', detail: 'Hand-blown, 12 oz', base: 15,
        svg: '<ellipse cx="120" cy="176" rx="56" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M94 58h52l-9 102c-3 14-13 22-26 22s-23-8-26-22Z" fill="#bfe3dd" ' + STROKE + '/>' +
          '<path d="M98 76h44" stroke="#ffffff" stroke-width="6" opacity=".85"/>' +
          '<path d="M120 58c-4-16 10-24 4-40" fill="none" stroke="#2b2118" stroke-width="4"/>' +
          '<path d="M120 34c-12 0-18-8-18-18 12 0 18 8 18 18Z" fill="#e7a7b0" ' + STROKE + '/>' +
          '<path d="M120 34c12 0 18-8 18-18-12 0-18 8-18 18Z" fill="#f2c4c9" ' + STROKE + '/>'
      },
      {
        id: 'bowl', name: 'Glass serving bowl', detail: 'Stemmed, holds 4 qt', base: 18,
        svg: '<ellipse cx="120" cy="176" rx="70" ry="10" fill="#2b2118" opacity=".12"/>' +
          '<path d="M58 78h124l-16 72c-4 16-18 24-46 24s-42-8-46-24Z" fill="#a9cbd6" ' + STROKE + '/>' +
          '<path d="M52 78h136" stroke="#2b2118" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="M78 104c18 16 66 16 84 0" fill="none" stroke="#ffffff" stroke-width="6" opacity=".7"/>'
      },
      {
        id: 'jar', name: 'Apothecary jar', detail: 'With brass lid', base: 12,
        svg: '<ellipse cx="120" cy="176" rx="46" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="86" y="58" width="68" height="112" rx="12" fill="#d9e6c8" ' + STROKE + '/>' +
          '<rect x="78" y="44" width="84" height="20" rx="9" fill="#b08d5a" ' + STROKE + '/>' +
          '<path d="M96 108h48M96 124h48M96 140h36" stroke="#a9b98f" stroke-width="5" opacity=".8"/>'
      },
      {
        id: 'tumbler', name: 'Set of 4 tumblers', detail: 'Crystal, no chips', base: 16,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M92 48h56l-10 122c-3 14-14 22-28 22s-25-8-28-22Z" fill="#e6f2ee" ' + STROKE + '/>' +
          '<path d="M100 66h40" stroke="#ffffff" stroke-width="6"/>' +
          '<path d="M96 118h48v16c0 10-10 18-24 18s-24-8-24-18Z" fill="#7fb3c2" ' + STROKE + '/>'
      },
      {
        id: 'decanter', name: 'Glass decanter', detail: 'Stopper included', base: 20,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M104 34h32l-10 44h-12Z" fill="#cfe3dd" ' + STROKE + '/>' +
          '<path d="M94 78h52l-12 92c-3 16-14 24-26 24s-23-8-26-24Z" fill="#bfe3dd" ' + STROKE + '/>' +
          '<path d="M104 108h32" stroke="#ffffff" stroke-width="5"/>'
      }
    ],
    Books: [
      {
        id: 'hardcover', name: 'Hardcover novels', detail: 'Set of 6, dust jackets', base: 12,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="66" y="52" width="108" height="104" rx="10" fill="#8a4b3a" ' + STROKE + '/>' +
          '<rect x="80" y="64" width="80" height="80" rx="4" fill="#f3e3c8" ' + STROKE + '/>' +
          '<path d="M80 64v80" stroke="#2b2118" stroke-width="4"/>' +
          '<path d="M92 78h56M92 92h44M92 106h52" stroke="#b9a080" stroke-width="4" stroke-linecap="round"/>'
      },
      {
        id: 'paperback', name: 'Paperback fiction', detail: 'Mixed condition', base: 8,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="74" y="66" width="92" height="76" rx="8" fill="#3f6b74" ' + STROKE + '/>' +
          '<rect x="86" y="76" width="68" height="56" rx="3" fill="#f6e9d2" ' + STROKE + '/>' +
          '<path d="M96 92h48M96 106h36" stroke="#b9a080" stroke-width="4" stroke-linecap="round"/>'
      },
      {
        id: 'atlas', name: 'Old atlas', detail: '1970s edition', base: 22,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="62" y="48" width="116" height="108" rx="10" fill="#5b4b7a" ' + STROKE + '/>' +
          '<rect x="76" y="62" width="88" height="82" rx="4" fill="#d9cfae" ' + STROKE + '/>' +
          '<path d="M84 78h72M84 94h58M84 110h70M110 62v82" stroke="#a89a78" stroke-width="4" opacity=".8"/>'
      },
      {
        id: 'cookbook', name: 'Community cookbook', detail: 'Stained, complete', base: 10,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="70" y="54" width="100" height="100" rx="10" fill="#b5533f" ' + STROKE + '/>' +
          '<rect x="84" y="68" width="72" height="74" rx="4" fill="#f7e7cf" ' + STROKE + '/>' +
          '<circle cx="120" cy="102" r="16" fill="#e0b25a" ' + STROKE + '/>' +
          '<path d="M104 102c0-10 16-10 16 0" fill="none" stroke="#2b2118" stroke-width="4"/>'
      },
      {
        id: 'stack', name: 'Stack of textbooks', detail: 'Math and science', base: 14,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="66" y="118" width="108" height="24" rx="8" fill="#3f6b74" ' + STROKE + '/>' +
          '<rect x="76" y="92" width="88" height="28" rx="8" fill="#b5533f" ' + STROKE + '/>' +
          '<rect x="86" y="68" width="68" height="26" rx="8" fill="#d9a441" ' + STROKE + '/>' +
          '<path d="M96 130h72M104 106h56" stroke="#ffffff" stroke-width="3" opacity=".5"/>'
      }
    ],
    Tools: [
      {
        id: 'hammer', name: 'Claw hammer', detail: 'Wooden handle', base: 10,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<g transform="rotate(-25 150 90)">' +
          '<rect x="110" y="40" width="100" height="28" rx="10" fill="#6b6f76" ' + STROKE + '/>' +
          '<rect x="146" y="60" width="20" height="110" rx="10" fill="#b07a4a" ' + STROKE + '/>' +
          '</g>'
      },
      {
        id: 'drill', name: 'Cordless drill', detail: 'Battery included', base: 28,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="74" y="66" width="96" height="44" rx="14" fill="#4b5a66" ' + STROKE + '/>' +
          '<rect x="166" y="56" width="42" height="26" rx="10" fill="#39424a" ' + STROKE + '/>' +
          '<rect x="184" y="82" width="46" height="20" rx="8" fill="#2b3036" ' + STROKE + '/>' +
          '<rect x="98" y="110" width="44" height="56" rx="12" fill="#c98a4b" ' + STROKE + '/>' +
          '<circle cx="120" cy="138" r="8" fill="#2b2118"/>'
      },
      {
        id: 'wrench', name: 'Open-end wrench set', detail: '6 pieces', base: 16,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<circle cx="88" cy="88" r="28" fill="none" stroke="#7d848c" stroke-width="16"/>' +
          '<path d="M108 108l70 70" stroke="#7d848c" stroke-width="20" stroke-linecap="round"/>' +
          '<circle cx="186" cy="186" r="16" fill="#7d848c"/>'
      },
      {
        id: 'saw', name: 'Handsaw', detail: 'Sharp, wood only', base: 14,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M58 122l120-64 24 24-120 64Z" fill="#c9c3b4" ' + STROKE + '/>' +
          '<path d="M58 122l-12 22 26-8" fill="#a8a294" ' + STROKE + '/>' +
          '<rect x="164" y="56" width="44" height="34" rx="10" fill="#8a4b3a" ' + STROKE + '/>'
      },
      {
        id: 'level', name: 'Spirit level', detail: '24 inch', base: 12,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="58" y="96" width="144" height="48" rx="12" fill="#8a4b3a" ' + STROKE + '/>' +
          '<rect x="100" y="110" width="64" height="20" rx="5" fill="#e8d9b8" ' + STROKE + '/>' +
          '<circle cx="132" cy="120" r="7" fill="#2b2118"/>' +
          '<path d="M70 120h24M166 120h24" stroke="#e8d9b8" stroke-width="4"/>'
      }
    ],
    Textiles: [
      {
        id: 'quilt', name: 'Patchwork quilt', detail: 'Fully quilted', base: 24,
        svg: '<ellipse cx="120" cy="176" rx="66" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M58 58h124l-22 112c-4 16-18 24-40 24s-36-8-40-24Z" fill="#c96f6a" ' + STROKE + '/>' +
          '<path d="M80 82h80M80 104h80M80 126h80M100 70v84M124 70v84M148 70v84" stroke="#f3d9cf" stroke-width="5" opacity=".8"/>'
      },
      {
        id: 'sheet', name: 'Set of sheets', detail: 'Queen, two pillows', base: 16,
        svg: '<ellipse cx="120" cy="176" rx="62" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M68 58h104l-18 112c-4 14-16 22-34 22s-30-8-34-22Z" fill="#e8e2d4" ' + STROKE + '/>' +
          '<path d="M86 82h88M86 104h88M86 126h72" stroke="#c9bfa8" stroke-width="5"/>'
      },
      {
        id: 'towel', name: 'Cotton bath towels', detail: 'Set of 4', base: 12,
        svg: '<ellipse cx="120" cy="176" rx="58" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<rect x="78" y="48" width="84" height="118" rx="22" fill="#d9a441" ' + STROKE + '/>' +
          '<path d="M78 96h84M78 124h84" stroke="#b9862f" stroke-width="6" opacity=".8"/>' +
          '<path d="M96 48c0-14 28-14 28 0M116 48c0-14 28-14 28 0" fill="none" stroke="#2b2118" stroke-width="4"/>'
      },
      {
        id: 'curtain', name: 'Panel curtains', detail: 'Two panels, rod included', base: 18,
        svg: '<ellipse cx="120" cy="176" rx="66" ry="9" fill="#2b2118" opacity=".12"/>' +
          '<path d="M68 50h104l-16 132c-4 16-18 24-36 24s-32-8-36-24Z" fill="#7b6a9e" ' + STROKE + '/>' +
          '<path d="M92 54v132M120 50v138M148 54v132" stroke="#9c8bbd" stroke-width="6" opacity=".8"/>' +
          '<path d="M68 50h104" stroke="#2b2118" stroke-width="6"/>'
      },
      {
        id: 'rug', name: 'Wool area rug', detail: '5x7, no stains', base: 30,
        svg: '<ellipse cx="120" cy="112" rx="88" ry="58" fill="#b5533f" ' + STROKE + '/>' +
          '<ellipse cx="120" cy="112" rx="64" ry="38" fill="#d9a441" ' + STROKE + '/>' +
          '<path d="M120 74v76M82 112h76" stroke="#f0d9a8" stroke-width="5" opacity=".8"/>' +
          '<path d="M100 92l40 0M100 132l40 0" stroke="#b5533f" stroke-width="4" opacity=".6"/>'
      }
    ]
  };

  const api = { ITEMS, CATS: Object.keys(ITEMS) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EstateItems = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);