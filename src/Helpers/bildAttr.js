function pad2(n) {
  return String(n).padStart(2, "0");
}

/** Strict `yyyy-mm-dd hh:mm`. */
export function formatBildTid(date = new Date()) {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  const h = pad2(date.getHours());
  const min = pad2(date.getMinutes());
  return `${y}-${m}-${d} ${h}:${min}`;
}

export function getLoggedInUserName() {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return user?.userName ?? "";
  } catch {
    return "";
  }
}

export function capitalizeName(name = "") {
  if (!name) return "";
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Same append-to-text pattern as ärende kommentarer, with strict tid. */
export function appendNameAndDate(innehall) {
  const userName = getLoggedInUserName();
  const timestamp = formatBildTid();
  if (userName) {
    return `${innehall}\n\n${capitalizeName(userName)}\n${timestamp}`;
  }
  return `${innehall}\n\n${timestamp}`;
}

export function isOwnBildKommentar(kommentar) {
  const userName = getLoggedInUserName();
  if (!userName) return false;
  const lines = (kommentar.innehall ?? "")
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return false;
  const authorLine = lines[lines.length - 2];
  return authorLine.toLowerCase() === userName.toLowerCase();
}

export function buildUploadAttr() {
  const user = getLoggedInUserName();
  return {
    ...(user ? { user } : {}),
    tid: formatBildTid(),
    kommentarer: [],
  };
}
