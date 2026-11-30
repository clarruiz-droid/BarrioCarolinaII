const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');
const CARTONES_JSON_PATH = path.join(WEB_DIR, 'cartones.json');
const CARTONES_JS_PATH = path.join(WEB_DIR, 'cartones.js');
const DOCS_DIR = path.join(ROOT, 'docs');
const HTML_PATH = path.join(DOCS_DIR, 'CARTONES_IMPRIMIBLES_A4.html');
const PDF_PATH = path.join(DOCS_DIR, 'CARTONES_IMPRIMIBLES_A4.pdf');
const MD_PATH = path.join(DOCS_DIR, 'PLANILLA_CONTROL_100_CARTONES.md');

function generateRandomCartones() {
    const centenas = Array.from({ length: 10 }, (_, k) => {
        const arr = Array.from({ length: 100 }, (__, i) => String(k * 100 + i).padStart(3, '0'));
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    });

    const cartones = [];
    for (let c = 1; c <= 100; c++) {
        const idx = c - 1;
        cartones.push({
            id: c,
            numeroCarton: String(c).padStart(2, '0'),
            estado: 'LIBRE',
            numeros: Array.from({ length: 10 }, (_, k) => centenas[k][idx]),
            comprador: null,
            fechaPago: null
        });
    }
    return cartones;
}

function loadOrCreateCartones(regenerar) {
    if (!regenerar && fs.existsSync(CARTONES_JSON_PATH)) {
        const data = JSON.parse(fs.readFileSync(CARTONES_JSON_PATH, 'utf8'));
        return data.map(c => ({
            ...c,
            numeros: [...c.numeros].sort()
        }));
    }

    if (!fs.existsSync(WEB_DIR)) fs.mkdirSync(WEB_DIR, { recursive: true });
    const cartones = generateRandomCartones();
    fs.writeFileSync(CARTONES_JSON_PATH, JSON.stringify(cartones, null, 2), 'utf8');
    fs.writeFileSync(CARTONES_JS_PATH, 'window.CARTONES_DATA = ' + JSON.stringify(cartones, null, 2) + ';', 'utf8');
    return cartones;
}

function validateCartones(cartones) {
    if (!Array.isArray(cartones) || cartones.length !== 100) {
        throw new Error(`Se esperaban 100 cartones, se encontraron ${cartones ? cartones.length : 0}`);
    }
    const seen = new Set();
    for (const c of cartones) {
        if (!Array.isArray(c.numeros) || c.numeros.length !== 10) {
            throw new Error(`Cartón #${c.id} no tiene exactamente 10 números`);
        }
        for (let k = 0; k < 10; k++) {
            const n = c.numeros[k];
            if (!/^\d{3}$/.test(n)) {
                throw new Error(`Número inválido "${n}" en cartón #${c.id}`);
            }
            if (Math.floor(parseInt(n, 10) / 100) !== k) {
                throw new Error(`Cartón #${c.id} posición ${k} (${n}) no corresponde a la centena ${k}00-${k}99`);
            }
            if (seen.has(n)) {
                throw new Error(`Número repetido "${n}" encontrado en cartón #${c.id}`);
            }
            seen.add(n);
        }
    }
    if (seen.size !== 1000) {
        throw new Error(`El universo de números únicos debe ser 1000, se obtuvo ${seen.size}`);
    }
}

async function renderPdf(htmlPath, pdfPath) {
    const fallbackExecutables = [
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];

    let browser;
    try {
        browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    } catch (err) {
        const exe = fallbackExecutables.find(p => fs.existsSync(p));
        if (!exe) throw err;
        browser = await puppeteer.launch({
            executablePath: exe,
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
    }

    try {
        const page = await browser.newPage();
        await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'networkidle0' });
        await page.pdf({
            path: pdfPath,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true
        });
    } finally {
        await browser.close();
    }
}

