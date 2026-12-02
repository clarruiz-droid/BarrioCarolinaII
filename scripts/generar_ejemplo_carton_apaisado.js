const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const CARTONES_JSON_PATH = path.join(ROOT, 'web', 'cartones.json');
const DOCS_DIR = path.join(ROOT, 'docs');
const FLYER_REL = './afiche_sorteo_2026_oficial.jpg';
const FLYER_ABS = path.join(DOCS_DIR, 'afiche_sorteo_2026_oficial.jpg');
const HTML_PATH = path.join(DOCS_DIR, 'EJEMPLO_HOJA_COMPLETA_APAISADA.html');
const PDF_PATH = path.join(DOCS_DIR, 'EJEMPLO_HOJA_COMPLETA_APAISADA.pdf');
const PNG_FRENTE_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/ejemplo_hoja_frente_apaisada.png';
const PNG_DORSO_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/ejemplo_hoja_dorso_apaisada.png';

async function launchBrowser() {
    const fallbackExecutables = [
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];
    try {
        return await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    } catch (err) {
        const exe = fallbackExecutables.find(p => fs.existsSync(p));
        if (!exe) throw err;
        return await puppeteer.launch({
            executablePath: exe,
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
    }
}

function buildFrontCardHtml(carton) {
    const numLabel = String(carton.id).padStart(3, '0');
    const bigBoxesHtml = carton.numeros
        .map(n => `<div class="big-num-box">${n}</div>`)
        .join('');

    return `
        <div class="card-front">
            <div>
                <div class="front-top">
                    <div class="front-brand">
                        <span class="org">ASOCIACIÓN CIVIL UNIÓN VECINAL BARRIO CAROLINA 2</span>
                        <span class="event">★ GRAN SORTEO ANUAL 2026 ★</span>
                    </div>
                    <div class="front-badges">
                        <div class="carton-badge">CARTÓN N° ${numLabel}</div>
                        <div class="valor-pill">VALOR CARTÓN: $40.000</div>
                    </div>
                </div>
                <div class="front-subbar">
                    <span>📅 Sorteo: Miércoles 30/12/2026 — 21:00 hs</span>
                    <span>🎯 Quiniela Nocturna de San Juan — SALE O SALE</span>
                </div>
            </div>

            <div class="big-grid">
                ${bigBoxesHtml}
            </div>

            <div class="front-footer">
                <span>Sede Vecinal Barrio Carolina 2 · Consultas: 264 509 9234</span>
                <span class="hint">¡Colaborá con tu barrio! · Premios y registro al dorso ↻</span>
            </div>
        </div>
    `;
}

function buildBackCardHtml(carton) {
    const numLabel = String(carton.id).padStart(3, '0');
    const regRowsHtml = carton.numeros
        .map(n => `
            <tr>
                <td class="reg-num">${n}</td>
                <td class="reg-write"></td>
                <td class="reg-write"></td>
            </tr>`)
        .join('');

    return `
        <div class="card-back">
            <!-- 2/3 Flyer Oficial + Consideraciones -->
            <div class="back-left">
                <div class="back-poster-wrap">
                    <img src="${FLYER_REL}" alt="Gran Sorteo Anual 2026 - Barrio Carolina 2" class="back-poster">
                </div>
                <div class="cond-box">
                    <div class="cond-title">CONSIDERACIONES — MODALIDAD "SALE O SALE"</div>
                    <div class="cond-list">
                        <div>• Participan 100 cartones (del 000 al 999, 10 números por cartón) por Quiniela Nocturna de San Juan (30/12/2026 21 hs, últimas 3 cifras).</div>
                        <div>• Los 12 premios se adjudican del 1° al 12° según el orden de las 20 ubicaciones del extracto oficial; si un número no fue abonado, pasa al siguiente puesto hasta entregar los 12 premios.</div>
                    </div>
                </div>
            </div>

            <!-- 1/3 Registro de Venta Pre-impreso -->
            <div class="back-right">
                <div class="reg-header">REGISTRO DE VENTA · CARTÓN ${numLabel}</div>
                <table class="reg-table">
                    <thead>
                        <tr>
                            <th class="th-n">N°</th>
                            <th class="th-nom">APELLIDO Y NOMBRE</th>
                            <th class="th-tel">TELÉFONO</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${regRowsHtml}
                    </tbody>
                </table>
                <div class="reg-footer"><span>Resp.:</span><span class="line"></span></div>
            </div>
        </div>
    `;
}

function buildQuadrants(items, renderFn) {
    return items.map((c, idx) => {
        const isLeft = idx % 2 === 0;
        const isTop = idx < 2;
        const classes = ['quadrant', isLeft ? 'col-left' : 'col-right', isTop ? 'row-top' : 'row-bottom'].join(' ');
        return `<div class="${classes}">${renderFn(c)}</div>`;
    }).join('\n');
}

function buildSampleSheetHtml(cartones4) {
    const frenteHtml = buildQuadrants(cartones4, buildFrontCardHtml);
    // Espejado horizontal para voltear por borde corto en hoja apaisada: [002, 001, 004, 003]
    const dorsoOrder = [cartones4[1], cartones4[0], cartones4[3], cartones4[2]];
    const dorsoHtml = buildQuadrants(dorsoOrder, buildBackCardHtml);

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ejemplo Hoja Completa A4 Apaisada (Cartones 001-004) - Barrio Carolina 2</title>
    <style>
        @page {
            size: A4 landscape;
            margin: 0;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
            background: #cbd5e1;
            color: #0f172a;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .page {
            width: 297mm;
            height: 210mm;
            margin: 10px auto;
            background: #ffffff;
            display: grid;
            grid-template-columns: 148.5mm 148.5mm;
            grid-template-rows: 105mm 105mm;
            overflow: hidden;
            position: relative;
            box-shadow: 0 4px 20px rgba(15, 23, 42, 0.18);
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .page:last-child {
            page-break-after: auto;
            break-after: auto;
        }
        .cut-icon {
            position: absolute;
            font-size: 8pt;
            color: #64748b;
            z-index: 10;
            background: #ffffff;
            line-height: 1;
            padding: 0.3mm;
        }
        .cut-v {
            left: 148.5mm;
            top: 1.5mm;
            transform: translateX(-50%) rotate(90deg);
        }
        .cut-h {
            top: 105mm;
            left: 1.5mm;
            transform: translateY(-50%);
        }
        .quadrant {
            width: 148.5mm;
            height: 105mm;
            padding: 4.5mm;
            position: relative;
        }
        .quadrant.col-left {
            border-right: 1px dashed #94a3b8;
        }
        .quadrant.row-top {
            border-bottom: 1px dashed #94a3b8;
        }

        /* ================= FRENTE APAISADO (139.5mm x 96mm) ================= */
        .card-front {
            width: 100%;
            height: 100%;
            border: 2px solid #15394f;
            border-radius: 5px;
            background: #ffffff;
            padding: 2.8mm 3.8mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        .front-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 3mm;
        }
        .front-brand {
            display: flex;
            flex-direction: column;
        }
        .front-brand .org {
            font-size: 6.7pt;
            font-weight: 800;
            color: #475569;
            letter-spacing: 0.35px;
            line-height: 1.15;
        }
        .front-brand .event {
            font-size: 13.2pt;
            font-weight: 900;
            color: #15394f;
            line-height: 1.15;
            letter-spacing: 0.25px;
        }
        .front-badges {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            flex-shrink: 0;
        }
        .carton-badge {
            background: #15394f;
            color: #ffffff;
            font-size: 10.8pt;
            font-weight: 900;
            padding: 1.3mm 3mm;
            border-radius: 4px;
            text-align: center;
            letter-spacing: 0.4px;
            line-height: 1.1;
        }
        .valor-pill {
            background: #fef3c7;
            border: 1px solid #b45309;
            color: #92400e;
            font-size: 7.8pt;
            font-weight: 900;
            margin-top: 0.9mm;
            text-align: center;
            border-radius: 3px;
            padding: 0.5mm 2mm;
            line-height: 1.1;
        }
        .front-subbar {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 3px;
            padding: 0.9mm 2.4mm;
            margin-top: 1.4mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.7pt;
            font-weight: 700;
            color: #1e3a8a;
        }
        .big-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 2.3mm;
            margin: 1.2mm 0;
        }
        .big-num-box {
            height: 24.5mm;
            border: 1.8px solid #15394f;
            border-radius: 5px;
            background: #f8fafc;
            box-shadow: inset 0 -2px 0 #e2e8f0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 24.5pt;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 0.8px;
        }
        .front-footer {
            border-top: 1px solid #cbd5e1;
            padding-top: 1.1mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.4pt;
            font-weight: 700;
            color: #334155;
        }
        .front-footer .hint {
            color: #15394f;
            font-weight: 800;
        }

        /* ================= DORSO APAISADO (139.5mm x 96mm: 2/3 Flyer+Cond + 1/3 Registro) ================= */
        .card-back {
            width: 100%;
            height: 100%;
            border: 1.8px solid #15394f;
            border-radius: 5px;
            background: #ffffff;
            padding: 2mm 2.5mm;
            display: grid;
            grid-template-columns: 83mm 49.5mm;
            gap: 2mm;
        }
        .back-left {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            height: 100%;
            min-width: 0;
            gap: 1.2mm;
        }
        .back-poster-wrap {
            width: 100%;
            height: 75mm;
            background: #1a91b5;
            border: 1px solid #15394f;
            border-radius: 3px;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .back-poster {
            width: 100%;
            height: 100%;
            object-fit: contain;
            display: block;
        }
        .cond-box {
            height: 15.2mm;
            background: #f7f0dc;
            border: 1px solid #15394f;
            border-radius: 3px;
            padding: 1mm 1.8mm;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        .cond-title {
            font-size: 5.6pt;
            font-weight: 900;
            color: #8b261d;
            line-height: 1.1;
            margin-bottom: 0.4mm;
            letter-spacing: 0.15px;
        }
        .cond-list {
            font-size: 4.95pt;
            line-height: 1.18;
            color: #1e293b;
            font-weight: 600;
        }

        .back-right {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            height: 100%;
            border-left: 1px dashed #cbd5e1;
            padding-left: 1.8mm;
            min-width: 0;
        }
        .reg-header {
            background: #15394f;
            color: #ffffff;
            font-size: 5.8pt;
            font-weight: 800;
            text-align: center;
            padding: 1mm;
            border-radius: 2px;
            letter-spacing: 0.2px;
        }
        .reg-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            flex: 1;
            margin: 1mm 0;
        }
        .reg-table thead tr {
            background: #334155;
            color: #ffffff;
            height: 4.2mm;
        }
        .reg-table th {
            font-size: 5.1pt;
            font-weight: 800;
            border: 0.7px solid #334155;
        }
        .reg-table .th-n {
            width: 8mm;
            text-align: center;
        }
        .reg-table .th-nom {
            width: 25mm;
            text-align: left;
            padding-left: 1mm;
        }
        .reg-table .th-tel {
            text-align: left;
            padding-left: 1mm;
        }
        .reg-table tbody tr {
            height: 7.2mm;
        }
        .reg-table td.reg-num {
            background: #f8fafc;
            font-family: Consolas, 'Courier New', monospace;
            font-size: 7.2pt;
            font-weight: 900;
            color: #0f172a;
            text-align: center;
            border: 0.7px solid #94a3b8;
        }
        .reg-table td.reg-write {
            background: #ffffff;
            border: 0.7px solid #94a3b8;
        }
        .reg-footer {
            font-size: 5.4pt;
            font-weight: 700;
            color: #334155;
            display: flex;
            align-items: flex-end;
            gap: 1.2mm;
        }
        .reg-footer .line {
            flex: 1;
            border-bottom: 0.8px solid #475569;
            height: 2.3mm;
        }

        .print-btn {
            position: fixed;
            bottom: 18px;
            right: 18px;
            background: #15394f;
            color: #ffffff;
            border: none;
            border-radius: 999px;
            padding: 11px 20px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 0 6px 18px rgba(21, 57, 79, 0.38);
            z-index: 100;
        }
        .print-btn:hover { background: #1e4e6b; }
        @media print {
            body { background: #ffffff; }
            .page { margin: 0; box-shadow: none; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir Hoja Ejemplo (A4 Apaisada Doble Faz)</button>

    <!-- PÁGINA 1: FRENTE (001, 002 / 003, 004) -->
    <section class="page page-front">
        <span class="cut-icon cut-v">✂</span>
        <span class="cut-icon cut-h">✂</span>
        ${frenteHtml}
    </section>

    <!-- PÁGINA 2: DORSO ESPEJADO (002, 001 / 004, 003) -->
    <section class="page page-back">
        <span class="cut-icon cut-v">✂</span>
        <span class="cut-icon cut-h">✂</span>
        ${dorsoHtml}
    </section>
</body>
</html>`;
}

async function main() {
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
    if (!fs.existsSync(FLYER_ABS)) {
        throw new Error(`No se encontró el flyer oficial en ${FLYER_ABS}`);
    }

    const cartones = JSON.parse(fs.readFileSync(CARTONES_JSON_PATH, 'utf8'));
    const cartones4 = cartones.slice(0, 4);

    const html = buildSampleSheetHtml(cartones4);
    fs.writeFileSync(HTML_PATH, html, 'utf8');

    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1200, height: 850, deviceScaleFactor: 1.6 });
        await page.goto('file:///' + HTML_PATH.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 30000 });

        await page.pdf({
            path: PDF_PATH,
            format: 'A4',
            landscape: true,
            printBackground: true,
            preferCSSPageSize: true
        });

        await page.emulateMediaType('print');
        const pages = await page.$$('.page');
        if (pages.length !== 2) throw new Error(`Se esperaban 2 páginas HTML, hay ${pages.length}`);
        await pages[0].screenshot({ path: PNG_FRENTE_PATH });
        await pages[1].screenshot({ path: PNG_DORSO_PATH });
    } finally {
        await browser.close();
    }

    console.log('✅ Hoja completa ejemplo HTML:', HTML_PATH);
    console.log('✅ Hoja completa ejemplo PDF: ', PDF_PATH);
    console.log('✅ Captura Frente:           ', PNG_FRENTE_PATH);
    console.log('✅ Captura Dorso:            ', PNG_DORSO_PATH);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
