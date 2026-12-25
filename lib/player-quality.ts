/** Normalize a Settings quality choice to the label used by the Vidrift bridge. */
export function qualityLabel(setting: string): string {
  if (/2160|4k/i.test(setting)) return "2160p";
  if (/1440/.test(setting)) return "1440p";
  if (/1080/.test(setting)) return "1080p";
  if (/720/.test(setting)) return "720p";
  if (/480/.test(setting)) return "480p";
  return "Auto";
}