function buildHtml(cartones) {
    const pages = [];
    for (let p = 0; p < 10; p++) {
        const slice = cartones.slice(p * 10, (p + 1) * 10);
        const cellsHtml = slice.map((c, idx) => {
            const numLabel = String(c.id).padStart(3, '0');
            const isFirstRow = idx < 2;
            const isFirstCol = idx % 2 === 0;
            const classes = [
                'cut-cell',
                isFirstRow ? 'first-row' : '',
                isFirstCol ? 'first-col' : ''
            ].filter(Boolean).join(' ');

            const boxesHtml = c.numeros
                .map(n => `<div class="num-box">${n}</div>`)
                .join('');

            return `
            <div class="${classes}">
                <span class="scissors">✂</span>
                <div class="card">
                    <div class="card-header">
                        <div class="brand">
                            <span class="sub">BONO CONTRIBUCIÓN · SEDE SOCIAL</span>
                            <span class="title">BARRIO CAROLINA II <small>PJ 3147</small></span>
                        </div>
                        <div class="carton-badge">CARTÓN N° ${numLabel}</div>
                    </div>
                    <div class="num-grid">
                        ${boxesHtml}
                    </div>
                    <div class="card-footer">
                        <span>Vecino: ___________________________</span>
                        <span>Mza/Casa o Tel: ________________</span>
                    </div>
                </div>
            </div>`;
        }).join('\n');

        pages.push(`
        <section class="page">
            ${cellsHtml}
        </section>`);
    }

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>100 Cartones Imprimibles A4 - Barrio Carolina II</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 6mm;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
            background: #e2e8f0;
            color: #0f172a;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .page {
            width: 198mm;
            height: 280mm;
            margin: 12px auto;
            background: #ffffff;
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            grid-template-rows: repeat(5, 1fr);
            box-shadow: 0 4px 18px rgba(15, 23, 42, 0.14);
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .page:last-child {
            page-break-after: auto;
            break-after: auto;
        }
        .cut-cell {
            width: 99mm;
            height: 56mm;
            padding: 2.2mm;
            position: relative;
            border-right: 1px dashed #94a3b8;
            border-bottom: 1px dashed #94a3b8;
        }
        .cut-cell.first-row {
            border-top: 1px dashed #94a3b8;
        }
        .cut-cell.first-col {
            border-left: 1px dashed #94a3b8;
        }
        .scissors {
            position: absolute;
            top: -5px;
            left: 2px;
            font-size: 7pt;
            color: #64748b;
            line-height: 1;
            background: #ffffff;
            padding: 0 1px;
        }
        .card {
            border: 1.5px solid #1e3a8a;
            border-radius: 4px;
            padding: 2mm 2.8mm;
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #ffffff;
        }
        .card-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 2mm;
            border-bottom: 1px solid #cbd5e1;
            padding-bottom: 1.2mm;
        }
        .brand {
            display: flex;
            flex-direction: column;
            min-width: 0;
        }
        .brand .sub {
            font-size: 6.2pt;
            font-weight: 700;
            color: #475569;
            letter-spacing: 0.3px;
            line-height: 1.1;
        }
        .brand .title {
            font-size: 8.6pt;
            font-weight: 900;
            color: #1e3a8a;
            line-height: 1.15;
        }
        .brand .title small {
            font-size: 6.2pt;
            font-weight: 700;
            color: #64748b;
        }
        .carton-badge {
            background: #1e3a8a;
            color: #ffffff;
            font-size: 9pt;
            font-weight: 900;
            padding: 1.2mm 2.4mm;
            border-radius: 3px;
            letter-spacing: 0.4px;
            white-space: nowrap;
        }
        .num-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 1.5mm;
            margin: 1mm 0;
        }
        .num-box {
            height: 11.2mm;
            border: 1.2px solid #1e293b;
            border-radius: 3px;
            background: #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: Consolas, 'Courier New', monospace;
            font-size: 13pt;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 0.5px;
        }
        .card-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.2pt;
            font-weight: 600;
            color: #334155;
            padding-top: 0.6mm;
            white-space: nowrap;
        }
        .print-btn {
            position: fixed;
            bottom: 18px;
            right: 18px;
            background: #1e3a8a;
            color: #ffffff;
            border: none;
            border-radius: 999px;
            padding: 11px 20px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 0 6px 18px rgba(30, 58, 138, 0.35);
            z-index: 100;
        }
        .print-btn:hover {
            background: #1d4ed8;
        }
        @media print {
            body {
                background: #ffffff;
            }
            .page {
                margin: 0;
                box-shadow: none;
            }
            .no-print {
                display: none !important;
            }
        }
    </style>
</head>
<body>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir 100 Cartones (10 Hojas A4)</button>
    ${pages.join('\n')}
</body>
</html>`;
}

function buildMarkdownControl(cartones) {
    let md = `# 🎟️ Planilla Maestra de Control — 100 Cartones (000 al 999)\n\n`;
    md += `**Bono Contribución Sede Social — Barrio Carolina II**  \n`;
    md += `*Total de cartones:* **100** (` + '`CARTÓN N° 001`' + ` al ` + '`CARTÓN N° 100`' + `) · *Números por cartón:* **10 únicos** · *Universo:* **1.000 números (000–999)**  \n`;
    md += `*Formato de impresión:* 10 cartones por hoja A4 (10 hojas en total)\n\n`;
    md += `| Cartón | Números Asignados (10) | Hoja A4 |\n`;
    md += `| :---: | :--- | :---: |\n`;

    for (const c of cartones) {
        const numLabel = String(c.id).padStart(3, '0');
        const hoja = Math.ceil(c.id / 10);
        md += `| **CARTÓN N° ${numLabel}** | \`${c.numeros.join(' · ')}\` | Hoja ${hoja} |\n`;
    }
    return md;
}

async function main() {
    const regenerar = process.argv.includes('--regenerar');
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });

    const cartones = loadOrCreateCartones(regenerar);
    validateCartones(cartones);

    const html = buildHtml(cartones);
    fs.writeFileSync(HTML_PATH, html, 'utf8');

    const md = buildMarkdownControl(cartones);
    fs.writeFileSync(MD_PATH, md, 'utf8');

    await renderPdf(HTML_PATH, PDF_PATH);

    console.log(`✅ Generado HTML: ${HTML_PATH}`);
    console.log(`✅ Generado MD:   ${MD_PATH}`);
    console.log(`✅ Generado PDF:  ${PDF_PATH}`);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
