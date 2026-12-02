const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');
const CARTONES_JSON_PATH = path.join(WEB_DIR, 'cartones.json');
const CARTONES_JS_PATH = path.join(WEB_DIR, 'cartones.js');
const DOCS_DIR = path.join(ROOT, 'docs');

const FLYER_REL = './afiche_sorteo_2026_oficial.jpg';
const FLYER_ABS = path.join(DOCS_DIR, 'afiche_sorteo_2026_oficial.jpg');

const HTML_FULL_PATH = path.join(DOCS_DIR, 'CARTONES_IMPRIMIBLES_A4.html');
const PDF_FULL_PATH = path.join(DOCS_DIR, 'CARTONES_IMPRIMIBLES_A4.pdf');
const PDF_FRENTES_PATH = path.join(DOCS_DIR, 'CARTONES_SOLO_FRENTES_34_HOJAS.pdf');
const PDF_DORSOS_PATH = path.join(DOCS_DIR, 'CARTONES_SOLO_DORSOS_34_HOJAS.pdf');

const HTML_SAMPLE_PATH = path.join(DOCS_DIR, 'EJEMPLO_HOJA_3_CARTONES_A4.html');
const PDF_SAMPLE_PATH = path.join(DOCS_DIR, 'EJEMPLO_HOJA_3_CARTONES_A4.pdf');
const MD_PATH = path.join(DOCS_DIR, 'PLANILLA_CONTROL_100_CARTONES.md');

const TMP_FRENTES_HTML = path.join(DOCS_DIR, '_tmp_frentes.html');
const TMP_DORSOS_HTML = path.join(DOCS_DIR, '_tmp_dorsos.html');

const PNG_FRENTE_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/final_3cartones_frente.png';
const PNG_DORSO_PATH = 'C:/Users/clarr/.gemini/antigravity/brain/956c21d1-14d8-4092-b486-8338554ec650/final_3cartones_dorso.png';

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
                        <div class="valor-pill">VALOR CARTÓN: $&nbsp;40.000 ($&nbsp;4.000 c/núm.)</div>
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
            <!-- Columna 1: Flyer Oficial -->
            <div class="back-poster-wrap">
                <img src="${FLYER_REL}" alt="Gran Sorteo Anual 2026 - Barrio Carolina 2" class="back-poster">
            </div>

            <!-- Columna 2: Recaudación mejorada sin cortes + Condiciones Sale o Sale -->
            <div class="back-middle">
                <div class="fund-box">
                    <div class="fund-title">
                        RIFA PARA RECAUDAR FONDOS<br>
                        CONSTRUCCIÓN DE LA SEDE SOCIAL
                    </div>
                    <div class="fund-body">
                        <div class="fund-subtitle">Distribución de la recaudación:</div>
                        <div class="fund-item">• Cuotas sociales (hasta ene. 2027): <b class="nowrap">$&nbsp;5.000</b></div>
                        <div class="fund-item">• Compra de materiales: <b class="nowrap">$&nbsp;35.000</b></div>
                        <div class="fund-divider"></div>
                        <div class="fund-total">Valor del cartón: <span class="nowrap">$&nbsp;40.000</span></div>
                        <div class="fund-subnote">Cada cartón participa con <b class="nowrap">10&nbsp;números</b><br>(valor por número individual: <b class="nowrap">$&nbsp;4.000</b>).</div>
                    </div>
                </div>

                <div class="cond-box">
                    <div class="cond-title">CONDICIONES — MODALIDAD "SALE O SALE"</div>
                    <div class="cond-list">
                        <div>• Juegan 100 cartones (<span class="nowrap">000 al 999</span>) el Mié. 30/12/2026 a las <span class="nowrap">21:00 hs</span> por Quiniela Nocturna de San Juan (últimas 3 cifras).</div>
                        <div>• Los 12 premios se adjudican del 1° al 12° según el orden de las 20 ubicaciones del extracto oficial; si un número no fue abonado, pasa al siguiente puesto hasta entregar todos los premios.</div>
                        <div>• Consultas: <span class="nowrap">264 509 9234</span> · Sede Vecinal B° Carolina 2.</div>
                    </div>
                </div>
            </div>

            <!-- Columna 3 (~1/3): Control de Números Pre-impreso -->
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

function buildPageSlots(slice, renderFn, pageClass) {
    const slots = [];
    for (let s = 0; s < 3; s++) {
        const carton = slice[s];
        const showCut = s < slice.length && s < 2; // guía de corte debajo de slots 0 y 1 (y debajo del 100 en la hoja 34)
        const cutHtml = showCut
            ? `<span class="cut-icon cut-left">✂</span><span class="cut-icon cut-right">✂</span>`
            : '';

        if (!carton) {
            slots.push(`<div class="slot empty-slot"></div>`);
        } else {
            slots.push(`<div class="slot ${showCut ? 'with-cut' : ''}">${renderFn(carton)}${cutHtml}</div>`);
        }
    }
    return `
    <section class="page ${pageClass}">
        ${slots.join('\n        ')}
    </section>`;
}

