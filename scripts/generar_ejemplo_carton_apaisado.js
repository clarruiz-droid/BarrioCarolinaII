const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const CARTONES_JSON_PATH = path.join(ROOT, 'web', 'cartones.json');
const DOCS_DIR = path.join(ROOT, 'docs');
const FLYER_REL = './afiche_sorteo_2026_oficial.jpg';
const FLYER_ABS = path.join(DOCS_DIR, 'afiche_sorteo_2026_oficial.jpg');
const HTML_PATH = path.join(DOCS_DIR, 'EJEMPLO_HOJA_3_CARTONES_A4.html');
const PDF_PATH = path.join(DOCS_DIR, 'EJEMPLO_HOJA_3_CARTONES_A4.pdf');
const PNG_FRENTE_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/ejemplo_3cartones_frente.png';
const PNG_DORSO_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/ejemplo_3cartones_dorso.png';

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
                        <div class="valor-pill">VALOR CARTÓN: $40.000 ($4.000 c/núm.)</div>
                    </div>
                </div>
                <div class="front-subbar">
                    <span>📅 Sorteo: Miércoles 30/12/2026 — 21:00 hs</span>
                    <span>🎯 Quiniela Nocturna de San Juan — Modalidad SALE O SALE</span>
                    <span>🏛️ Pro Construcción Sede Social</span>
                </div>
            </div>

            <div class="big-grid">
                ${bigBoxesHtml}
            </div>

            <div class="front-footer">
                <span>Sede Vecinal Barrio Carolina 2 · Consultas: 264 509 9234</span>
                <span class="hint">¡Colaborá con tu barrio! · Premios, destino de fondos y control al dorso ↻</span>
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
            <!-- Columna 1: Flyer Oficial a altura completa -->
            <div class="back-poster-wrap">
                <img src="${FLYER_REL}" alt="Gran Sorteo Anual 2026 - Barrio Carolina 2" class="back-poster">
            </div>

            <!-- Columna 2: Texto de Recaudación + Condiciones Sale o Sale -->
            <div class="back-middle">
                <div class="fund-box">
                    <div class="fund-title">RIFA PARA RECAUDAR FONDOS PARA LA CONSTRUCCIÓN DE LA SEDE SOCIAL.</div>
                    <div class="fund-body">
                        <p><b>Distribución de la recaudación:</b> Cuotas sociales <b>$ 5.000</b> hasta enero de 2027 | Compra de materiales <b>$ 35.000</b>.</p>
                        <p class="mt-gap"><b>Valor del cartón: $ 40.000.</b> Cada cartón participa con 10 números (valor por número individual: <b>$ 4.000</b>).</p>
                    </div>
                </div>

                <div class="cond-box">
                    <div class="cond-title">CONDICIONES — MODALIDAD "SALE O SALE"</div>
                    <div class="cond-list">
                        <div>• Juegan 100 cartones (del 000 al 999) el Mié. 30/12/2026 a las 21:00 hs por Quiniela Nocturna de San Juan (últimas 3 cifras).</div>
                        <div>• Los 12 premios se adjudican del 1° al 12° según el orden de las 20 ubicaciones del extracto oficial; si un número no fue abonado, pasa al siguiente puesto hasta entregar todos los premios.</div>
                        <div>• Consultas: 264 509 9234 · Sede Vecinal B° Carolina 2.</div>
                    </div>
                </div>
            </div>

            <!-- Columna 3 (~1/3): Control de Venta Pre-impreso -->
            <div class="back-right">
                <div class="reg-header">CONTROL DE NÚMEROS · CARTÓN ${numLabel}</div>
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

function buildSlots(items, renderFn) {
    return items.map((c, idx) => {
        const isNotLast = idx < items.length - 1;
        const cutHtml = isNotLast
            ? `<span class="cut-icon cut-left">✂</span><span class="cut-icon cut-right">✂</span>`
            : '';
        return `<div class="slot ${isNotLast ? 'with-cut' : ''}">${renderFn(c)}${cutHtml}</div>`;
    }).join('\n');
}

