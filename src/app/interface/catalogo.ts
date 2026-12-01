// Datos de prueba del catálogo. Cuando llegue el endpoint, esto pasa a venir del backend.

export interface Sucursal {
    nombre: string;
    /** Si es true, la celda se colorea según el nivel de stock */
    semaforo: boolean;
}

export interface Neumatico {
    articulo: number;
    proveedor: string;
    medida: string;
    diseno: string;
    precio: number;
    /** Opcional: URL de la foto del neumático */
    imagen?: string;
    /** Mismo orden que el array SUCURSALES */
    stock: number[];

    // ---- Características (opcionales hasta que vengan del backend) ----
    /** Índice de carga, ej. 82 */
    indiceCarga?: number;
    /** Índice de velocidad, ej. 'T' */
    indiceVelocidad?: string;
    /** Auto, Camioneta, SUV, Utilitario… */
    tipo?: string;
    /** Verano, Invierno, All Season… */
    temporada?: string;
    origen?: string;
    runFlat?: boolean;
    descripcion?: string;
}

const RUTA_IMAGENES = 'assets/images/neumaticos';

/**
 * URL de la imagen del neumático. Si el producto trae `imagen`, usa esa;
 * si no, la arma por diseño: FM601 → assets/images/neumaticos/1-FM601-m.webp
 */
export function imagenNeumatico(n: Neumatico): string {
    return n.imagen ?? `${RUTA_IMAGENES}/1-${n.diseno.toUpperCase()}-m.webp`;
}

export interface MedidaParseada {
    ancho: string;
    perfil: string;
    rodado: string;
}

/** "175/65 R14" → { ancho: '175', perfil: '65', rodado: '14' } */
export function parsearMedida(medida: string): MedidaParseada | null {
    const m = medida.match(/(\d{3})\s*\/\s*(\d{2})\s*Z?R?\s*(\d{2})/i);
    return m ? { ancho: m[1], perfil: m[2], rodado: m[3] } : null;
}

// ---- Filtro por medida (ancho / perfil / rodado) ----

export interface FiltroMedida {
    ancho: string;
    perfil: string;
    rodado: string;
}

export const FILTRO_MEDIDA_VACIO: FiltroMedida = { ancho: '', perfil: '', rodado: '' };

/** true si el neumático cumple con los campos elegidos (los vacíos no filtran) */
export function coincideMedida(n: Neumatico, f: FiltroMedida): boolean {
    if (!f.ancho && !f.perfil && !f.rodado) return true;
    const m = parsearMedida(n.medida);
    if (!m) return false;
    return (
        (!f.ancho || m.ancho === f.ancho) &&
        (!f.perfil || m.perfil === f.perfil) &&
        (!f.rodado || m.rodado === f.rodado)
    );
}

/** Índice de carga → kg por neumático (tabla ETRTO, rango habitual) */
const CARGA_KG: Record<number, number> = {
    75: 387, 76: 400, 77: 412, 78: 425, 79: 437, 80: 450, 81: 462, 82: 475, 83: 487, 84: 500,
    85: 515, 86: 530, 87: 545, 88: 560, 89: 580, 90: 600, 91: 615, 92: 630, 93: 650, 94: 670,
    95: 690, 96: 710, 97: 730, 98: 750, 99: 775, 100: 800, 101: 825, 102: 850, 103: 875,
    104: 900, 105: 925, 106: 950, 107: 975, 108: 1000, 109: 1030, 110: 1060,
};

/** Índice de velocidad → km/h máxima */
const VELOCIDAD_KMH: Record<string, number> = {
    N: 140, P: 150, Q: 160, R: 170, S: 180, T: 190, U: 200, H: 210, V: 240, W: 270, Y: 300,
};

export function cargaKg(indice?: number): number | null {
    return indice ? (CARGA_KG[indice] ?? null) : null;
}

export function velocidadKmh(indice?: string): number | null {
    return indice ? (VELOCIDAD_KMH[indice.toUpperCase()] ?? null) : null;
}

export const SUCURSALES: Sucursal[] = [

    { nombre: 'MATRIZ', semaforo: true },
    { nombre: 'NEUQUÉN', semaforo: false },
    { nombre: 'BS AS', semaforo: false },
];

export const NEUMATICOS: Neumatico[] = [
    {
        articulo: 21788, proveedor: 'Kumho', medida: '175/65 R14', diseno: 'KR26', precio: 18247,
        stock: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        indiceCarga: 82, indiceVelocidad: 'T', tipo: 'Auto', temporada: 'Verano', origen: 'Corea del Sur',
        descripcion: 'Neumático de turismo orientado al confort y bajo ruido de rodadura.',
    },
    {
        articulo: 11330, proveedor: 'Kumho', medida: '185/65 R15', diseno: 'KH17', precio: 133600,
        stock: [0, 0, 0, 0, 0, 0, -1, 0, 0],
        indiceCarga: 88, indiceVelocidad: 'H', tipo: 'Auto', temporada: 'Verano', origen: 'Corea del Sur',
    },
    {
        articulo: 60030, proveedor: 'Firemax', medida: '175/70 R14', diseno: 'FM316', precio: 134204,
        stock: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        indiceCarga: 84, indiceVelocidad: 'T', tipo: 'Auto', origen: 'China',
    },
    {
        articulo: 60080, proveedor: 'Firemax', medida: '185/65 R14', diseno: 'FM316', precio: 141562,
        stock: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        indiceCarga: 86, indiceVelocidad: 'H', tipo: 'Auto', origen: 'China',
    },
    {
        articulo: 60605, proveedor: 'Firemax', medida: '175/65 R14', diseno: 'FM601', precio: 147800,
        stock: [21, 115, 53, 8, 42, 28, -4201, 1, -4130],
        indiceCarga: 82, indiceVelocidad: 'H', tipo: 'Auto', temporada: 'Verano', origen: 'China', runFlat: false,
        descripcion: 'Dibujo asimétrico con buen agarre en mojado y desgaste parejo.',
    },
];

/**
 * Stock total de las sucursales con semáforo (las que cuentan para vender).
 * Los saldos negativos cuentan como 0, para que una sucursal en negativo
 * no "reste" el stock real de las demás.
 */
export function stockDisponible(n: Neumatico): number {
    return n.stock.reduce(
        (total, cant, i) => (SUCURSALES[i]?.semaforo ? total + Math.max(0, cant) : total),
        0,
    );
}