function buildHtmlDocument(pagesHtml, title, printBtnText = '') {
    const btnHtml = printBtnText
        ? `<button class="print-btn no-print" onclick="window.print()">${printBtnText}</button>`
        : '';

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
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
        .nowrap {
            white-space: nowrap;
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
        .empty-slot {
            background: #ffffff;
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
            gap: 1.6mm;
            height: 100%;
            min-width: 0;
        }
        .fund-box {
            background: #fcf6e3;
            border: 1.2px solid #b45309;
            border-radius: 4px;
            padding: 1.8mm 2.1mm;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        .fund-title {
            font-size: 6.8pt;
            font-weight: 900;
            color: #15394f;
            line-height: 1.18;
            text-align: center;
            border-bottom: 1px solid #e2d5b5;
            padding-bottom: 1mm;
            margin-bottom: 1mm;
        }
        .fund-body {
            font-size: 5.75pt;
            line-height: 1.3;
            color: #0f172a;
        }
        .fund-subtitle {
            font-weight: 800;
            color: #1e293b;
            margin-bottom: 0.4mm;
        }
        .fund-item {
            padding-left: 0.5mm;
            line-height: 1.32;
        }
        .fund-divider {
            border-top: 1px dashed #d6c59e;
            margin: 1mm 0 0.8mm 0;
        }
        .fund-total {
            font-size: 6.6pt;
            font-weight: 900;
            color: #8b261d;
            line-height: 1.2;
        }
        .fund-subnote {
            font-size: 5.6pt;
            line-height: 1.25;
            color: #334155;
            margin-top: 0.5mm;
        }

        .cond-box {
            background: #f1f5f9;
            border: 1px solid #94a3b8;
            border-radius: 4px;
            padding: 1.7mm 2.1mm;
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        .cond-title {
            font-size: 6.2pt;
            font-weight: 900;
            color: #8b261d;
            margin-bottom: 0.7mm;
            letter-spacing: 0.15px;
        }
        .cond-list {
            font-size: 5.45pt;
            line-height: 1.25;
            color: #1e293b;
            font-weight: 600;
            display: flex;
            flex-direction: column;
            gap: 0.7mm;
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
    ${btnHtml}
    ${pagesHtml}
</body>
</html>`;
}

function buildMarkdownControl(cartones) {
    let md = `# 🎟️ Planilla Maestra de Control — 100 Cartones (Gran Sorteo Anual 2026)\n\n`;
    md += `**Asociación Civil Unión Vecinal Barrio Carolina 2**  \n`;
    md += `*Finalidad:* **RIFA PARA RECAUDAR FONDOS PARA LA CONSTRUCCIÓN DE LA SEDE SOCIAL**  \n`;
    md += `*Distribución por cartón:* Cuotas sociales **$ 5.000** (hasta enero de 2027) | Compra de materiales **$ 35.000**  \n`;
    md += `*Valor del cartón:* **$ 40.000** *(10 números por cartón · Valor por número individual: **$ 4.000**)*  \n`;
    md += `*Fecha de Sorteo:* **Miércoles 30/12/2026 — 21:00 hs** *(Quiniela Nocturna de San Juan — Modalidad "Sale o Sale")*  \n`;
    md += `*Formato de impresión:* **3 cartones apaisados por hoja A4 doble faz** (34 hojas físicas / 68 páginas frente y dorso)\n\n`;
    md += `### 🎁 Premios Oficiales del Sorteo\n`;
    md += `1. Canasta Navideña\n`;
    md += `2. Perfume Belara de Mary Kay\n`;
    md += `3. Una sesión de Osteopatía — Clínica Trinidad Plaza *(Facundo Reible)*\n`;
    md += `4. Pizza a elección *(Pizzería Verona)*\n`;
    md += `5. Asesoría Letrada *(Guillermo Meritello)*\n`;
    md += `6. Postre 4/4 *(Pastelería Carolina Meschini)*\n`;
    md += `7. 1 Caja de Vino Colón Selecto Dulce Fresco Durazno\n`;
    md += `8. Una Caja de Vino Graffigna Cabernet Sauvignon\n`;
    md += `9. 1 Set de Productos Aceite de Oliva y Aceitunas *(Terra Cosentino)*\n`;
    md += `10. Canasta de Verduras *(Verdulería Menta)*\n`;
    md += `11. Adorno Navideño y Atrapa Sueños *(Mary Oyola)*\n`;
    md += `12. Laminado de Cejas *(Tiara de la Rosa)*\n\n`;
    md += `### 📋 Detalle de Cartones y Ubicación por Hoja\n\n`;
    md += `| Cartón | Números Asignados (10) | Hoja Física (Doble Faz) |\n`;
    md += `| :---: | :--- | :---: |\n`;

    for (const c of cartones) {
        const numLabel = String(c.id).padStart(3, '0');
        const hoja = Math.ceil(c.id / 3);
        md += `| **CARTÓN N° ${numLabel}** | \`${c.numeros.join(' · ')}\` | Hoja ${hoja} (de 34) |\n`;
    }
    return md;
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

async function renderPdfFromFile(browser, htmlFilePath, pdfOutputPath) {
    const page = await browser.newPage();
    try {
        await page.goto('file:///' + htmlFilePath.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 });
        await page.pdf({
            path: pdfOutputPath,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            timeout: 60000
        });
    } finally {
        await page.close();
    }
}

async function main() {
    const regenerar = process.argv.includes('--regenerar');
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
    if (!fs.existsSync(FLYER_ABS)) {
        throw new Error(`No se encontró el flyer oficial en ${FLYER_ABS}`);
    }

    const cartones = loadOrCreateCartones(regenerar);
    validateCartones(cartones);

    const totalHojas = Math.ceil(cartones.length / 3); // 34 hojas
    const frontPages = [];
    const backPages = [];
    const interleavedPages = [];

    for (let h = 0; h < totalHojas; h++) {
        const slice = cartones.slice(h * 3, (h + 1) * 3);
        const fPage = buildPageSlots(slice, buildFrontCardHtml, 'page-front');
        const bPage = buildPageSlots(slice, buildBackCardHtml, 'page-back');
        frontPages.push(fPage);
        backPages.push(bPage);
        interleavedPages.push(fPage);
        interleavedPages.push(bPage);
    }

    const fullHtml = buildHtmlDocument(
        interleavedPages.join('\n'),
        '100 Cartones Doble Faz (3 por Hoja A4) - Barrio Carolina 2',
        '🖨️ Imprimir 100 Cartones Doble Faz (68 Págs A4)'
    );
    const frontsOnlyHtml = buildHtmlDocument(
        frontPages.join('\n'),
        '100 Cartones - Solo Frentes (34 Hojas A4) - Barrio Carolina 2'
    );
    const backsOnlyHtml = buildHtmlDocument(
        backPages.join('\n'),
        '100 Cartones - Solo Dorsos (34 Hojas A4) - Barrio Carolina 2'
    );
    const sampleHtml = buildHtmlDocument(
        [interleavedPages[0], interleavedPages[1]].join('\n'),
        'Ejemplo Hoja A4 - 3 Cartones Apaisados (001-003) - Barrio Carolina 2',
        '🖨️ Imprimir Hoja Ejemplo (3 Cartones A4 Doble Faz)'
    );

    fs.writeFileSync(HTML_FULL_PATH, fullHtml, 'utf8');
    fs.writeFileSync(HTML_SAMPLE_PATH, sampleHtml, 'utf8');
    fs.writeFileSync(MD_PATH, buildMarkdownControl(cartones), 'utf8');
    fs.writeFileSync(TMP_FRENTES_HTML, frontsOnlyHtml, 'utf8');
    fs.writeFileSync(TMP_DORSOS_HTML, backsOnlyHtml, 'utf8');

    const browser = await launchBrowser();
    try {
        await renderPdfFromFile(browser, HTML_FULL_PATH, PDF_FULL_PATH);
        await renderPdfFromFile(browser, TMP_FRENTES_HTML, PDF_FRENTES_PATH);
        await renderPdfFromFile(browser, TMP_DORSOS_HTML, PDF_DORSOS_PATH);
        await renderPdfFromFile(browser, HTML_SAMPLE_PATH, PDF_SAMPLE_PATH);

        // Capturar vistas previas de la Hoja 1 (Frente y Dorso)
        const previewPage = await browser.newPage();
        try {
            await previewPage.setViewport({ width: 960, height: 1360, deviceScaleFactor: 1.6 });
            await previewPage.goto('file:///' + HTML_SAMPLE_PATH.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 30000 });
            await previewPage.emulateMediaType('print');
            const pages = await previewPage.$$('.page');
            if (pages.length >= 2) {
                await pages[0].screenshot({ path: PNG_FRENTE_PATH });
                await pages[1].screenshot({ path: PNG_DORSO_PATH });
            }
        } finally {
            await previewPage.close();
        }
    } finally {
        await browser.close();
        if (fs.existsSync(TMP_FRENTES_HTML)) fs.unlinkSync(TMP_FRENTES_HTML);
        if (fs.existsSync(TMP_DORSOS_HTML)) fs.unlinkSync(TMP_DORSOS_HTML);
    }

    console.log('✅ HTML Completo:   ', HTML_FULL_PATH);
    console.log('✅ PDF Doble Faz:   ', PDF_FULL_PATH);
    console.log('✅ PDF Solo Frentes:', PDF_FRENTES_PATH);
    console.log('✅ PDF Solo Dorsos: ', PDF_DORSOS_PATH);
    console.log('✅ PDF Ejemplo:     ', PDF_SAMPLE_PATH);
    console.log('✅ MD Control:      ', MD_PATH);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
