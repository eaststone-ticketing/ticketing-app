import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFDocument, PDFName, PDFBool } from "pdf-lib";
import getTypes from "./getTypes.js";
import { hasTypeId, tokenToTypeId } from "./arendeTypIds.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const KYRKOGARDAR_STOCKHOLM = [
  "Skogskyrkogården",
  "Norra Begravningsplatsen",
  "Råcksta Begravningsplats",
  "Spånga Kyrkogård",
  "Västberga begravningsplats",
  "Bromma Kyrkogård",
  "Hässelby begravningsplats",
  "Brännkyrka kyrkogård",
  "Sandsborgs kyrkogård",
  "Galärvarvet",
  "Strandkyrkogården",
  "Järva begravningsplats",
];

export function isStockholmKyrkogard(namn) {
  return KYRKOGARDAR_STOCKHOLM.includes(namn);
}

function setTextIfPresent(form, name, value) {
  try {
    form.getTextField(name).setText(String(value ?? ""));
  } catch {
    // Field missing on this template (e.g. Stockholm vs standard)
  }
}

function checkIfPresent(form, name) {
  try {
    form.getCheckBox(name).check();
  } catch {
    // Checkbox missing on this template
  }
}

function parseStenAttr(row) {
  return typeof row.attr === "string" ? JSON.parse(row.attr || "{}") : row.attr || {};
}

function isSockelSten(attr) {
  return String(attr?.modell || "").trim().toLowerCase() === "sockel";
}

/** Prefer non-empty stone value; otherwise fall back to ticket value. */
function pickBearbetning(stoneVal, ticketVal) {
  const fromStone = stoneVal != null ? String(stoneVal).trim() : "";
  if (fromStone) return fromStone;
  return ticketVal ?? "";
}

/** Main (non-sockel) stenObjekt linked to the ärende, if any. */
async function getMainStenAttr(db, arendeId) {
  const rows = await db.all("SELECT id, attr FROM stenObjekt");
  const linked = rows
    .map((row) => ({ id: row.id, attr: parseStenAttr(row) }))
    .filter(
      (s) =>
        Number(s.attr.arendeID) === Number(arendeId) && !isSockelSten(s.attr)
    )
    .sort((a, b) => Number(a.id) - Number(b.id));
  return linked[0]?.attr ?? null;
}

/**
 * Fill the ärende PDF template.
 * @returns {{ pdfBytes: Uint8Array, formName: string, isStockholm: boolean }}
 */
