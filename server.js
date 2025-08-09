const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// Optional: supabase support (only used if SUPABASE_URL + SUPABASE_KEY are set)
let supabase = null;
let useSupabase = false;
try {
  const { createClient } = require('@supabase/supabase-js');
  const SUPABASE_URL = process.env.SUPABASE_URL || '';
  const SUPABASE_KEY = process.env.SUPABASE_KEY || '';
  const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'maestra';
  if (SUPABASE_URL && SUPABASE_KEY) {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    useSupabase = true;
    console.log('Supabase storage enabled (bucket: ' + SUPABASE_BUCKET + ')');
  }
} catch (e) {
  // supabase not installed or not configured - that's fine
}

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } });
const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'resemin123';
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'maestra';

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);

// Utility: parse excel buffer to JSON (first sheet)
function parseExcelBuffer(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return json;
}

// Serve static files (index.html, admin.html, style.css are in project root)
app.use(express.static(path.join(__dirname)));

// Upload endpoint (admin only)
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    const user = (req.body.user || '').toString();
    const pass = (req.body.pass || '').toString();
    if (user !== ADMIN_USER || pass !== ADMIN_PASS) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });

    const buffer = req.file.buffer;

    if (useSupabase && supabase) {
      // Upload to Supabase Storage (bucket must exist)
      const filename = 'maestra.xlsx';
      const { data, error } = await supabase.storage.from(SUPABASE_BUCKET).upload(filename, buffer, { upsert: true, contentType: req.file.mimetype });
      if (error) {
        console.error('Supabase upload error', error);
        return res.status(500).json({ error: 'Error subiendo a Supabase' });
      }
    } else {
      // Save locally (works when you run the server on a VM or Render)
      fs.writeFileSync(path.join(UPLOADS_DIR, 'maestra.xlsx'), buffer);
    }

    const json = parseExcelBuffer(buffer);
    return res.json({ ok: true, rows: json.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Error procesando archivo' });
  }
});

// Data endpoint - returns the parsed rows
app.get('/api/data', async (req, res) => {
  try {
    let buffer = null;
    if (useSupabase && supabase) {
      // Download from Supabase
      const filename = 'maestra.xlsx';
      const { data, error } = await supabase.storage.from(SUPABASE_BUCKET).download(filename);
      if (error) {
        console.error('Supabase download error', error);
        return res.status(500).json({ error: 'No se pudo descargar archivo desde Supabase' });
      }
      // data is a ReadableStream/Blob - convert to buffer
      const arrayBuffer = await data.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else {
      const fp = path.join(UPLOADS_DIR, 'maestra.xlsx');
      if (!fs.existsSync(fp)) return res.status(404).json({ error: 'No hay archivo subido aún. Sube uno desde /admin.html' });
      buffer = fs.readFileSync(fp);
    }

    const json = parseExcelBuffer(buffer);
    return res.json({ rows: json });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Error leyendo datos' });
  }
});

// Fallback - serve index
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  console.log(`Admin default user: ${ADMIN_USER}`);
});
