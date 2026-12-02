const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');
const CARTONES_JSON_PATH = path.join(WEB_DIR, 'cartones.json');
const CARTONES_JS_PATH = path.join(WEB_DIR, 'cartones.js');
const DOCS_DIR = path.join(ROOT, 'docs');

const AFICHE_PATH = path.join(DOCS_DIR, 'afiche_sorteo_2026_meschini.jpg');
const HTML_PATH = path.join(DOCS_DIR, 'CARTONES_IMPRIMIBLES_A4.html');
const PDF_DOBLE_FAZ_PATH = path.join(DOCS_DIR, 'CARTONES_IMPRIMIBLES_A4.pdf');
const PDF_FRENTES_PATH = path.join(DOCS_DIR, 'CARTONES_FRENTES_25_HOJAS_A4.pdf');
const PDF_DORSO_UNICO_PATH = path.join(DOCS_DIR, 'CARTONES_DORSO_UNICO_A4.pdf');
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

function buildFrontCardHtml(c) {
    const numLabel = String(c.id).padStart(3, '0');
    const rowsHtml = c.numeros.map(n => `
        <tr>
            <td class="td-num">${n}</td>
            <td class="td-name"></td>
            <td class="td-tel"></td>
        </tr>
    `).join('');

    return `
        <div class="card-front">
            <div class="front-header">
                <div class="front-header-top">
                    <div class="front-brand">
                        <span class="org">ASOC. CIVIL UNIÓN VECINAL BARRIO CAROLINA 2</span>
                        <span class="event">GRAN SORTEO ANUAL 2026</span>
                    </div>
                    <div class="carton-badge">CARTÓN N° ${numLabel}</div>
                </div>
                <div class="front-subbar">
                    <span>Sorteo: Mié 30/12/2026 · 21:00 hs (Quiniela Nocturna SJ)</span>
                    <span class="valor">VALOR CARTÓN: $40.000</span>
                </div>
            </div>

            <table class="buyers-table">
                <thead>
                    <tr>
                        <th class="th-num">N°</th>
                        <th class="th-name">NOMBRE Y APELLIDO</th>
                        <th class="th-tel">TELÉFONO</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>

            <div class="front-footer">
                <div class="resp-line">Responsable: ____________________________________________</div>
                <div class="foot-meta">
                    <span>Consultas: 264 509 9234 · Sede Vecinal B° Carolina 2</span>
                    <span class="dorso-hint">Premios y condiciones al dorso ↻</span>
                </div>
            </div>
        </div>
    `;
}

function buildBackCardHtml(aficheDataUri) {
    return `
        <div class="card-back">
            <div class="back-poster-wrap">
                <img src="${aficheDataUri}" alt="Gran Sorteo Anual 2026 - Barrio Carolina 2" class="back-poster">
            </div>
            <div class="back-conditions">
                <div class="cond-title">CONDICIONES DEL SORTEO — MODALIDAD "SALE O SALE"</div>
                <div class="cond-body">
                    <div>• Juegan 100 cartones (del 000 al 999, 10 números por cartón). Valor del cartón: $40.000.</div>
                    <div>• Sorteo: Mié. 30/12/2026 21:00 hs por Quiniela Nocturna de San Juan (últimas 3 cifras).</div>
                    <div>• Los 12 premios (incl. 6° Pastelería Carolina Meschini) se asignan del 1° al 12° por orden del extracto oficial (1° al 20° lugar); si un número no fue abonado, pasa al siguiente hasta entregar los 12 premios.</div>
                </div>
            </div>
        </div>
    `;
}

function wrapPage(quadrantsHtml, pageTagClass = '') {
    return `
        <section class="page ${pageTagClass}">
            <span class="cut-icon cut-v">✂</span>
            <span class="cut-icon cut-h">✂</span>
            ${quadrantsHtml.join('\n')}
        </section>
    `;
}

function buildFrontPage(slice) {
    const quadrants = slice.map((c, idx) => {
        const isLeft = idx % 2 === 0;
        const isTop = idx < 2;
        const classes = ['quadrant', isLeft ? 'col-left' : 'col-right', isTop ? 'row-top' : 'row-bottom'].join(' ');
        return `<div class="${classes}">${buildFrontCardHtml(c)}</div>`;
    });
    return wrapPage(quadrants, 'page-front');
}

function buildBackPage(aficheDataUri) {
    const quadrants = [0, 1, 2, 3].map(idx => {
        const isLeft = idx % 2 === 0;
        const isTop = idx < 2;
        const classes = ['quadrant', isLeft ? 'col-left' : 'col-right', isTop ? 'row-top' : 'row-bottom'].join(' ');
        return `<div class="${classes}">${buildBackCardHtml(aficheDataUri)}</div>`;
    });
    return wrapPage(quadrants, 'page-back');
}