function buildSampleHtml(cartones3) {
    const frenteHtml = buildSlots(cartones3, buildFrontCardHtml);
    const dorsoHtml = buildSlots(cartones3, buildBackCardHtml);

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ejemplo Hoja A4 - 3 Cartones Apaisados (001-003) - Barrio Carolina 2</title>
    <style>
        @page {
            size: A4 portrait;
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
            width: 210mm;
            height: 297mm;
            margin: 10px auto;
            background: #ffffff;
            display: grid;
            grid-template-columns: 210mm;
            grid-template-rows: 99mm 99mm 99mm;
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
        .slot {
            width: 210mm;
            height: 99mm;
            padding: 4.5mm 6mm;
            position: relative;
        }
        .slot.with-cut {
            border-bottom: 1px dashed #94a3b8;
        }
        .cut-icon {
            position: absolute;
            bottom: -5.5px;
            font-size: 8pt;
            color: #64748b;
            background: #ffffff;
            padding: 0 0.8mm;
            line-height: 1;
            z-index: 10;
        }
        .cut-left { left: 1.5mm; }
        .cut-right { right: 1.5mm; transform: scaleX(-1); }

        /* ================= FRENTE (198mm x 90mm) ================= */
        .card-front {
            width: 100%;
            height: 100%;
            border: 2px solid #15394f;
            border-radius: 5px;
            background: #ffffff;
            padding: 2.6mm 4mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        .front-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 4mm;
        }
        .front-brand {
            display: flex;
            flex-direction: column;
        }
        .front-brand .org {
            font-size: 7pt;
            font-weight: 800;
            color: #475569;
            letter-spacing: 0.4px;
            line-height: 1.15;
        }
        .front-brand .event {
            font-size: 13.8pt;
            font-weight: 900;
            color: #15394f;
            line-height: 1.15;
            letter-spacing: 0.3px;
        }
        .front-badges {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            flex-shrink: 0;
        }
        .carton-badge {
            background: #15394f;
            color: #ffffff;
            font-size: 11pt;
            font-weight: 900;
            padding: 1.2mm 3.5mm;
            border-radius: 4px;
            letter-spacing: 0.4px;
            line-height: 1.1;
        }
        .valor-pill {
            background: #fef3c7;
            border: 1px solid #b45309;
            color: #92400e;
            font-size: 7.4pt;
            font-weight: 900;
            margin-top: 0.8mm;
            border-radius: 3px;
            padding: 0.5mm 2.4mm;
            line-height: 1.1;
        }
        .front-subbar {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 3px;
            padding: 0.9mm 2.5mm;
            margin-top: 1.3mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.6pt;
            font-weight: 700;
            color: #1e3a8a;
        }
        .big-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 2.5mm;
            margin: 1mm 0;
        }
        .big-num-box {
            height: 22mm;
            border: 1.8px solid #15394f;
            border-radius: 5px;
            background: #f8fafc;
            box-shadow: inset 0 -2px 0 #e2e8f0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 26pt;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 1px;
        }
        .front-footer {
            border-top: 1px solid #cbd5e1;
            padding-top: 1mm;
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

        /* ================= DORSO (198mm x 90mm) ================= */
        .card-back {
            width: 100%;
            height: 100%;
            border: 1.8px solid #15394f;
            border-radius: 5px;
            background: #ffffff;
            padding: 2mm 2.8mm;
            display: grid;
            grid-template-columns: 64mm 60.5mm 63.9mm;
            gap: 2mm;
        }
        .back-poster-wrap {
            width: 100%;
            height: 100%;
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

        .back-middle {
            display: flex;
            flex-direction: column;
            gap: 2mm;
            height: 100%;
            min-width: 0;
        }
        .fund-box {
            background: #fcf6e3;
            border: 1.2px solid #b45309;
            border-radius: 4px;
            padding: 2.4mm 2.5mm;
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        .fund-title {
            font-size: 7.4pt;
            font-weight: 900;
            color: #15394f;
            line-height: 1.2;
            border-bottom: 1px solid #e2d5b5;
            padding-bottom: 1.2mm;
            margin-bottom: 1.3mm;
        }
        .fund-body {
            font-size: 6.7pt;
            line-height: 1.35;
            color: #0f172a;
        }
        .fund-body .mt-gap {
            margin-top: 1.3mm;
        }

        .cond-box {
            background: #f1f5f9;
            border: 1px solid #94a3b8;
            border-radius: 4px;
            padding: 2.2mm 2.4mm;
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        .cond-title {
            font-size: 6.7pt;
            font-weight: 900;
            color: #8b261d;
            margin-bottom: 1mm;
            letter-spacing: 0.15px;
        }
        .cond-list {
            font-size: 5.95pt;
            line-height: 1.3;
            color: #1e293b;
            font-weight: 600;
            display: flex;
            flex-direction: column;
            gap: 0.9mm;
        }

        .back-right {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            height: 100%;
            border-left: 1px dashed #cbd5e1;
            padding-left: 2mm;
            min-width: 0;
        }
        .reg-header {
            background: #15394f;
            color: #ffffff;
            font-size: 6pt;
            font-weight: 800;
            text-align: center;
            padding: 0.9mm;
            border-radius: 2px;
            letter-spacing: 0.2px;
        }
        .reg-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            flex: 1;
            margin: 0.9mm 0;
        }
        .reg-table thead tr {
            background: #334155;
            color: #ffffff;
            height: 4mm;
        }
        .reg-table th {
            font-size: 5.1pt;
            font-weight: 800;
            border: 0.7px solid #334155;
        }
        .reg-table .th-n {
            width: 9.5mm;
            text-align: center;
        }
        .reg-table .th-nom {
            width: 33mm;
            text-align: left;
            padding-left: 1.2mm;
        }
        .reg-table .th-tel {
            text-align: left;
            padding-left: 1.2mm;
        }
        .reg-table tbody tr {
            height: 6.6mm;
        }
        .reg-table td.reg-num {
            background: #f8fafc;
            font-family: Consolas, 'Courier New', monospace;
            font-size: 7.5pt;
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
            font-size: 5.5pt;
            font-weight: 700;
            color: #334155;
            display: flex;
            align-items: flex-end;
            gap: 1.2mm;
        }
        .reg-footer .line {
            flex: 1;
            border-bottom: 0.8px solid #475569;
            height: 2.2mm;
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
    <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir Hoja Ejemplo (3 Cartones A4 Doble Faz)</button>

    <!-- PÁGINA 1: FRENTE (001, 002, 003) -->
    <section class="page page-front">
        ${frenteHtml}
    </section>

    <!-- PÁGINA 2: DORSO (001, 002, 003) -->
    <section class="page page-back">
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
    const cartones3 = cartones.slice(0, 3);

    const html = buildSampleHtml(cartones3);
    fs.writeFileSync(HTML_PATH, html, 'utf8');

    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 960, height: 1360, deviceScaleFactor: 1.6 });
        await page.goto('file:///' + HTML_PATH.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 30000 });

        await page.pdf({
            path: PDF_PATH,
            format: 'A4',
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

    console.log('✅ Hoja 3 cartones HTML:', HTML_PATH);
    console.log('✅ Hoja 3 cartones PDF: ', PDF_PATH);
    console.log('✅ Captura Frente:      ', PNG_FRENTE_PATH);
    console.log('✅ Captura Dorso:       ', PNG_DORSO_PATH);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
