import getTypes from './getTypes.js'

export const statusColor = {
  "Nytt": ["var(--status-nytt-start)", "var(--status-nytt-end)"],
  "Väntar svar av kund": ["var(--status-vantar-svar-av-kund-start)", "var(--status-vantar-svar-av-kund-end)"],
  "Väntar svar av kyrkogård": ["var(--status-vantar-svar-av-kyrkogard-start)", "var(--status-vantar-svar-av-kyrkogard-end)"],
  "Väntar svar av kund och kyrkogård": ["var(--status-vantar-svar-av-kund-och-kyrkogard-start)", "var(--status-vantar-svar-av-kund-och-kyrkogard-end)"],
  "Godkänd av kund": ["var(--status-godkand-av-kund-start)", "var(--status-godkand-av-kund-end)"],
  "Godkänd av kund, väntar svar av kyrkogård": ["var(--status-godkand-av-kund-vantar-svar-av-kyrkogard-start)", "var(--status-godkand-av-kund-vantar-svar-av-kyrkogard-end)"],
  "Godkänd av kyrkogård": ["var(--status-godkand-av-kyrkogard-start)", "var(--status-godkand-av-kyrkogard-end)"],
  "Godkänd av kyrkogård, väntar svar av kund": ["var(--status-godkand-av-kyrkogard-vantar-svar-av-kund-start)", "var(--status-godkand-av-kyrkogard-vantar-svar-av-kund-end)"],
  "Redo": ["var(--status-redo-start)", "var(--status-redo-end)"],
  "Stängt": ["var(--status-stangt-start)", "var(--status-stangt-end)"],
  "LEGACY": ["var(--status-legacy-start)", "var(--status-legacy-end)"],
  "raderad": ["var(--status-raderad-start)", "var(--status-raderad-end)"],
};

/** Legacy CSS-var fallback when catalog has no entry. */
export const typeColor = {
  "Ny sten": ["var(--type-ny-sten-start)", "var(--type-ny-sten-end)"],
  "Stabilisering": ["var(--type-stabilisering-start)", "var(--type-stabilisering-end)"],
  "Nyinskription": ["var(--type-nyinskription-start)", "var(--type-nyinskription-end)"],
  "Ommålning": ["var(--type-ommålning-start)", "var(--type-ommålning-end)"],
  "Omslipning": ["var(--type-omslipning-start)", "var(--type-omslipning-end)"],
  "Rengöring": ["var(--type-rengöring-start)", "var(--type-rengöring-end)"],
  "Inspektering": ["var(--type-inspektering-start)", "var(--type-inspektering-end)"],
  "Inspektion": ["var(--type-inspektering-start)", "var(--type-inspektering-end)"],
  "Övrigt": ["var(--type-ovrigt-start)", "var(--type-ovrigt-end)"],
  "Högalid": ["var(--type-hogalid-start)", "var(--type-hogalid-end)"],
  "Lilla Dalen": ["var(--type-lilla-dalen-start)", "var(--type-lilla-dalen-end)"],
};

export function buildTypeColorMap(catalog = [], isDark = false) {
  const map = { ...typeColor }
  for (const t of catalog) {
    if (!t?.id && !t?.name) continue
    const pair = isDark
      ? (t.colorDark || t.color)
      : t.color
    if (!Array.isArray(pair) || pair.length === 0) continue
    const start = pair[0]
    const end = pair[1] || start
    const colors = [start, end]
    if (t.id) map[t.id] = colors
    if (t.name) map[t.name] = colors
  }
  return map
}

export function getTypeColorPair(typeKey, colorMap = typeColor) {
  return colorMap[typeKey] || typeColor[typeKey] || null
}

export function ticketColorStyle(status, arendeTyp, colorMap = typeColor) {
  const types = getTypes(arendeTyp)
  const colorKey = types.length === 1 ? types[0] : types[0]
  const pair = getTypeColorPair(colorKey, colorMap)
  const typeStart = pair?.[0] || "transparent"
  const typeEnd = pair?.[1] || "transparent"
  return {
    "--status-color-start": statusColor[status]?.[0] || "transparent",
    "--status-color-end": statusColor[status]?.[1] || "transparent",
    "--arendeType-color-start": typeStart,
    "--arende-type-color-start": typeStart,
    "--arende-type-color-end": typeEnd,
  };
}