function buildFullHtmlDocument(pagesHtml, title, showPrintButton = true) {
    const btnHtml = showPrintButton
        ? `<button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir 100 Cartones Doble Faz (50 Págs A4)</button>`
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
        .page {
            width: 210mm;
            height: 297mm;
            margin: 10px auto;
            background: #ffffff;
            display: grid;
            grid-template-columns: 105mm 105mm;
            grid-template-rows: 148.5mm 148.5mm;
            overflow: hidden;
            position: relative;
            box-shadow: 0 4px 18px rgba(15, 23, 42, 0.18);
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
            left: 105mm;
            top: 1.5mm;
            transform: translateX(-50%) rotate(90deg);
        }
        .cut-h {
            top: 148.5mm;
            left: 1.5mm;
            transform: translateY(-50%);
        }
        .quadrant {
            width: 105mm;
            height: 148.5mm;
            padding: 5mm;
            position: relative;
        }
        .quadrant.col-left {
            border-right: 1px dashed #94a3b8;
        }
        .quadrant.row-top {
            border-bottom: 1px dashed #94a3b8;
        }

        /* ================= FRENTE ================= */
        .card-front {
            border: 1.5px solid #15394f;
            border-radius: 4px;
            height: 100%;
            padding: 2.2mm 2.8mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #ffffff;
        }
        .front-header-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 2mm;
        }
        .front-brand {
            display: flex;
            flex-direction: column;
            min-width: 0;
        }
        .front-brand .org {
            font-size: 5.5pt;
            font-weight: 700;
            color: #475569;
            letter-spacing: 0.15px;
            line-height: 1.1;
            white-space: nowrap;
        }
        .front-brand .event {
            font-size: 9pt;
            font-weight: 900;
            color: #15394f;
            line-height: 1.15;
            letter-spacing: 0.2px;
        }
        .carton-badge {
            background: #15394f;
            color: #ffffff;
            font-size: 9.2pt;
            font-weight: 900;
            padding: 1.2mm 2.2mm;
            border-radius: 3px;
            letter-spacing: 0.3px;
            white-space: nowrap;
            flex-shrink: 0;
        }
        .front-subbar {
            background: #f1f5f9;
            border: 0.8px solid #cbd5e1;
            border-radius: 3px;
            padding: 0.9mm 1.8mm;
            margin-top: 1.2mm;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 5.7pt;
            font-weight: 700;
            color: #1e293b;
            gap: 1.5mm;
        }
        .front-subbar .valor {
            color: #8b261d;
            font-weight: 900;
            white-space: nowrap;
        }

        .buyers-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin: 1mm 0;
        }
        .buyers-table thead tr {
            height: 5mm;
            background: #15394f;
            color: #ffffff;
        }
        .buyers-table th {
            font-size: 6.4pt;
            font-weight: 800;
            border: 0.8px solid #15394f;
            letter-spacing: 0.2px;
        }
        .buyers-table .th-num {
            width: 14.5mm;
            text-align: center;
        }
        .buyers-table .th-name {
            width: 49.5mm;
            text-align: left;
            padding-left: 2mm;
        }
        .buyers-table .th-tel {
            text-align: left;
            padding-left: 2mm;
        }
        .buyers-table tbody tr {
            height: 9.5mm;
        }
        .buyers-table td.td-num {
            background: #f8fafc;
            font-family: Consolas, 'Courier New', monospace;
            font-size: 11pt;
            font-weight: 900;
            color: #0f172a;
            text-align: center;
            border: 0.8px solid #64748b;
        }
        .buyers-table td.td-name,
        .buyers-table td.td-tel {
            background: #ffffff;
            border: 0.8px solid #94a3b8;
        }

        .front-footer {
            display: flex;
            flex-direction: column;
            gap: 0.8mm;
        }
        .resp-line {
            font-size: 6.3pt;
            font-weight: 700;
            color: #1e293b;
            white-space: nowrap;
            overflow: hidden;
        }
        .foot-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 5.5pt;
            font-weight: 600;
            color: #475569;
        }
        .foot-meta .dorso-hint {
            color: #15394f;
            font-weight: 800;
        }

        /* ================= DORSO (OPCIÓN B) ================= */
        .card-back {
            border: 1.5px solid #15394f;
            border-radius: 4px;
            height: 100%;
            padding: 1.4mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #1b8fb3;
        }
        .back-poster-wrap {
            width: 100%;
            height: 112.5mm;
            background: #1b8fb3;
            border-radius: 2px;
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
        .back-conditions {
            background: #f7f0dc;
            border: 1px solid #15394f;
            border-radius: 3px;
            padding: 1.2mm 1.8mm;
            color: #0f172a;
            height: 22mm;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        .cond-title {
            font-size: 6pt;
            font-weight: 900;
            color: #8b261d;
            text-align: center;
            margin-bottom: 0.5mm;
            letter-spacing: 0.2px;
        }
        .cond-body {
            font-size: 5.25pt;
            line-height: 1.18;
            font-weight: 600;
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
        .print-btn:hover {
            background: #1e4e6b;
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
    ${btnHtml}
    ${pagesHtml}
</body>
</html>`;
}

function buildMarkdownControl(cartones) {
    let md = `# 🎟️ Planilla Maestra de Control — 100 Cartones (Gran Sorteo Anual 2026)\n\n`;
    md += `**Asociación Civil Unión Vecinal Barrio Carolina 2**  \n`;
    md += `*Fecha de Sorteo:* **Miércoles 30/12/2026 — 21:00 hs** *(Quiniela Nocturna de San Juan — Modalidad "Sale o Sale")*  \n`;
    md += `*Valor del Cartón:* **$40.000** · *Total de cartones:* **100** (\`CARTÓN N° 001\` al \`CARTÓN N° 100\`) · *Números por cartón:* **10 únicos (1 por centena, 000–999)**  \n`;
    md += `*Formato de impresión:* **4 cartones por hoja A4 doble faz** (25 hojas físicas / 50 páginas frente y dorso)\n\n`;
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
        const hoja = Math.ceil(c.id / 4);
        md += `| **CARTÓN N° ${numLabel}** | \`${c.numeros.join(' · ')}\` | Hoja ${hoja} (de 25) |\n`;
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

async function main() {
    const regenerar = process.argv.includes('--regenerar');
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
    if (!fs.existsSync(AFICHE_PATH)) {
        throw new Error(`No se encontró el afiche corregido en ${AFICHE_PATH}`);
    }

    const cartones = loadOrCreateCartones(regenerar);
    validateCartones(cartones);

    const aficheDataUri = 'data:image/jpeg;base64,' + fs.readFileSync(AFICHE_PATH).toString('base64');

    const frontPagesArr = [];
    const interleavedPagesArr = [];
    const singleBackHtml = buildBackPage(aficheDataUri);

    for (let h = 0; h < 25; h++) {
        const slice = cartones.slice(h * 4, (h + 1) * 4);
        const frontHtml = buildFrontPage(slice);
        frontPagesArr.push(frontHtml);
        interleavedPagesArr.push(frontHtml);
        interleavedPagesArr.push(singleBackHtml);
    }

    const fullHtml = buildFullHtmlDocument(
        interleavedPagesArr.join('\n'),
        '100 Cartones Doble Faz A4 - Gran Sorteo Anual 2026 - Barrio Carolina 2',
        true
    );
    const frontsOnlyHtml = buildFullHtmlDocument(
        frontPagesArr.join('\n'),
        '100 Cartones (Solo Frentes 25 Hojas A4) - Barrio Carolina 2',
        false
    );
    const backOnlyHtml = buildFullHtmlDocument(
        singleBackHtml,
        'Dorso Único (4 por Hoja A4) - Barrio Carolina 2',
        false
    );

    fs.writeFileSync(HTML_PATH, fullHtml, 'utf8');
    fs.writeFileSync(MD_PATH, buildMarkdownControl(cartones), 'utf8');

    const browser = await launchBrowser();
    try {
        // 1. PDF Doble Faz completo (50 páginas)
        const p1 = await browser.newPage();
        await p1.goto('file:///' + HTML_PATH.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 });
        await p1.pdf({
            path: PDF_DOBLE_FAZ_PATH,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            timeout: 60000
        });
        await p1.close();

        // 2. PDF Solo Frentes (25 páginas)
        const p2 = await browser.newPage();
        await p2.setContent(frontsOnlyHtml, { waitUntil: 'load', timeout: 60000 });
        await p2.pdf({
            path: PDF_FRENTES_PATH,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            timeout: 60000
        });
        await p2.close();

        // 3. PDF Dorso Único (1 página)
        const p3 = await browser.newPage();
        await p3.setContent(backOnlyHtml, { waitUntil: 'load', timeout: 60000 });
        await p3.pdf({
            path: PDF_DORSO_UNICO_PATH,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            timeout: 60000
        });
        await p3.close();
    } finally {
        await browser.close();
    }

    console.log(`✅ Generado HTML:         ${HTML_PATH}`);
    console.log(`✅ Generado MD:           ${MD_PATH}`);
    console.log(`✅ Generado PDF DobleFaz: ${PDF_DOBLE_FAZ_PATH}`);
    console.log(`✅ Generado PDF Frentes:  ${PDF_FRENTES_PATH}`);
    console.log(`✅ Generado PDF Dorso:    ${PDF_DORSO_UNICO_PATH}`);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
