import express from 'express';
import sqlite3 from "sqlite3";
import { open } from 'sqlite';
import cors from 'cors';
import authRouter from "./auth.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import 'dotenv/config'; 
import fs from "fs";
import { PDFDocument, PDFName, PDFBool } from "pdf-lib";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from 'cookie-parser';
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from "./R2Client.js";
import getTypes from "./Helpers/getTypes.js";
import {
  hasTypeId,
  normalizeArendeTypToIds,
  tokenToTypeId,
} from "./Helpers/arendeTypIds.js";
import { sendMail } from "./mail.js";

const API_URL = process.env.API_URL || "http://localhost:3000";

const R2_BUCKET = "ticketing-images"

const app = express();
app.use(cors({
  origin: [`${API_URL}`, "http://localhost:3000", "http://localhost:5173"],
  methods: ["GET","POST","PUT","DELETE"],
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

function authenticateToken(req, res, next) {
    let token = null;
    const authHeader = req.headers['authorization'];
    token = authHeader && authHeader.split(' ')[1]; // Expect "Bearer <token>"

    // 2. OR check query token in URLs like /arendepdf/1?token=abc
    if (!token && req.query.token) token = req.query.token;


    if (!token) return res.sendStatus(401); // Unauthorized

    jwt.verify(token, process.env.JWT_SECRET || "supersecret", (err, user) => {
        if (err){
            return res.sendStatus(403); // Forbidden
          }
        req.user = user; // attach decoded user info to request
        next();
    });
}

const db = await open({
    filename: "/data/database.db",
    driver: sqlite3.Database
});

app.use("/auth", authRouter(db));

await db.exec(`
  CREATE TABLE IF NOT EXISTS kyrkogardar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    namn TEXT,
    kontaktperson TEXT,
    email TEXT,
    telefonnummer TEXT,
    address TEXT,
    ort TEXT,
    postnummer INTEGER,
    kyrkogard_grupp TEXT,
    regler TEXT
  );
`);

await db.exec( `
  CREATE TABLE IF NOT EXISTS arenden (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    datum TEXT,
    arendeTyp TEXT,
    avlidenNamn TEXT,
    fodelseDatum TEXT,
    dodsDatum TEXT,
    fakturaTillDodsbo INTEGER,
    bestallare TEXT,
    adress TEXT,
    ort TEXT,
    postnummer TEXT,
    tel TEXT,
    email TEXT,
    kyrkogard TEXT,
    kvarter TEXT,
    gravnummer TEXT,
    modell TEXT,
    material TEXT,
    symboler TEXT,
    beteckning TEXT,
    framsida TEXT,
    kanter TEXT,
    sockelBearbetning TEXT,
    typsnitt TEXT,
    forsankt TEXT,
    farg TEXT,
    dekor TEXT,
    platsForFlerNamn TEXT,
    minnesord TEXT,
    pris TEXT,
    tillbehor TEXT,
    sockel INTEGER,
    staende INTEGER,
    GRO INTEGER,
    status TEXT,
    gravrattsinnehavare TEXT,
    ursprung TEXT,
    nuvarandeText TEXT,
    signerad INTEGER,
    fakturerad INTEGER,
    artiklar TEXT,
    godkannanden TEXT,
    ansokan TEXT,
    attr TEXT
  );
`);

try {
  await db.exec(`ALTER TABLE arenden ADD COLUMN attr TEXT;`);
} catch (err) {
  if (!String(err.message).includes("duplicate column")) {
    throw err;
  }
}

await db.exec(`
  CREATE TABLE IF NOT EXISTS kunder (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bestallare TEXT,
    email TEXT,
    telefonnummer TEXT,
    address TEXT
  );
`)

await db.exec(`
  CREATE TABLE IF NOT EXISTS godkannanden (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    arendeID INTEGER,
    godkannare TEXT,
    datum TEXT,
    kalla TEXT
  );
`)

await db.exec(`
  CREATE TABLE IF NOT EXISTS kommentarer (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    arendeID INTEGER,
    innehall TEXT,
    tagged_users TEXT,
    seen INTEGER
  );
`)

await db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password_hash TEXT
  );
`);

await db.exec(`
  CREATE TABLE IF NOT EXISTS leveranser (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    namn TEXT,
    leverantor TEXT,
    innehall TEXT,
    arenden TEXT,
    status TEXT
  );
`);

await db.exec(`
  CREATE TABLE IF NOT EXISTS komponenter (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    arendeID INTEGER,
    leveransID INTEGER,
    body TEXT
    )
  `
)

await db.exec(`
  CREATE TABLE IF NOT EXISTS traces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  arendeID INTEGER,
  body TEXT,
  time TEXT
  )
  `)

await db.exec(`
  CREATE TABLE IF NOT EXISTS stenar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  namn TEXT,
  info TEXT
  );
  ` 
);

await db.exec(`
  CREATE TABLE IF NOT EXISTS stenObjekt (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attr TEXT
  );
