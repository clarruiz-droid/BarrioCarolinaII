const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const CARTONES_JSON_PATH = path.join(ROOT, 'web', 'cartones.json');
const DOCS_DIR = path.join(ROOT, 'docs');
const HTML_PATH = path.join(DOCS_DIR, 'EJEMPLO_1_CARTON_APAISADO.html');
const PDF_PATH = path.join(DOCS_DIR, 'EJEMPLO_1_CARTON_APAISADO.pdf');
const PNG_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/ejemplo_carton_apaisado.png';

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

function buildSampleHtml(carton) {
    const numLabel = String(carton.id).padStart(3, '0');
    const bigBoxesHtml = carton.numeros
        .map(n => `<div class="big-num-box">${n}</div>`)
        .join('\n                        ');

    const regRowsHtml = carton.numeros
        .map(n => `
                                <tr>
                                    <td class="reg-num">${n}</td>
                                    <td class="reg-write"></td>
                                    <td class="reg-write"></td>
                                </tr>`)
        .join('');

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ejemplo 1 Cartón Apaisado (${numLabel}) - Barrio Carolina 2</title>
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
            background: #cbd5e1;
            color: #0f172a;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .sample-sheet {
            width: 198mm;
            min-height: 280mm;
            margin: 10px auto;
            background: #ffffff;
            padding: 12mm 10mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 10mm;
            box-shadow: 0 4px 20px rgba(15, 23, 42, 0.18);
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .sample-block {
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .view-label {
            font-size: 8pt;
            font-weight: 800;
            letter-spacing: 0.5px;
            color: #475569;
            margin-bottom: 2mm;
            text-transform: uppercase;
        }

        /* Marco exacto de 1/4 de hoja A4 apaisada (148.5mm x 105mm) */
        .cut-frame {
            width: 148.5mm;
            height: 105mm;
            padding: 4mm;
            border: 1px dashed #94a3b8;
            position: relative;
            background: #ffffff;
        }
        .scissors {
            position: absolute;
            top: -5.5px;
            left: 3mm;
            font-size: 8pt;
            color: #64748b;
            background: #ffffff;
            padding: 0 1mm;
            line-height: 1;
        }

        /* ================= FRENTE APAISADO (140.5mm x 97mm) ================= */
        .card-front {
            width: 100%;
            height: 100%;
            border: 2px solid #15394f;
            border-radius: 5px;
            background: #ffffff;
            padding: 3mm 4mm;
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
            font-size: 6.8pt;
            font-weight: 800;
            color: #475569;
            letter-spacing: 0.4px;
            line-height: 1.15;
        }
        .front-brand .event {
            font-size: 13.5pt;
            font-weight: 900;
            color: #15394f;
            line-height: 1.15;
            letter-spacing: 0.3px;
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
            font-size: 11pt;
            font-weight: 900;
            padding: 1.4mm 3.2mm;
            border-radius: 4px;
            text-align: center;
            letter-spacing: 0.4px;
            line-height: 1.1;
        }
        .valor-pill {
            background: #fef3c7;
            border: 1px solid #b45309;
            color: #92400e;
            font-size: 8pt;
            font-weight: 900;
            margin-top: 1mm;
            text-align: center;
            border-radius: 3px;
            padding: 0.6mm 2mm;
            line-height: 1.1;
        }
        .front-subbar {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 3px;
            padding: 1mm 2.5mm;
            margin-top: 1.5mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.8pt;
            font-weight: 700;
            color: #1e3a8a;
        }

        .big-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 2.4mm;
            margin: 1.5mm 0;
        }
        .big-num-box {
            height: 25mm;
            border: 1.8px solid #15394f;
            border-radius: 5px;
            background: #f8fafc;
            box-shadow: inset 0 -2px 0 #e2e8f0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 25pt;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 1px;
        }

        .front-footer {
            border-top: 1px solid #cbd5e1;
            padding-top: 1.2mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.5pt;
            font-weight: 700;
            color: #334155;
        }
        .front-footer .hint {
            color: #15394f;
            font-weight: 800;
        }

        /* ================= DORSO APAISADO (2/3 + 1/3) ================= */
        .card-back {
            width: 100%;
            height: 100%;
            border: 1.8px solid #15394f;
            border-radius: 5px;
            background: #ffffff;
            padding: 2.5mm 3mm;
            display: grid;
            grid-template-columns: 83.5mm 49mm;
            gap: 2mm;
        }
        .back-left {
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            gap: 1.8mm;
            height: 100%;
            min-width: 0;
        }
        .prizes-bar {
            background: #15394f;
            color: #ffffff;
            font-size: 7.4pt;
            font-weight: 900;
            text-align: center;
            padding: 1.3mm 2mm;
            border-radius: 3px;
            letter-spacing: 0.3px;
            flex-shrink: 0;
        }
        .prizes-box {
            background: #fcf9f0;
            border: 1px solid #cbd5e1;
            border-radius: 3px;
            padding: 2.2mm 2.5mm;
            display: grid;
            grid-template-columns: 1fr 1fr;
            column-gap: 2.8mm;
            row-gap: 1.2mm;
            align-content: space-between;
            flex: 1;
            font-size: 6.1pt;
            line-height: 1.25;
            color: #0f172a;
        }
        .prize-item b {
            color: #8b261d;
        }
        .cond-box {
            background: #f1f5f9;
            border: 1px solid #94a3b8;
            border-radius: 3px;
            padding: 1.8mm 2.2mm;
            flex-shrink: 0;
        }
        .cond-title {
            font-size: 6.4pt;
            font-weight: 900;
            color: #8b261d;
            margin-bottom: 0.7mm;
            letter-spacing: 0.2px;
        }
        .cond-list {
            font-size: 5.55pt;
            line-height: 1.25;
            color: #1e293b;
            font-weight: 600;
        }

        /* 1/3 Registro de Venta */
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
            width: 24.5mm;
            text-align: left;
            padding-left: 1mm;
        }
        .reg-table .th-tel {
            text-align: left;
            padding-left: 1mm;
        }
        .reg-table tbody tr {
            height: 7.4mm;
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
            height: 2.4mm;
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
            .sample-sheet { margin: 0; padding: 8mm 10mm; box-shadow: none; min-height: auto; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir Muestra Escala 1:1 (A4)</button>

    <main class="sample-sheet">
        <!-- MUESTRA FRENTE -->
        <div class="sample-block">
            <div class="view-label">VISTA FRENTE — Escala Real 1:1 (148,5 × 105 mm · 1/4 de A4)</div>
            <div class="cut-frame">
                <span class="scissors">✂</span>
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
            </div>
        </div>

        <!-- MUESTRA PARTE POSTERIOR -->
        <div class="sample-block">
            <div class="view-label">VISTA POSTERIOR / DORSO — 2/3 Premios y Consideraciones · 1/3 Registro de Venta</div>
            <div class="cut-frame">
                <span class="scissors">✂</span>
                <div class="card-back">
                    <!-- 2/3 Premios y Consideraciones -->
                    <div class="back-left">
                        <div class="prizes-bar">🎁 PREMIOS DEL GRAN SORTEO ANUAL 2026</div>

                        <div class="prizes-box">
                            <div class="prize-item"><b>1.</b> Canasta Navideña</div>
                            <div class="prize-item"><b>7.</b> 1 Caja Vino Colón Selecto Dulce Fresco Durazno</div>
                            <div class="prize-item"><b>2.</b> Perfume Belara de Mary Kay</div>
                            <div class="prize-item"><b>8.</b> 1 Caja Vino Graffigna Cabernet Sauvignon</div>
                            <div class="prize-item"><b>3.</b> Sesión de Osteopatía Clín. Trinidad Plaza <i>(Facundo Reible)</i></div>
                            <div class="prize-item"><b>9.</b> Set Aceite de Oliva y Aceitunas <i>(Terra Cosentino)</i></div>
                            <div class="prize-item"><b>4.</b> Pizza a elección <i>(Pizzería Verona)</i></div>
                            <div class="prize-item"><b>10.</b> Canasta de Verduras <i>(Verdulería Menta)</i></div>
                            <div class="prize-item"><b>5.</b> Asesoría Letrada <i>(Guillermo Meritello)</i></div>
                            <div class="prize-item"><b>11.</b> Adorno Navideño y Atrapasueños <i>(Mary Oyola)</i></div>
                            <div class="prize-item"><b>6.</b> Postre 4/4 <i>(Pastelería Carolina Meschini)</i></div>
                            <div class="prize-item"><b>12.</b> Laminado de Cejas <i>(Tiara de la Rosa)</i></div>
                        </div>

                        <div class="cond-box">
                            <div class="cond-title">CONSIDERACIONES Y BASES — MODALIDAD "SALE O SALE"</div>
                            <div class="cond-list">
                                <div>• Participan 100 cartones numerados (del 000 al 999, con 10 números por cartón). Valor del cartón: $40.000.</div>
                                <div>• Sorteo: Miércoles 30/12/2026 a las 21:00 hs por Quiniela Nocturna de San Juan (últimas 3 cifras).</div>
                                <div>• Modalidad "Sale o Sale": los 12 premios se adjudican del 1° al 12° respetando el orden de las 20 ubicaciones del extracto oficial; si un número sorteado no fue abonado, el premio pasa automáticamente al siguiente puesto hasta adjudicar los 12 premios.</div>
                                <div>• Organiza: Asoc. Civil Unión Vecinal Barrio Carolina 2 · Sede Vecinal · Consultas: 264 509 9234.</div>
                            </div>
                        </div>
                    </div>

                    <!-- 1/3 Registro de Venta de Números -->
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
            </div>
        </div>
    </main>
</body>
</html>`;
}

async function main() {
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
    const cartones = JSON.parse(fs.readFileSync(CARTONES_JSON_PATH, 'utf8'));
    const carton1 = cartones[0];

    const html = buildSampleHtml(carton1);
    fs.writeFileSync(HTML_PATH, html, 'utf8');

    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 980, height: 1400, deviceScaleFactor: 1.8 });
        await page.goto('file:///' + HTML_PATH.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 30000 });

        await page.pdf({
            path: PDF_PATH,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true
        });

        await page.emulateMediaType('print');
        const sheet = await page.$('.sample-sheet');
        await sheet.screenshot({ path: PNG_PATH });
    } finally {
        await browser.close();
    }

    console.log('✅ Ejemplo generado HTML:', HTML_PATH);
    console.log('✅ Ejemplo generado PDF: ', PDF_PATH);
    console.log('✅ Captura PNG:          ', PNG_PATH);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
