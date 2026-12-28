const paths: Record<string, string> = {
  bolt: '<path fill="currentColor" stroke="none" d="M13 1 3 14h7l-1 9 12-14h-8l2-8z"/>',
  ai: '<rect x="4" y="6" width="16" height="13" rx="4"/><path d="M12 3v3M1 12h3m16 0h3M9 11v2m6-2v2m-6 3h6"/>',
  local: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3m2-17a3 3 0 0 1 0 6m4 11v-3a5 5 0 0 0-3-4.6"/>',
  practice: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  settings: '<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="#111c34"/><circle cx="16" cy="12" r="2" fill="#111c34"/><circle cx="10" cy="18" r="2" fill="#111c34"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m14 6-6 6 6 6m-6-6h13"/>',
  sound: '<path d="M3 10v4h4l5 4V6l-5 4H3Zm12-1a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M3 10v4h4l5 4V6l-5 4H3Zm12 0 5 5m0-5-5 5"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  pause: '<path fill="currentColor" stroke="none" d="M6 4h4v16H6zm8 0h4v16h-4z"/>',
  play: '<path fill="currentColor" stroke="none" d="M7 4l13 8-13 8z"/>',
  rotate: '<path d="M5 9a8 8 0 1 1 1 9M5 3v6h6"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.01m4 0h.01m4 0h.01m4 0h.01M6 13h.01m4 0h.01m4 0h.01m4 0h.01M8 16h8"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M3 12q5 3 9 0m0 0q3 4 3 8m-3-8q1-6 6-7M5 7q3 2 3 6m8-4q2 1 5 1"/>',
  flag: '<path d="M5 21V3m0 2c4-6 9 6 14 0v11c-5 6-10-6-14 0"/>',
}
export const icon = (name: string, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.chevron}</svg>`