`);

await db.exec(`
  CREATE TABLE IF NOT EXISTS tillbehor (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attr TEXT
  );
`);

await db.exec(`CREATE TABLE IF NOT EXISTS bilder (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    arendeID INTEGER,
    key TEXT,
    attr TEXT
)`)

try {
  await db.exec(`ALTER TABLE bilder ADD COLUMN attr TEXT;`);
} catch (err) {
  if (!String(err.message).includes("duplicate column")) {
    throw err;
  }
}

await db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT
  );
`)

app.post("/api/upload-url", authenticateToken, async (req, res) => {
  const { arendeID, fileType } = req.body;

  const ext = fileType.split("/")[1];
  const key = `arenden/${arendeID}/${Date.now()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: key,
    ContentType: fileType
  });


  const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 60 });

  res.json({
    uploadUrl,
    key
  });
});

app.post("/bilder", authenticateToken, async (req, res) => {
  const { arendeID, key, attr } = req.body;
  const attrObj = attr && typeof attr === "object" && !Array.isArray(attr) ? attr : {};

  const result = await db.run(`
    INSERT INTO bilder (arendeID, key, attr)
    VALUES( ?, ?, ?)
    `, [arendeID, key, JSON.stringify(attrObj)])

  const newBild = {
    id: result.lastID,
    arendeID,
    key,
    attr: attrObj,
  };

  res.json(newBild)
})

app.post("/kyrkogardar", authenticateToken,  async (req, res) => {
    const { namn, kontaktperson, email, telefonnummer, address, ort, postnummer, kyrkogard_grupp, regler } = req.body;

    const result = await db.run(`
        INSERT INTO kyrkogardar (namn, kontaktperson, email, telefonnummer, address, ort, postnummer, kyrkogard_grupp, regler)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [namn, kontaktperson, email, telefonnummer, address, ort, postnummer, kyrkogard_grupp, JSON.stringify(regler)]);

    const newKyrkogard = {
        id: result.lastID,
        namn,
        kontaktperson,
        email,
        telefonnummer,
        address,
        ort,
        postnummer,
        kyrkogard_grupp,
        regler
    };

    res.json(newKyrkogard);
});


app.post("/arenden", authenticateToken, async (req, res) => {
    const {datum, arendeTyp: arendeTypRaw, avlidenNamn, fodelseDatum, dodsDatum, fakturaTillDodsbo, bestallare, adress, ort, postnummer, tel, email, kyrkogard, kvarter, gravnummer, modell, material, symboler, beteckning, framsida, kanter, sockelBearbetning, typsnitt, forsankt, farg, dekor, platsForFlerNamn, minnesord, pris, tillbehor, sockel, staende, GRO, status, gravrattsinnehavare, ursprung, nuvarandeText, signerad, fakturerad, artiklar, godkannanden, ansokan, attr}  = req.body;
    const arendeTyp = normalizeArendeTypToIds(arendeTypRaw);
    const artiklarObj = artiklar && typeof artiklar === "object" ? artiklar : {};
    const godkannandenArr = Array.isArray(godkannanden) ? godkannanden : [];
    const ansokanArr = Array.isArray(ansokan) ? ansokan : [];
    const attrObj = attr && typeof attr === "object" && !Array.isArray(attr) ? attr : {};
    const result = await db.run (`
        INSERT INTO arenden (datum, arendeTyp, avlidenNamn, fodelseDatum, dodsDatum, fakturaTillDodsbo, bestallare, adress, ort, postnummer, tel, email, kyrkogard, kvarter, gravnummer, modell, material, symboler, beteckning, framsida, kanter, sockelBearbetning, typsnitt, forsankt, farg, dekor, platsForFlerNamn, minnesord, pris, tillbehor, sockel, staende, GRO, status, gravrattsinnehavare, ursprung, nuvarandeText, signerad, fakturerad, artiklar, godkannanden, ansokan, attr)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        `, [datum, arendeTyp, avlidenNamn, fodelseDatum, dodsDatum, fakturaTillDodsbo, bestallare, adress, ort, postnummer, tel, email, kyrkogard, kvarter, gravnummer, modell, material, symboler, beteckning, framsida, kanter, sockelBearbetning, typsnitt, forsankt, farg, dekor, platsForFlerNamn, minnesord, pris, tillbehor, sockel, staende, GRO, status, gravrattsinnehavare, ursprung, nuvarandeText, signerad, fakturerad, JSON.stringify(artiklarObj), JSON.stringify(godkannandenArr), JSON.stringify(ansokanArr), JSON.stringify(attrObj)]);
    
    const newArende = {
        id: result.lastID,
        datum,
        arendeTyp,
        avlidenNamn,
        fodelseDatum,
        dodsDatum,
        fakturaTillDodsbo, 
        bestallare, 
        adress, 
        ort, 
        postnummer, 
        tel, 
        email, 
        kyrkogard, 
        kvarter, 
        gravnummer, 
        modell, 
        material, 
        symboler, 
        beteckning, 
        framsida, 
        kanter, 
        sockelBearbetning, 
        typsnitt, 
        forsankt,
        farg, 
        dekor, 
        platsForFlerNamn, 
        minnesord, 
        pris,
        tillbehor,
        sockel,
        staende,
        GRO,
        status,
        gravrattsinnehavare,
        ursprung, 
        nuvarandeText,
        signerad,
        fakturerad,
        artiklar: artiklarObj,
        godkannanden: godkannandenArr,
        ansokan: ansokanArr,
        attr: attrObj,
    };

    res.json(newArende);
})

