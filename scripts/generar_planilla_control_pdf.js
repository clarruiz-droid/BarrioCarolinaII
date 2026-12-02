const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const CARTONES_JSON_PATH = path.join(ROOT, 'web', 'cartones.json');
const DOCS_DIR = path.join(ROOT, 'docs');
const HTML_PATH = path.join(DOCS_DIR, 'PLANILLA_CONTROL_100_CARTONES.html');
const PDF_PATH = path.join(DOCS_DIR, 'PLANILLA_CONTROL_100_CARTONES.pdf');
const PNG_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/preview_planilla_control.png';

function validateCartones(cartones) {
    if (!Array.isArray(cartones) || cartones.length !== 100) {
        throw new Error(`Se esperaban 100 cartones, se encontraron ${cartones ? cartones.length : 0}`);
    }
    const seen = new Set();
    for (const c of cartones) {
        if (!Array.isArray(c.numeros) || c.numeros.length !== 10) {
            throw new Error(`Cartón #${c.id} no tiene 10 números`);
        }
        for (const n of c.numeros) {
            if (!/^\d{3}$/.test(n) || seen.has(n)) {
                throw new Error(`Número inválido o repetido "${n}" en cartón #${c.id}`);
            }
            seen.add(n);
        }
    }
    if (seen.size !== 1000) {
        throw new Error(`Se esperaban 1000 números únicos, se encontraron ${seen.size}`);
    }
}

