const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'quiniela.json');
const DOCS_DIR = path.join(ROOT, 'docs');
const HTML_PATH = path.join(DOCS_DIR, 'RESUMEN_VENDIDOS_1_PAGINA.html');
const MD_PATH = path.join(DOCS_DIR, 'RESUMEN_VENDIDOS_1_PAGINA.md');
const PDF_PATH = path.join(DOCS_DIR, 'RESUMEN_VENDIDOS_1_PAGINA.pdf');

const PRECIO_NUMERO = 3000;

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function toTitleCaseEs(text) {
    const minusculas = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e']);
    return text
        .split(' ')
        .filter(Boolean)
        .map((word, idx) => {
            if (/^([A-Z]\.?|[IVX]+)$/.test(word)) return word;
            const lower = word.toLocaleLowerCase('es-AR');
            if (idx > 0 && minusculas.has(lower)) return lower;
            return lower.charAt(0).toLocaleUpperCase('es-AR') + lower.slice(1);
        })
        .join(' ');
}

function normalizeName(num, rawVecino) {
    if (num === '089' && String(rawVecino).trim() === '567') {
        return 'Tel. 2645108291 (C.214)';
    }

    let clean = String(rawVecino || '-')
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (!clean) clean = '-';
    clean = toTitleCaseEs(clean);

    // Casos extensos conocidos y recorte seguro si supera 26 caracteres
    if (clean === 'Daniela Elisa Andreoni López') {
        clean = 'Daniela Andreoni López';
    } else if (clean === 'Galdeano Rodríguez Pablo Federico') {
        clean = 'Pablo Galdeano Rodríguez';
    }

    if (clean.length > 26) {
        const parts = clean.split(' ');
        if (parts.length >= 3) {
            const shortened = `${parts[0]} ${parts[parts.length - 1]}`;
            clean = shortened.length <= 26 ? shortened : clean.slice(0, 25) + '…';
        } else {
            clean = clean.slice(0, 25) + '…';
        }
    }

    return clean;
}

async function generatePdf(htmlPath, pdfPath) {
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

async function main() {
    if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });

    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    const paid = Object.entries(db.numeros || {})
        .filter(([, v]) => v.estado === 'PAGADO')
        .map(([num, v]) => ({
            numero: num,
            nombre: normalizeName(num, v.vecino)
        }))
        .sort((a, b) => parseInt(a.numero, 10) - parseInt(b.numero, 10));

    if (paid.length !== 262) {
        console.warn(`⚠️ Cantidad inesperada de pagados: ${paid.length} (se esperaban 262)`);
    }

    const totalRecaudado = paid.length * PRECIO_NUMERO;
    const totalFmt = `$${totalRecaudado.toLocaleString('es-AR')}`;
    const numCols = 4;
    const rows = Math.ceil(paid.length / numCols);

    const cols = Array.from({ length: numCols }, (_, c) =>
        paid.slice(c * rows, (c + 1) * rows)
    );

    // 1. Generar HTML
    const colTablesHtml = cols.map(colItems => {
        const rowsHtml = Array.from({ length: rows }, (_, r) => {
            const item = colItems[r];
            if (!item) {
                return `<tr class="empty-row"><td class="num">&nbsp;</td><td class="name">&nbsp;</td></tr>`;
            }
            return `<tr><td class="num">${escapeHtml(item.numero)}</td><td class="name" title="${escapeHtml(item.nombre)}">${escapeHtml(item.nombre)}</td></tr>`;
        }).join('\n');

        return `
        <table class="col-table">
            <thead>
                <tr>
                    <th class="num">N°</th>
                    <th class="name">Nombre</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml}
            </tbody>
        </table>`;
    }).join('\n');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Resumen de Números Vendidos - Barrio Carolina II</title>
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
        .sheet {
            background: #ffffff;
            max-width: 900px;
            margin: 12px auto;
            padding: 10px 12px;
            box-shadow: 0 4px 18px rgba(15, 23, 42, 0.12);
            border-radius: 6px;
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1.5px solid #1e3a8a;
            padding-bottom: 4px;
            margin-bottom: 5px;
            min-height: 11mm;
        }
        .header-left h1 {
            font-size: 10.5pt;
            font-weight: 800;
            color: #1e3a8a;
            letter-spacing: 0.2px;
            line-height: 1.15;
        }
        .header-left p {
            font-size: 7.5pt;
            color: #475569;
            font-weight: 600;
            margin-top: 1px;
        }
        .header-stats {
            display: flex;
            align-items: center;
            gap: 8px;
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 4px;
            padding: 3px 8px;
            font-size: 7.5pt;
            color: #1e3a8a;
            white-space: nowrap;
        }
        .header-stats strong.total {
            color: #047857;
            font-size: 8.5pt;
            font-weight: 800;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 2.5mm;
            align-items: start;
        }
        .col-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 7.2pt;
            line-height: 1.15;
        }
        .col-table thead th {
            background: #1e3a8a;
            color: #ffffff;
            font-weight: 700;
            padding: 2px 3px;
            text-align: left;
            border: 0.5px solid #1e3a8a;
            font-size: 7pt;
        }
        .col-table thead th.num {
            width: 24px;
            text-align: center;
        }
        .col-table tbody td {
            padding: 1px 3px;
            border: 0.5px solid #cbd5e1;
            vertical-align: middle;
        }
        .col-table tbody tr:nth-child(even) {
            background: #f8fafc;
        }
        .col-table tbody td.num {
            width: 24px;
            text-align: center;
            font-family: Consolas, 'Courier New', monospace;
            font-weight: 700;
            color: #1e293b;
        }
        .col-table tbody td.name {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            color: #0f172a;
        }
        .col-table tbody tr.empty-row td {
            border-color: #e2e8f0;
            background: #ffffff;
        }
        .footer {
            margin-top: 5px;
            padding-top: 4px;
            border-top: 1px solid #cbd5e1;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 7.5pt;
            font-weight: 700;
            color: #1e293b;
        }
        .footer .recaudacion {
            color: #047857;
            font-size: 8.5pt;
        }
        .print-btn {
            position: fixed;
            bottom: 18px;
            right: 18px;
            background: #1e3a8a;
            color: #ffffff;
            border: none;
            border-radius: 999px;
            padding: 10px 18px;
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
            .sheet {
                width: 198mm;
                max-width: 198mm;
                margin: 0;
                padding: 0;
                box-shadow: none;
                border-radius: 0;
            }
            .no-print {
                display: none !important;
            }
        }
    </style>