app.post("/kunder", authenticateToken, async (req, res) => {
    const {bestallare, email, telefonnummer, address} = req.body;
    const result = await db.run (`
        INSERT INTO kunder (bestallare, email, telefonnummer, address)
        VALUES (?, ?, ?, ?)
    `,[bestallare, email, telefonnummer, address]);

    const newKund = {
        id: result.lastID,
        bestallare,
        email,
        telefonnummer,
        address
    };

    res.json(newKund);
})

app.post("/godkannanden", authenticateToken, async(req,res) => {
    const {arendeID, godkannare, datum, kalla} = req.body;
    const result = await db.run(`
        INSERT INTO godkannanden (arendeID, godkannare, datum, kalla)
        VALUES(?,?,?,?)
        `,[arendeID, godkannare, datum, kalla]);
    const newGodkannande = {
        id: result.lastID,
        arendeID,
        godkannare,
        datum,
        kalla
    };

    res.json(newGodkannande)
    })

app.post("/kommentarer", authenticateToken, async(req,res) => {
  const {arendeID, innehall, tagged_users, seen} = req.body;
  const result = await db.run(`
    INSERT INTO kommentarer(arendeID, innehall, tagged_users, seen)
    VALUES(?,?,?,?)
    `,[arendeID, innehall, tagged_users, seen])
  const newKommentar = {
    id: result.lastID,
    arendeID,
    innehall,
    tagged_users,
    seen
  };

  res.json(newKommentar)
})

app.post("/leveranser", authenticateToken, async(req,res) => {
  const {namn, leverantor, innehall, arenden, status} = req.body;
  const result = await db.run(`
    INSERT INTO leveranser(namn, leverantor, innehall, arenden, status)
    VALUES(?,?,?,?,?)
    `,[namn, leverantor, JSON.stringify(innehall), JSON.stringify(arenden), status])
  const newLeverans = {
    id: result.lastID,
    namn, 
    leverantor, 
    innehall, 
    arenden, 
    status
  };

  res.json(newLeverans)
})

app.post("/komponenter", authenticateToken, async(req, res) => {
  const {arendeID, leveransID, body} = req.body;
  const result = await db.run(`
    INSERT INTO komponenter(arendeID, leveransID, body)
    VALUES(?,?,?)
    `, [arendeID, leveransID, JSON.stringify(body)])
    const newKomponent = {
      id: result.lastID,
      arendeID,
      leveransID,
      body
    };
    
    res.json(newKomponent)
})

app.post("/traces", authenticateToken, async(req, res) => {
const {arendeID, body, time} = req.body;
const result = await db.run(`
  INSERT INTO traces(arendeID, body, time)
  VALUES(?,?,?)
  `, [arendeID, body, time])
  const newTrace = {
    id: result.lastID,
    arendeID,
    body,
    time
  };

  res.json(newTrace)
})

app.post("/stenar", authenticateToken, async(req, res) => {
  const {namn, info} = req.body;
  const result = await db.run (`
    INSERT INTO stenar(namn, info)
    VALUES(?,?)`
  , [namn, info])
  const newSten = {
    id: result.lastID,
    namn,
    info
  };

  res.json(newSten)
})

app.post("/stenObjekt", authenticateToken, async (req, res) => {
  const attr = req.body.attr ?? req.body;
  const attrJson = JSON.stringify(attr);
  const result = await db.run(
    `INSERT INTO stenObjekt(attr) VALUES(?)`,
    [attrJson]
  );
  res.json({
    id: result.lastID,
    attr,
  });
})

app.post("/tillbehor", authenticateToken, async (req, res) => {
  const attr = req.body.attr ?? req.body;
  const attrJson = JSON.stringify(attr);
  const result = await db.run(
    `INSERT INTO tillbehor(attr) VALUES(?)`,
    [attrJson]
  );
  res.json({
    id: result.lastID,
    attr,
  });
})

app.get("/kyrkogardar", authenticateToken, async (req, res) => {
    const rows =  await db.all("SELECT * FROM kyrkogardar");

    const kyrkogardar = rows.map(row => ({
      ...row,
      regler: JSON.parse(row.regler || "[]")
    }))
    res.json(kyrkogardar);
})