function buildHtml(cartones) {
    const pagesHtml = [];
    const totalPages = 5;
    const perPage = 20;

    for (let p = 0; p < totalPages; p++) {
        const slice = cartones.slice(p * perPage, (p + 1) * perPage);
        const startLbl = String(slice[0].id).padStart(3, '0');
        const endLbl = String(slice[slice.length - 1].id).padStart(3, '0');

        const rowsHtml = slice.map((c, idx) => {
            const numLabel = String(c.id).padStart(3, '0');
            const numsText = c.numeros.join(' · ');
            const zebraClass = idx % 2 === 1 ? 'zebra' : '';
            return `
                <tr class="${zebraClass}">
                    <td class="td-carton">${numLabel}</td>
                    <td class="td-nums">${numsText}</td>
                    <td class="td-write"></td>
                    <td class="td-write"></td>
                    <td class="td-write"></td>
                    <td class="td-pagado"><span class="chk">☐</span></td>
                </tr>`;
        }).join('');

        pagesHtml.push(`
        <section class="page">
            <header class="page-header">
                <div class="hdr-left">
                    <h1>ASOCIACIÓN CIVIL UNIÓN VECINAL BARRIO CAROLINA 2 — PLANILLA DE CONTROL DE CARTONES</h1>
                    <p>Gran Sorteo Anual 30/12/2026 (21:00 hs · Quiniela Nocturna SJ — Sale o Sale) · Valor Cartón: $&nbsp;40.000 ($&nbsp;4.000 c/núm.)</p>
                </div>
                <div class="hdr-badge">
                    PÁGINA ${p + 1} DE ${totalPages}<br>
                    <span>Cartones ${startLbl} al ${endLbl}</span>
                </div>
            </header>

            <table class="ctrl-table">
                <thead>
                    <tr>
                        <th class="col-carton">CARTÓN</th>
                        <th class="col-nums">NÚMEROS INCLUIDOS (10)</th>
                        <th class="col-vecino">VECINO</th>
                        <th class="col-dom">DOMICILIO</th>
                        <th class="col-tel">TELÉFONO</th>
                        <th class="col-pagado">PAGADO</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>

            <footer class="page-footer">
                <span>Control Hoja ${p + 1}/${totalPages} — Cartones entregados: _____ / 20</span>
                <span>Cartones pagados: _____ / 20</span>
                <span>Subtotal recaudado: $ ______________________</span>
            </footer>
        </section>`);
    }

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Planilla de Control 100 Cartones - Barrio Carolina 2</title>
    <style>
        @page {
            size: A4 landscape;
            margin: 8mm;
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
            width: 281mm;
            height: 190mm;
            margin: 12px auto;
            background: #ffffff;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            box-shadow: 0 4px 18px rgba(15, 23, 42, 0.16);
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .page:last-child {
            page-break-after: auto;
            break-after: auto;
        }

        .page-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #15394f;
            padding-bottom: 2mm;
            height: 13mm;
        }
        .hdr-left h1 {
            font-size: 10.5pt;
            font-weight: 900;
            color: #15394f;
            letter-spacing: 0.2px;
            line-height: 1.15;
        }
        .hdr-left p {
            font-size: 7.4pt;
            font-weight: 600;
            color: #475569;
            margin-top: 0.8mm;
        }
        .hdr-badge {
            background: #15394f;
            color: #ffffff;
            padding: 1.4mm 3.2mm;
            border-radius: 4px;
            text-align: center;
            font-size: 7.8pt;
            font-weight: 900;
            line-height: 1.2;
            white-space: nowrap;
        }
        .hdr-badge span {
            font-size: 6.8pt;
            font-weight: 700;
            color: #fde68a;
        }

        .ctrl-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
        }
        .ctrl-table thead tr {
            height: 6.5mm;
            background: #15394f;
            color: #ffffff;
        }
        .ctrl-table th {
            font-size: 7.6pt;
            font-weight: 800;
            border: 0.8px solid #15394f;
            letter-spacing: 0.2px;
        }
        .col-carton { width: 16mm; text-align: center; }
        .col-nums   { width: 88mm; text-align: center; }
        .col-vecino { width: 66mm; text-align: left; padding-left: 2.5mm; }
        .col-dom    { width: 51mm; text-align: left; padding-left: 2.5mm; }
        .col-tel    { width: 38mm; text-align: left; padding-left: 2.5mm; }
        .col-pagado { width: 22mm; text-align: center; }

        .ctrl-table tbody tr {
            height: 8.1mm;
        }
        .ctrl-table tbody td {
            border: 0.8px solid #94a3b8;
            vertical-align: middle;
        }
        .ctrl-table tbody td.td-carton {
            text-align: center;
            font-size: 9pt;
            font-weight: 900;
            color: #15394f;
            background: #f1f5f9;
        }
        .ctrl-table tbody tr.zebra td.td-carton {
            background: #e2e8f0;
        }
        .ctrl-table tbody td.td-nums {
            text-align: center;
            font-family: Consolas, 'Courier New', monospace;
            font-size: 6.8pt;
            font-weight: 800;
            color: #0f172a;
            white-space: nowrap;
            overflow: hidden;
            letter-spacing: -0.15px;
            background: #ffffff;
            padding: 0 1.2mm;
        }
        .ctrl-table tbody tr.zebra td.td-nums {
            background: #f8fafc;
        }
        .ctrl-table tbody td.td-write,
        .ctrl-table tbody td.td-pagado {
            background: #ffffff;
        }
        .ctrl-table tbody td.td-pagado {
            padding-left: 2.2mm;
            text-align: left;
        }
        .chk {
            font-size: 11pt;
            color: #475569;
            line-height: 1;
        }

        .page-footer {
            height: 6mm;
            border-top: 1px solid #cbd5e1;
            padding-top: 1.4mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 7.5pt;
            font-weight: 700;
            color: #1e293b;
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
            .page {
                margin: 0;
                box-shadow: none;
            }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir Planilla de Control (5 Hojas A4)</button>
    ${pagesHtml.join('\n')}
</body>
</html>`;
}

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

async function main() {
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
    const cartones = JSON.parse(fs.readFileSync(CARTONES_JSON_PATH, 'utf8'))
        .map(c => ({ ...c, numeros: [...c.numeros].sort() }));

    validateCartones(cartones);
    const html = buildHtml(cartones);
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
        const firstPage = await page.$('.page');
        await firstPage.screenshot({ path: PNG_PATH });
    } finally {
        await browser.close();
    }

    console.log('✅ Planilla HTML:', HTML_PATH);
    console.log('✅ Planilla PDF: ', PDF_PATH);
    console.log('✅ Vista Previa: ', PNG_PATH);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
