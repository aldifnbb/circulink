// Ikon garis lokal. Nama ikon dipilih oleh aplikasi, tanpa masukan pengguna.
const strokes = {
  dasbor: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  rencana:
    'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3 M9 3h6v4H9z M8 12h8M8 16h5',
  lot: 'M12 2l10 5-10 5L2 7z M2 7v10l10 5 10-5V7 M12 12v10 M7 4.5l10 5V13',
  terima:
    'M2 5h12v13H7m-4 0H2V5 M14 9h4l4 5v4h-2m-4 0h-2 M3 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M16 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M6 10l1.8 2 3.2-4',
  panduan: 'M12 6C9 4 5 3 2 4v15c3-1 7 0 10 2 3-2 7-3 10-2V4c-3-1-7 0-10 2v15',
  istilah: 'M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z M3 18a3 3 0 0 1 3-3h14 M8 7h7m-7 4h4',
  right: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  close: 'm6 6 12 12M6 18 18 6',
  undo: 'M3 4v6h6M3 10a9 9 0 1 1 .8 7',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  stack: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  cost: 'M20 7H5a2 2 0 0 1-.4-4H18v4 M3 5v14a2 2 0 0 0 2 2h15V7 M21 12h-4a2 2 0 0 0 0 4h4z',
  route:
    'M5 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M13 18a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M11 6h7a3 3 0 1 1 0 6H6a3 3 0 1 0 0 6h7',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3c-1.1.9-2 1.1-2 2.7m0 3v.2',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6m0-10v.1',
  play: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 8l6 4-6 4z',
  leaf: 'M4 18C-2 5 13 8 20 2c3 13-3 22-14 17m-3 3 12-12',
  check: 'm4 12 5 5L20 6',
  good: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7.5 12l3 3 6-6',
  bad: 'M12 9v4m0 3v.2M10.3 4.5a2 2 0 0 1 3.4 0l8.1 14a1.8 1.8 0 0 1-1.6 2.7H3.8a1.8 1.8 0 0 1-1.6-2.7z',
  edit: 'M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M17 3l4 4L11 17l-5 1 1-5z',
  filter: 'M3 6h7m4 0h7M3 18h12m4 0h2M3 12h2m4 0h12 M10 4h4v4h-4zM5 10h4v4H5zM15 16h4v4h-4z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  chart: 'M4 3v18h17M9 15v-4m5 4V5m5 10V9',
  test: 'M9 3h6m-5 0v6L3.7 19a1.4 1.4 0 0 0 1.2 2h14.2a1.4 1.4 0 0 0 1.2-2L14 9V3M7 14h10',
  bottle: 'M10 2h4v5l3 4v8a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-8l3-4zM9 5h6m-8 7h10M7 17h10',
  target: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
  shield: 'M12 2c2 2 5 3 8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5c3 0 6-1 8-3zM8 12l3 3 5-6',
};
function icon(key, size = 20) {
  return (
    '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" width="' +
    size +
    '" height="' +
    size +
    '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    strokes[key] +
    '"/></svg>'
  );
}