app.get("/bilder", authenticateToken, async (req, res) => {
  const rows = await db.all("SELECT * FROM bilder");
  const bilder = rows.map((row) => {
    const attr = parseJsonColumn(row.attr, {});
    return {
      ...row,
      attr: attr && typeof attr === "object" && !Array.isArray(attr) ? attr : {},
    };
  });
  res.json(bilder);
})

function parseJsonColumn(raw, fallback) {
  if (raw && typeof raw === "object") return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function stringifyJsonField(value, emptyObjectFallback = false) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return JSON.stringify(value);
  if (value && typeof value === "object") return JSON.stringify(value);
  return JSON.stringify(emptyObjectFallback ? {} : []);
}

app.get("/arenden", authenticateToken, async (req, res) => {
    const rows = await db.all("SELECT * FROM arenden")
    const arenden = rows.map((row) => {
      const artiklar = parseJsonColumn(row.artiklar, {});
      const godkannanden = parseJsonColumn(row.godkannanden, []);
      const ansokan = parseJsonColumn(row.ansokan, []);
      const attr = parseJsonColumn(row.attr, {});
      return {
        ...row,
        artiklar: artiklar && typeof artiklar === "object" && !Array.isArray(artiklar) ? artiklar : {},
        godkannanden: Array.isArray(godkannanden) ? godkannanden : [],
        ansokan: Array.isArray(ansokan) ? ansokan : [],
        attr: attr && typeof attr === "object" && !Array.isArray(attr) ? attr : {},
      };
    });
    res.json(arenden);
})

app.get("/kunder", authenticateToken, async (req, res) => {
    const kunder = await db.all("SELECT * FROM kunder")
    res.json(kunder);
})

app.get("/godkannanden", authenticateToken, async (req, res) => {
    const godkannanden = await db.all("SELECT * FROM godkannanden")
    res.json(godkannanden);
})

app.get("/kommentarer", authenticateToken, async(req, res) => {
  const kommentarer = await db.all("SELECT * FROM kommentarer")
  res.json(kommentarer);
})

app.get("/users", authenticateToken, async (req, res) => {
    const users = await db.all("SELECT * FROM users");
    res.json(users);
});

app.get("/leveranser", authenticateToken, async (req, res) => {
  const rows = await db.all("SELECT * FROM leveranser");

  const leveranser = rows.map(row => ({
    ...row,
    innehall: JSON.parse(row.innehall || "[]"),
    arenden: JSON.parse(row.arenden || "[]")
  }));

  res.json(leveranser);
});

app.get("/komponenter", authenticateToken, async (req, res) => {
  const rows = await db.all("SELECT * FROM komponenter")

  const komponenter = rows.map(row => ({
    ...row,
    body: JSON.parse(row.body || "{}")
  }));

  res.json(komponenter)
})

app.get("/traces", authenticateToken, async (req, res) => {
    const traces = await db.all("SELECT * FROM traces");
    res.json(traces);
});

app.get("/stenar", authenticateToken, async (req, res) => {
  const stenar = await db.all("SELECT * FROM stenar")
  res.json(stenar);
})

app.get("/stenObjekt", authenticateToken, async (req, res) => {
  const rows = await db.all("SELECT * FROM stenObjekt");
  const stenObjekt = rows.map((row) => ({
    ...row,
    attr: typeof row.attr === "string" ? JSON.parse(row.attr || "{}") : (row.attr || {}),
  }));
  res.json(stenObjekt);
})

app.get("/tillbehor", authenticateToken, async (req, res) => {
  const rows = await db.all("SELECT * FROM tillbehor");
  const tillbehor = rows.map((row) => ({
    ...row,
    attr: typeof row.attr === "string" ? JSON.parse(row.attr || "{}") : (row.attr || {}),
  }));
  res.json(tillbehor);
})

