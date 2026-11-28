const fs = require('fs');
const path = require('path');

// Generar 1000 números del "000" al "999"
const todosLosNumeros = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, '0'));

// Barajar aleatoriamente con Fisher-Yates
for (let i = todosLosNumeros.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [todosLosNumeros[i], todosLosNumeros[j]] = [todosLosNumeros[j], todosLosNumeros[i]];
}

// Ejemplo de algunos vecinos del sorteo anterior para poblar la demo
const vecinosEjemplo = [
    { vecino: "Cynthia Mirarchi", casa: "José Martí 1211 (sur)", telefono: "5492645112233" },
    { vecino: "Fernando Matus", casa: "Maipú 43, Caucete", telefono: "5492644987448" },
    { vecino: "Juan Ginestar", casa: "Mza B Casa 4", telefono: "5492644819740" },
    { vecino: "Lorena Parra", casa: "Mza A Casa 25", telefono: "5492644223344" },
    { vecino: "Daniela Andreoni", casa: "Mza C Casa 14", telefono: "5492646317735" },
    { vecino: "Claudio Ruiz", casa: "Mza D Casa 14", telefono: "5492644863938" },
    { vecino: "Daniel Barud", casa: "Mza D Casa 10", telefono: "5492645030044" },
    { vecino: "Mariela García", casa: "Mza E Casa 14", telefono: "5492644516492" },
    { vecino: "Cecilia Fiorentino", casa: "Los Almendros 1065", telefono: "5492645017576" },
    { vecino: "Victoria Gimeno", casa: "Mza B Casa 8", telefono: "5492645417522" },
    { vecino: "Natalia Cosentino", casa: "Mza B Casa 3", telefono: "5492645219898" },
    { vecino: "Guillermo Purdham", casa: "Mza E Casa 24", telefono: "5492646611187" },
    { vecino: "Estela Navas", casa: "Mza E Casa 10", telefono: "5492644183926" },
    { vecino: "Lucía Salinas", casa: "Mza E Casa 4", telefono: "5492645880616" }
];

// Repartir en 100 cartones de 10 números
const cartones = [];
for (let c = 1; c <= 100; c++) {
    const numerosCarton = todosLosNumeros.slice((c - 1) * 10, c * 10).sort();
    
    // Asignar algunos como pagados o reservados como ejemplo inicial
    let estado = 'LIBRE';
    let comprador = null;
    let fechaPago = null;

    if (c <= vecinosEjemplo.length) {
        estado = 'PAGADO';
        comprador = vecinosEjemplo[c - 1];
        fechaPago = new Date(Date.now() - (100 - c) * 3600000).toLocaleString('es-AR', { timeZone: 'America/Argentina/San_Juan' });
    } else if (c === vecinosEjemplo.length + 1 || c === vecinosEjemplo.length + 2) {
        estado = 'RESERVADO';
        comprador = { vecino: "Reserva en proceso", casa: "Mza A", telefono: "Pendiente de pago" };
    }

    cartones.push({
        id: c,
        numeroCarton: String(c).padStart(2, '0'),
        estado: estado,
        numeros: numerosCarton,
        comprador: comprador,
        fechaPago: fechaPago
    });
}

const outputDir = path.join(__dirname, '..', 'web');
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

fs.writeFileSync(path.join(outputDir, 'cartones.json'), JSON.stringify(cartones, null, 2), 'utf8');
console.log('✅ 100 cartones generados exitosamente en web/cartones.json');
console.log('Total numeros asignados:', cartones.reduce((acc, c) => acc + c.numeros.length, 0));
