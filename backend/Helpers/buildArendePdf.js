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

/**
 * Fill the ärende PDF template.
 * @returns {{ pdfBytes: Uint8Array, formName: string, isStockholm: boolean }}
 */
export async function buildArendePdf(db, arendeId, { asType, includeComments = true } = {}) {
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
    form.getTextField("Avlidnes_Namn").setText(arende.avlidenNamn || "");
    form.getTextField("Bestallarens_Namn").setText(arende.bestallare || "");
    form.getTextField("Adress").setText(arende.adress || "");
    form.getTextField("Postadress").setText(arende.ort || "");
    form.getTextField("Post Nr").setText(arende.postnummer || "");
    form.getTextField("Material").setText(arende.material || "");
    form.getTextField("Totalpris").setText(arende.pris || " ");
    form.getTextField("Tillbehor").setText(arende.tillbehor || "");
    form.getTextField("Fodelsedatum").setText(arende.fodelseDatum || "");
    form.getTextField("Dodsdatum").setText(arende.dodsDatum || "");
    form.getTextField("Model").setText(arende.modell || "");
    form.getTextField("Typsnitt").setText(arende.typsnitt || "");
    form.getTextField("Farg_Teckensnitt").setText(arende.farg || "");
    form.getTextField("Dekor").setText(arende.dekor || "");
    form.getTextField("Ev_Antal_Platser_For_Ytterligare_Namn").setText(arende.platsForFlerNamn || "");
    form.getTextField("Minnesord").setText(arende.minnesord || "");
    form.getTextField("Framsida").setText(arende.framsida || "");
    form.getTextField("Kanter").setText(arende.kanter || "");
    form.getTextField("Telefon").setText(arende.tel || "");
    form.getTextField("Epost").setText(arende.email || "");
    form.getTextField("Kyrkogard").setText(arende.kyrkogard || "");
    form.getTextField("Kvarter").setText(arende.kvarter || "");
    form.getTextField("Platsnummer").setText(arende.gravnummer || "");
    if (formName !== "form_sthlm.pdf" && formName !== "form_sthlm_new1.pdf") {
      form.getTextField("Beskriva socklen").setText(arende.sockelBearbetning || "");
      form.getTextField("Kvarter_Platsnummer").setText(arende.beteckning || "");
      form.getTextField("Text3").setText(commentString || "");
    }
    if (formName === "form_sthlm.pdf") {
      form.getTextField("Ovrigt").setText(commentString || "");
    }
    form.getTextField("Datum").setText(arende.datum || "");
    form.getTextField("Gravrattsinnehavare").setText(arende.gravrattsinnehavare || "");

    if (arende.sockel) form.getCheckBox("Check Box16").check();
    if (arende.staende) form.getCheckBox("Check Box18").check();
    if (!arende.staende) form.getCheckBox("Check Box19").check();
    if (arende.GRO) form.getCheckBox("Check Box20").check();
    if (arende.fakturaTillDodsbo) form.getCheckBox("Check Box10").check();
    if (arende.forsankt === "Försänkt") form.getCheckBox("Check Box23").check();
    if (arende.forsankt === "Förhöjd") form.getCheckBox("Check Box24").check();

    if (formName === "form_sthlm_new1.pdf") {
      form.getTextField("Postnummer och postadress").setText(`${arende.postnummer} ${arende.ort}`);
      form.getTextField("Gravanordningens beskaffenhet").setText(`${arende.staende === 1 ? "Stående" : ""}`);
      form.getTextField("Kanter_och_baksida").setText(`Sidor: ${arende.kanter} Baksida: ${arende.framsida}`);
      form.getTextField("Typsnitt m.m").setText(
        `${arende.farg ?? ""} ${arende.typsnitt ?? ""} ${!arende.forsankt ? "" : arende.forsankt == "Förhöjd/Försänkt" ? "Försänkt" : arende.forsankt}`
      );
    }
  } else {
    form.getTextField("Avlidnes_Namn").setText(arende.avlidenNamn || "");
    form.getTextField("Fodelsedatum").setText(arende.fodelseDatum || "");
    form.getTextField("Dodsdatum").setText(arende.dodsDatum || "");
    form.getTextField("Bestallarens_Namn").setText(arende.bestallare || "");
    form.getTextField("Adress").setText(arende.adress || "");
    form.getTextField("Postadress").setText(arende.ort || "");
    form.getTextField("Post Nr").setText(arende.postnummer || "");
    form.getTextField("Telefon").setText(arende.tel || "");
    form.getTextField("Epost").setText(arende.email || "");
    form.getTextField("Kyrkogard").setText(arende.kyrkogard || "");
    form.getTextField("Kvarter").setText(arende.kvarter || "");
    form.getTextField("Platsnummer").setText(arende.gravnummer || "");
    form.getTextField("Typsnitt").setText(arende.typsnitt || "");
    form.getTextField("Farg_Teckensnitt").setText(arende.farg || "");
    form.getTextField("Material").setText(arende.material || "");
    form.getTextField("Nuvarande text").setText(arende.nuvarandeText || "");
    form.getTextField("Dekor").setText(arende.dekor || "");
    form.getTextField("Tillbehor").setText(arende.tillbehor || "");
    form.getTextField("Totalpris").setText(arende.pris || " ");
    form.getTextField("Datum").setText(arende.datum || "");
    form.getTextField("Gravrattsinnehavare").setText(arende.gravrattsinnehavare || "");
    form.getTextField("Text3").setText(commentString || "");

    if (arende.fakturaTillDodsbo) form.getCheckBox("Check Box10").check();
    if (arende.GRO) form.getCheckBox("Check Box20").check();

    if (hasNyinskription) form.getCheckBox("Check Box18").check();
    if (hasRengöring) form.getCheckBox("Check Box5").check();
    if (hasStabilisering) form.getCheckBox("Check Box6").check();
    if (hasTypeId(arende.arendeTyp, "forgyllning") || getTypes(arende.arendeTyp).includes("Förgyllning")) {
      form.getCheckBox("Check Box7").check();
    }

    if (arende.forsankt === "Försänkt") form.getCheckBox("Check Box23").check();
    if (arende.forsankt === "Förhöjd") form.getCheckBox("Check Box24").check();
  }

  form.acroForm.dict.set(PDFName.of("NeedAppearances"), PDFBool.True);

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