export async function buildArendePdf(db, arendeId, { asType, includeComments = true, dropCoverPage = false } = {}) {
  const comments = await db.all("SELECT * FROM kommentarer WHERE arendeID = ?", [arendeId]);
  let commentString = " ";
  if (includeComments && comments?.length) {
    commentString =
      comments.length > 1
        ? comments.map((c) => c.innehall).join(", ")
        : comments[0].innehall ?? "";
  }

  const arende = await db.get("SELECT * FROM arenden WHERE id = ?", [arendeId]);
  if (!arende) {
    const err = new Error("Ärende not found");
    err.status = 404;
    throw err;
  }

  const mainStenAttr = await getMainStenAttr(db, arendeId);
  const framsida = pickBearbetning(mainStenAttr?.framsida, arende.framsida);
  const kanter = pickBearbetning(mainStenAttr?.kanter, arende.kanter);
  const baksida = pickBearbetning(mainStenAttr?.baksida, "");

  const asTypeRaw = asType;
  const effectiveIsNySten =
    asTypeRaw != null && String(asTypeRaw) !== ""
      ? tokenToTypeId(asTypeRaw) === "ny-sten"
      : hasTypeId(arende.arendeTyp, "ny-sten");
  const hasNyinskription = hasTypeId(arende.arendeTyp, "nyinskription");
  const hasStabilisering = hasTypeId(arende.arendeTyp, "stabilisering");
  const hasRengöring = hasTypeId(arende.arendeTyp, "rengoring");

  let formName;
  const isStockholm = isStockholmKyrkogard(arende.kyrkogard);

  if (effectiveIsNySten && !isStockholm && arende.kyrkogard !== "AAA") {
    formName = "form.pdf";
  } else if (isStockholm && effectiveIsNySten) {
    formName = "form_sthlm_new1.pdf";
  } else {
    formName = "form_ovrigt.pdf";
  }

  const templatePath = path.join(__dirname, "..", "templates", formName);
  if (!fs.existsSync(templatePath)) {
    const err = new Error("Template not found");
    err.status = 404;
    throw err;
  }

  const pdfBytes = fs.readFileSync(templatePath);
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const form = pdfDoc.getForm();

  if (effectiveIsNySten) {
    setTextIfPresent(form, "Avlidnes_Namn", arende.avlidenNamn || "");
    setTextIfPresent(form, "Bestallarens_Namn", arende.bestallare || "");
    setTextIfPresent(form, "Adress", arende.adress || "");
    setTextIfPresent(form, "Postadress", arende.ort || "");
    setTextIfPresent(form, "Post Nr", arende.postnummer || "");
    setTextIfPresent(form, "Material", arende.material || "");
    setTextIfPresent(form, "Totalpris", arende.pris || " ");
    setTextIfPresent(form, "Tillbehor", arende.tillbehor || "");
    setTextIfPresent(form, "Fodelsedatum", arende.fodelseDatum || "");
    setTextIfPresent(form, "Dodsdatum", arende.dodsDatum || "");
    setTextIfPresent(form, "Model", arende.modell || "");
    setTextIfPresent(form, "Typsnitt", arende.typsnitt || "");
    setTextIfPresent(form, "Farg_Teckensnitt", arende.farg || "");
    setTextIfPresent(form, "Dekor", arende.dekor || "");
    setTextIfPresent(form, "Ev_Antal_Platser_For_Ytterligare_Namn", arende.platsForFlerNamn || "");
    setTextIfPresent(form, "Minnesord", arende.minnesord || "");
    setTextIfPresent(form, "Framsida", framsida);
    setTextIfPresent(form, "Kanter", kanter);
    setTextIfPresent(form, "Telefon", arende.tel || "");
    setTextIfPresent(form, "Epost", arende.email || "");
    setTextIfPresent(form, "Kyrkogard", arende.kyrkogard || "");
    setTextIfPresent(form, "Kvarter", arende.kvarter || "");
    setTextIfPresent(form, "Platsnummer", arende.gravnummer || "");
    if (formName !== "form_sthlm.pdf" && formName !== "form_sthlm_new1.pdf") {
      setTextIfPresent(form, "Beskriva socklen", arende.sockelBearbetning || "");
      setTextIfPresent(form, "Kvarter_Platsnummer", arende.beteckning || "");
      setTextIfPresent(form, "Text3", commentString || "");
    }
    if (formName === "form_sthlm.pdf") {
      setTextIfPresent(form, "Ovrigt", commentString || "");
    }
    setTextIfPresent(form, "Datum", arende.datum || "");
    setTextIfPresent(form, "Gravrattsinnehavare", arende.gravrattsinnehavare || "");

    if (arende.sockel) checkIfPresent(form, "Check Box16");
    if (arende.staende) checkIfPresent(form, "Check Box18");
    if (!arende.staende) checkIfPresent(form, "Check Box19");
    if (arende.GRO) checkIfPresent(form, "Check Box20");
    if (arende.fakturaTillDodsbo) checkIfPresent(form, "Check Box10");
    if (arende.forsankt === "Försänkt") checkIfPresent(form, "Check Box23");
    if (arende.forsankt === "Förhöjd") checkIfPresent(form, "Check Box24");

    if (formName === "form_sthlm_new1.pdf") {
      setTextIfPresent(form, "Postnummer och postadress", `${arende.postnummer} ${arende.ort}`);
      setTextIfPresent(form, "Gravanordningens beskaffenhet", `${arende.staende === 1 ? "Stående" : ""}`);
      setTextIfPresent(form, "Kanter_och_baksida", `Sidor: ${kanter} Baksida: ${baksida ?? framsida ?? ""}`);
      setTextIfPresent(
        form,
        "Typsnitt m.m",
        `${arende.farg ?? ""} ${arende.typsnitt ?? ""} ${!arende.forsankt ? "" : arende.forsankt == "Förhöjd/Försänkt" ? "Försänkt" : arende.forsankt}`
      );
    }
  } else {
    setTextIfPresent(form, "Avlidnes_Namn", arende.avlidenNamn || "");
    setTextIfPresent(form, "Fodelsedatum", arende.fodelseDatum || "");
    setTextIfPresent(form, "Dodsdatum", arende.dodsDatum || "");
    setTextIfPresent(form, "Bestallarens_Namn", arende.bestallare || "");
    setTextIfPresent(form, "Adress", arende.adress || "");
    setTextIfPresent(form, "Postadress", arende.ort || "");
    setTextIfPresent(form, "Post Nr", arende.postnummer || "");
    setTextIfPresent(form, "Telefon", arende.tel || "");
    setTextIfPresent(form, "Epost", arende.email || "");
    setTextIfPresent(form, "Kyrkogard", arende.kyrkogard || "");
    setTextIfPresent(form, "Kvarter", arende.kvarter || "");
    setTextIfPresent(form, "Platsnummer", arende.gravnummer || "");
    setTextIfPresent(form, "Typsnitt", arende.typsnitt || "");
    setTextIfPresent(form, "Farg_Teckensnitt", arende.farg || "");
    setTextIfPresent(form, "Material", arende.material || "");
    setTextIfPresent(form, "Nuvarande text", arende.nuvarandeText || "");
    setTextIfPresent(form, "Dekor", arende.dekor || "");
    setTextIfPresent(form, "Tillbehor", arende.tillbehor || "");
    setTextIfPresent(form, "Totalpris", arende.pris || " ");
    setTextIfPresent(form, "Datum", arende.datum || "");
    setTextIfPresent(form, "Gravrattsinnehavare", arende.gravrattsinnehavare || "");
    setTextIfPresent(form, "Text3", commentString || "");

    if (arende.fakturaTillDodsbo) checkIfPresent(form, "Check Box10");
    if (arende.GRO) checkIfPresent(form, "Check Box20");

    if (hasNyinskription) checkIfPresent(form, "Check Box18");
    if (hasRengöring) checkIfPresent(form, "Check Box5");
    if (hasStabilisering) checkIfPresent(form, "Check Box6");
    if (hasTypeId(arende.arendeTyp, "forgyllning") || getTypes(arende.arendeTyp).includes("Förgyllning")) {
      checkIfPresent(form, "Check Box7");
    }

    if (arende.forsankt === "Försänkt") checkIfPresent(form, "Check Box23");
    if (arende.forsankt === "Förhöjd") checkIfPresent(form, "Check Box24");
  }

  form.acroForm.dict.set(PDFName.of("NeedAppearances"), PDFBool.True);

  // Drop Stockholm cover page after fields are filled, before save.
  if (dropCoverPage && pdfDoc.getPageCount() > 1) {
    pdfDoc.removePage(0);
  }

  const filledPdfBytes = await pdfDoc.save({ updateFieldAppearances: false });
  return { pdfBytes: filledPdfBytes, formName, isStockholm, arende };
}

/** Drop first page (Stockholm cover). */
export async function dropFirstPage(pdfBytes) {
  const doc = await PDFDocument.load(pdfBytes);
  if (doc.getPageCount() > 1) {
    doc.removePage(0);
  }
  return doc.save({ updateFieldAppearances: false });
}

/** Merge form PDF bytes then skiss PDF bytes into one document. */
export async function mergePdfs(formBytes, skissBytes) {
  const merged = await PDFDocument.create();
  const formDoc = await PDFDocument.load(formBytes);
  const skissDoc = await PDFDocument.load(skissBytes);

  const formPages = await merged.copyPages(formDoc, formDoc.getPageIndices());
  formPages.forEach((p) => merged.addPage(p));

  const skissPages = await merged.copyPages(skissDoc, skissDoc.getPageIndices());
  skissPages.forEach((p) => merged.addPage(p));

  return merged.save();
}