</head>
<body>
    <button class="print-btn no-print" onclick="window.print()">🖨️ Imprimir / Guardar en 1 Página</button>

    <div class="sheet">
        <header class="header">
            <div class="header-left">
                <h1>BONO CONTRIBUCIÓN SEDE SOCIAL - BARRIO CAROLINA II</h1>
                <p>Resumen de Números Vendidos (Orden Numérico)</p>
            </div>
            <div class="header-stats">
                <span><strong>${paid.length}</strong> Números Vendidos</span>
                <span>·</span>
                <span>Valor: <strong>$${PRECIO_NUMERO.toLocaleString('es-AR')}</strong></span>
                <span>·</span>
                <span>TOTAL RECAUDADO: <strong class="total">${totalFmt}</strong></span>
            </div>
        </header>

        <div class="grid">
            ${colTablesHtml}
        </div>

        <footer class="footer">
            <span>Total: ${paid.length} números vendidos</span>
            <span class="recaudacion">Recaudación Total: ${totalFmt}</span>
        </footer>
    </div>
</body>
</html>`;

    fs.writeFileSync(HTML_PATH, html, 'utf8');

    // 2. Generar Markdown en 4 columnas (8 columnas totales)
    let md = `# 📋 Resumen de Números Vendidos — Barrio Carolina II\n\n`;
    md += `**${paid.length} números vendidos** · Valor unitario: **$${PRECIO_NUMERO.toLocaleString('es-AR')}** · **Total Recaudado: ${totalFmt}**\n\n`;
    md += `| N° | Nombre | N° | Nombre | N° | Nombre | N° | Nombre |\n`;
    md += `| :---: | :--- | :---: | :--- | :---: | :--- | :---: | :--- |\n`;

    for (let r = 0; r < rows; r++) {
        const cells = cols.map(colItems => {
            const item = colItems[r];
            return item ? `**${item.numero}** | ${item.nombre}` : ` | `;
        });
        md += `| ${cells.join(' | ')} |\n`;
    }

    fs.writeFileSync(MD_PATH, md, 'utf8');

    // 3. Renderizar PDF A4 con Puppeteer
    await generatePdf(HTML_PATH, PDF_PATH);

    console.log(`✅ Generado HTML: ${HTML_PATH}`);
    console.log(`✅ Generado MD:   ${MD_PATH}`);
    console.log(`✅ Generado PDF:  ${PDF_PATH}`);
    console.log(`📊 Total vendidos: ${paid.length} | Recaudado: ${totalFmt} | Filas por columna: ${rows}`);
}

main().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});