/** Parse a settings row value column into an object. */
function parseSettingsValue(raw) {
  if (raw == null) return {};
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

/**
 * GET /settings → { priceConfig: {...}, ... }
 * so callers can do settings.priceConfig.NYINSKRIPTION_STANDARD
 */
app.get("/settings", authenticateToken, async (req, res) => {
  try {
    const rows = await db.all("SELECT key, value FROM settings");
    const settings = {};
    for (const row of rows) {
      settings[row.key] = parseSettingsValue(row.value);
    }
    res.json(settings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch settings" });
  }
});

app.get("/settings/:key", authenticateToken, async (req, res) => {
  const { key } = req.params;
  try {
    const row = await db.get("SELECT key, value, updated_at FROM settings WHERE key = ?", key);
    if (!row) {
      return res.status(404).json({ error: `Setting "${key}" not found` });
    }
    res.json({
      key: row.key,
      value: parseSettingsValue(row.value),
      updated_at: row.updated_at,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch setting" });
  }
});

/**
 * PUT /settings/:key
 * Body may be the JSON doc itself, or { value: <doc> }.
 * Upserts the keyed document.
 */
app.put("/settings/:key", authenticateToken, async (req, res) => {
  const { key } = req.params;
  const value =
    req.body && Object.prototype.hasOwnProperty.call(req.body, "value")
      ? req.body.value
      : req.body;

  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return res.status(400).json({ error: "Body must be a JSON object" });
  }

  const updatedAt = new Date().toISOString();
  try {
    await db.run(
      `INSERT INTO settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at`,
      [key, JSON.stringify(value), updatedAt]
    );
    res.json({ key, value, updated_at: updatedAt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update setting" });
  }
});


app.delete("/kyrkogardar/:id", authenticateToken, async (req, res) => {
    const {id} = req.params;

    await db.run("DELETE FROM kyrkogardar WHERE id = ?", id);

    res.json({ message: `Kyrkogard with ID ${id} deleted` });
});

app.delete("/arenden/:id", authenticateToken, async (req, res) => {
    const {id} = req.params;

    await db.run("DELETE FROM arenden WHERE id = ?", id);

    res.json({message: `Ärende with ID ${id} deleted`})
})

app.delete("/kunder/:id", authenticateToken, async (req, res) => {
    const {id} = req.params;

    await db.run ("DELETE FROM kunder WHERE id = ?", id);
    
    res.json({message: `Kund with ID ${id} deleted`})
})

app.delete("/godkannanden/:id", authenticateToken, async(req, res) => {
    const {id} = req.params;

    await db.run ("DELETE FROM godkannanden WHERE id = ?", id);

    res.json({message: `Godkannande with ID ${id} deleted` })
})

app.delete("/kommentarer/:id", authenticateToken, async(req, res) => {
  const {id} = req.params;

  await db.run ("DELETE FROM kommentarer WHERE id = ?", id);

  res.json({message: `Kommentar with ID ${id} deleted`  })
})

app.delete("/leveranser/:id", authenticateToken, async(req, res) => {
  const {id} = req.params;

  await db.run ("DELETE FROM leveranser WHERE id = ?", id);

  res.json({message: `Leverans with ID ${id} deleted`  })
})

app.delete("/komponenter/:id", authenticateToken, async(req, res) => {
  const {id} = req.params;

  await db.run ("DELETE FROM komponenter WHERE id = ?", id);

  res.json({message: `Leverans with ID ${id} deleted`})
})

app.delete("/traces/:id", authenticateToken, async(req, res) => {
  const {id} = req.params;

  await db.run ("DELETE FROM traces WHERE id = ?", id);

  res.json({message: `Leverans with ID ${id} deleted`})
})


app.delete("/stenar/:id", authenticateToken, async(req, res) => {
  const {id} = req.params;

  await db.run ("DELETE FROM stenar WHERE id = ?", id);

  res.json({message: `Sten with ID ${id} deleted`})
})

app.delete("/stenObjekt/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;

  await db.run("DELETE FROM stenObjekt WHERE id = ?", id);

  res.json({ message: `StenObjekt with ID ${id} deleted` });
})

app.delete("/tillbehor/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;

  await db.run("DELETE FROM tillbehor WHERE id = ?", id);

  res.json({ message: `Tillbehor with ID ${id} deleted` });
})

app.put("/kyrkogardar/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { namn, kontaktperson, email, telefonnummer, address, ort, postnummer, kyrkogard_grupp, regler } = req.body;

  try {
    await db.run(
      `UPDATE kyrkogardar 
       SET namn = ?, kontaktperson = ?, email = ?, telefonnummer = ?, address = ?, ort = ?, postnummer = ?, kyrkogard_grupp = ?, regler = ?
       WHERE id = ?`,
      [namn, kontaktperson, email, telefonnummer, address, ort, postnummer, kyrkogard_grupp, JSON.stringify(regler ?? []), id]
    );

    res.json({ message: `Kyrkogård with ID ${id} updated successfully` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update kyrkogård" });
  }
});


app.put("/arenden/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const fields = { ...req.body };

  try {
    if (Object.prototype.hasOwnProperty.call(fields, "arendeTyp")) {
      fields.arendeTyp = normalizeArendeTypToIds(fields.arendeTyp);
    }
    if (Object.prototype.hasOwnProperty.call(fields, "artiklar")) {
      fields.artiklar = stringifyJsonField(fields.artiklar, true);
    }
    if (Object.prototype.hasOwnProperty.call(fields, "godkannanden")) {
      fields.godkannanden = stringifyJsonField(fields.godkannanden);
    }
    if (Object.prototype.hasOwnProperty.call(fields, "ansokan")) {
      fields.ansokan = stringifyJsonField(fields.ansokan);
    }
    if (Object.prototype.hasOwnProperty.call(fields, "attr")) {
      fields.attr = stringifyJsonField(fields.attr, true);
    }

    // Build a dynamic update query based on what fields are provided
    const columns = Object.keys(fields)
      .map((key) => `${key} = ?`)
      .join(", ");

    const values = Object.values(fields);
    values.push(id);

    await db.run(`UPDATE arenden SET ${columns} WHERE id = ?`, values);

    res.json({ message: `Ärende with ID ${id} updated successfully` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update ärende" });
  }
});

app.put("/kunder/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { bestallare, email, telefonnummer, address } = req.body;

  try {
    await db.run(
      `UPDATE kunder 
       SET bestallare = ?, email = ?, telefonnummer = ?, address = ?
       WHERE id = ?`,
      [bestallare, email, telefonnummer, address, id]
    );

    res.json({ message: `Kund with ID ${id} updated successfully` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update kund" });
  }
});

app.put("/godkannanden/:id", authenticateToken, async (req, res) => {
    const {id} = req.params;
    const {arendeID, godkannare, datum, kalla} = req.body;

    console.log(req.body)

    try {
        await db.run(
            `UPDATE godkannanden
            SET arendeID = ?, godkannare = ?, datum = ?, kalla = ?
            WHERE id = ?`,
            [arendeID, godkannare, datum, kalla, id]
        );
        res.json({message: `Godkännande with ID ${id} updated successfully`});
    } catch (err) {
        console.error(err);
        res.status(500).json({error: "Failed to update godkännande"})
    }
});

app.put("/kommentarer/:id", authenticateToken, async (req, res) => {
  const {id} = req.params;
  const{arendeID, innehall, tagged_users, seen} = req.body;

  try {
    await db.run(
      `UPDATE kommentarer
      SET arendeID = ?, innehall = ?, tagged_users = ?, seen = ?
      WHERE id = ?`,
      [arendeID, innehall, tagged_users, seen, id]
    );
    res.json({message: `Kommentar with ID ${id} updated successfully`})
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to update kommentarer"})
  }
});

app.put("/leveranser/:id", authenticateToken, async (req, res) => {
  const {id} = req.params;
  const{namn, leverantor, innehall, arenden, status} = req.body;

  try {
    await db.run(
      `UPDATE leveranser
      SET namn = ?, leverantor = ?, innehall = ?, arenden = ?, status = ?
      WHERE id = ?`,
      [namn, leverantor, JSON.stringify(innehall), JSON.stringify(arenden), status, id]
    );
    res.json({message: `Leverans with ID ${id} updated successfully`})
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to update leveranser"})
  }
});

app.put("/komponenter/:id", authenticateToken, async (req, res) => {
  const {id} = req.params;
  const {arendeID, leveransID, body} = req.body;

  try {
    await db.run(
      `UPDATE komponenter
      SET arendeID = ?, leveransID = ?, body = ?
      WHERE id = ?`,
      [arendeID, leveransID, JSON.stringify(body), id]
    );
    res.json({message: `Komponent with ID ${id} updated successfully`})
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to update komponenter"})
  }
})

app.put("/traces/:id", authenticateToken, async (req, res) => {
  const {id} = req.params;
  const {arendeID, body, time} = req.body;

  try {
    await db.run(
      `UPDATE traces
      SET arendeID = ?, body = ?, time = ?
      WHERE id = ?`,
      [arendeID, body, time, id]
    );
    res.json({message: `Trace with ID ${id} updated successfully`})
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to update traces"})
  }
})

app.put("/stenar/:id", authenticateToken, async (req, res) => {
  const {id} = req.params;
  const {namn, info} = req.body;

  try {
    await db.run(
      `UPDATE stenar
      SET namn = ?, info = ?
      WHERE id = ?`,
      [namn, info, id]
    );
    res.json({message: `Sten with ID ${id} updated successfully`})
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to update stenar"})
  }
})

app.put("/stenObjekt/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const attr = req.body.attr ?? req.body;

  try {
    await db.run(
      `UPDATE stenObjekt
      SET attr = ?
      WHERE id = ?`,
      [JSON.stringify(attr), id]
    );
    res.json({
      id: Number(id),
      attr,
      message: `StenObjekt with ID ${id} updated successfully`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update stenObjekt" });
  }
})

app.put("/tillbehor/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const attr = req.body.attr ?? req.body;

  try {
    await db.run(
      `UPDATE tillbehor
      SET attr = ?
      WHERE id = ?`,
      [JSON.stringify(attr), id]
    );
    res.json({
      id: Number(id),
      attr,
      message: `Tillbehor with ID ${id} updated successfully`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update tillbehor" });
  }
})

app.put("/bilder/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const attr = req.body.attr ?? req.body;

  try {
    await db.run(
      `UPDATE bilder
      SET attr = ?
      WHERE id = ?`,
      [JSON.stringify(attr), id]
    );
    res.json({
      id: Number(id),
      attr,
      message: `Bild with ID ${id} updated successfully`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update bild" });
  }
})



app.put("/users/:id", authenticateToken, async (req, res) => {
  const {id} = req.params;
  const{password} = req.body;
  const encrypted = await bcrypt.hash(password, 10);
  try {
    await db.run(
      `UPDATE users
      SET password_hash = ?
      WHERE id = ?`,
      [encrypted, id]
    );
    res.json({message: "Password updated successfully"})
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to update password"})
  }
});

app.get("/arendepdf/:arendeId", authenticateToken, async (req, res) => {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);

    const { arendeId } = req.params;

    //Get comment data from DB
    let commentString
    const comments = await db.all("SELECT * FROM kommentarer WHERE arendeID = ?", [arendeId])
    if (!comments || comments.length === 0){
      console.log("Inga kommentarer")
      commentString = " "
    } else {
      commentString = comments.length > 1 ? comments.map(c => c.innehall).join(", ") : comments[0].innehall ?? "";
      console.log(commentString)
    }

    // Get arende data from DB
    const arende = await db.get("SELECT * FROM arenden WHERE id = ?", [arendeId]);
    
    if (!arende) {
      return res.status(404).json({ error: "Ärende not found" });
    }

    // Optional override: fill as if this ticket were ny-sten (does not change DB)
    const asTypeRaw = req.query.asType
    const effectiveIsNySten =
      asTypeRaw != null && String(asTypeRaw) !== ''
        ? tokenToTypeId(asTypeRaw) === 'ny-sten'
        : hasTypeId(arende.arendeTyp, 'ny-sten')
    const hasNyinskription = hasTypeId(arende.arendeTyp, 'nyinskription')
    const hasStabilisering = hasTypeId(arende.arendeTyp, 'stabilisering')
    const hasRengöring = hasTypeId(arende.arendeTyp, 'rengoring')

    let formName;
  
    const kyrkogardar_stockholm = [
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
      "Järva begravningsplats"
    ];
    if (effectiveIsNySten && !kyrkogardar_stockholm.includes(arende.kyrkogard) && arende.kyrkogard !== "AAA") {
      formName = "form.pdf"
      console.log(arende.kyrkogard);
    } else if (kyrkogardar_stockholm.includes(arende.kyrkogard) && effectiveIsNySten){
      formName = "form_sthlm_new1.pdf"  
      console.log(arende.kyrkogard);
    } 
    else
      {
      formName = "form_ovrigt.pdf"
      console.log(arende.kyrkogard);
    }

    // Define the template path
    const templatePath = path.join(__dirname, "templates", formName);

    // Log template path
    console.log("Template Path:", templatePath);

    // Check if the file exists
    if (!fs.existsSync(templatePath)) {
      console.error("Template not found at path:", templatePath);
      return res.status(404).json({ error: "Template not found" });
    }

    // Read the PDF file
    let pdfBytes;
    try {
      pdfBytes = fs.readFileSync(templatePath);
      console.log("PDF file read successfully.");
    } catch (err) {
      console.error("Error reading PDF file:", err);
      return res.status(500).json({ error: "Failed to read PDF template" });
    }

    // Load the PDF document
    let pdfDoc;
    try {
      pdfDoc = await PDFDocument.load(pdfBytes);
      console.log("PDF loaded successfully.");
    } catch (err) {
      console.error("Error loading PDF document:", err);
      return res.status(500).json({ error: "Failed to load PDF document" });
    }

    // Get form from the PDF
    const form = pdfDoc.getForm();
    console.log("PDF FIELDS:", form.getFields().map(f => f.getName()));

    if (effectiveIsNySten){
    // Fill in the form fields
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
    if (formName !== "form_sthlm.pdf" && formName !== "form_sthlm_new1.pdf"){
    form.getTextField("Beskriva socklen").setText(arende.sockelBearbetning || "");
    form.getTextField("Kvarter_Platsnummer").setText(arende.beteckning || "");
    form.getTextField("Text3").setText(commentString || "");
    }
    if (formName === "form_sthlm.pdf"){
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
    
    if (formName === "form_sthlm_new1.pdf"){
      form.getTextField("Postnummer och postadress").setText(`${arende.postnummer} ${arende.ort}`);
      form.getTextField("Gravanordningens beskaffenhet").setText(`${arende.staende === 1 ? "Stående" : ""}`);
      form.getTextField("Kanter_och_baksida").setText(`Sidor: ${arende.kanter} Baksida: ${arende.framsida}`);
      form.getTextField("Typsnitt m.m").setText(`${arende.farg ?? ""} ${arende.typsnitt ?? ""} ${!arende.forsankt ? "" : arende.forsankt == "Förhöjd/Försänkt" ?  "Försänkt"  : arende.forsankt}`)
    }
    }

    else {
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
      form.getTextField("Material").setText(arende.material || "")
      form.getTextField("Nuvarande text").setText(arende.nuvarandeText || "");
      form.getTextField("Dekor").setText(arende.dekor || "");
      form.getTextField("Tillbehor").setText(arende.tillbehor || "");
      form.getTextField("Totalpris").setText(arende.pris || " ");
      form.getTextField("Datum").setText(arende.datum || "");
      form.getTextField("Gravrattsinnehavare").setText(arende.gravrattsinnehavare || ""); 
      form.getTextField("Text3").setText(commentString || "");

      //Handle checkboxes
      if (arende.fakturaTillDodsbo) form.getCheckBox("Check Box10").check();
      if (arende.GRO) form.getCheckBox("Check Box20").check();

      if (hasNyinskription) form.getCheckBox("Check Box18").check();
      if (hasRengöring) form.getCheckBox("Check Box5").check();
      if (hasStabilisering) form.getCheckBox("Check Box6").check();
      if (hasTypeId(arende.arendeTyp, 'forgyllning') || getTypes(arende.arendeTyp).includes('Förgyllning')) {
        form.getCheckBox("Check Box7").check();
      }

      if (arende.forsankt === "Försänkt") form.getCheckBox("Check Box23").check();
      if (arende.forsankt === "Förhöjd") form.getCheckBox("Check Box24").check();
    }
    // Keep Unicode (č, ć, etc.) in field values. Default Helvetica appearances
    // only support WinAnsi and would throw / replace these characters.
    // NeedAppearances asks the PDF viewer to redraw fields with a capable font.
    form.acroForm.dict.set(PDFName.of("NeedAppearances"), PDFBool.True);

    // Save the filled PDF
    let filledPdfBytes;
    try {
      filledPdfBytes = await pdfDoc.save({ updateFieldAppearances: false });
      console.log("PDF saved successfully.");
    } catch (err) {
      console.error("Error saving PDF:", err);
      return res.status(500).json({ error: "Failed to save filled PDF" });
    }

     // Set response headers for PDF download
    const raw = (arende.avlidenNamn ?? "arende").normalize("NFC");

    const fallback = raw
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/["\\]/g, "_");

    const encoded = encodeURIComponent(raw + ".pdf");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="file.pdf"; filename*=UTF-8''${encoded}`
    );
    
    // Send the PDF as response
    res.send(Buffer.from(filledPdfBytes));

  } catch (err) {
    console.error("General error:", err);
    res.status(500).json({ error: "Could not generate PDF" });
  }
});

app.post("/refresh-token", async (req, res) => {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) return res.sendStatus(401);

    jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        const newAccessToken = jwt.sign({ userId: user.userId }, process.env.JWT_SECRET, { expiresIn: '15m' });
        res.json({ accessToken: newAccessToken });
    });
});

app.get("/alter-table", async (req, res) => {
  try {
    const results = {};

    async function addAttrColumn(table) {
      try {
        await db.exec(`ALTER TABLE ${table} ADD COLUMN attr TEXT;`);
        results[table] = { added: true, skipped: false };
      } catch (err) {
        if (String(err.message).includes("duplicate column")) {
          results[table] = { added: false, skipped: true };
        } else {
          throw err;
        }
      }
    }

    await addAttrColumn("arenden");
    await addAttrColumn("bilder");

    console.log("alter-table:", results);
    res.status(200).json(results);
  } catch (err) {
    console.error("Error altering table:", err.message);
    res.status(500).json({ error: "Failed to alter table", details: err.message });
  }
});

app.get("/backup/database", authenticateToken, async (req, res) => {
  try {
    const dbPath = "/data/database.db"; // adjust if your volume uses a different path

    if (!fs.existsSync(dbPath)) {
      return res.status(404).json({ error: "Database not found" });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `backup-${timestamp}.db`;

    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    const stream = fs.createReadStream(dbPath);
    stream.pipe(res);

    stream.on("error", (err) => {
      console.error("Backup stream error:", err);
      res.status(500).end();
    });

  } catch (err) {
    console.error("Backup error:", err);
    res.status(500).json({ error: "Failed to create backup" });
  }
});


app.post("/arenden/:id/say-hi", authenticateToken, async (req, res) => {
  try {
    const arende = await db.get("SELECT * FROM arenden WHERE id = ?", [req.params.id]);
    if (!arende) {
      return res.status(404).json({ error: "Ärende not found" });
    }

    const to = (arende.email || "").trim();
    if (!to) {
      return res.status(400).json({ error: "Ärendet saknar e-postadress" });
    }

    await sendMail({
      to,
      subject: `Test: Say hi – ärende #${arende.id}`,
      text: "Hi",
    });

    res.json({ ok: true, to });
  } catch (err) {
    console.error("say-hi email failed", err);
    res.status(500).json({ error: err.message || "Failed to send email" });
  }
});

const PORT = process.env.PORT || 5000;
try {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
} catch (err) {
    console.error("Server failed to start:", err);
}



