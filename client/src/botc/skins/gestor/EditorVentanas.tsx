import { useId } from 'react';
import { esArchivoFuente, FUENTES_SALA } from '../useAplicarSkin';
import type { VentanasSkin } from '../tipos';
import { CampoArchivo, CampoColor, CampoNumero, CLASE_CONTROL, Grupo } from './campos';
import type { Heredado } from './contexto';

/** Un campo de las ventanas: dónde va (ruta dentro de `ventanas`), cómo se llama y de qué clase es. */
type Campo =
  | { ruta: string[]; etiqueta: string; clase: 'color' | 'icono' | 'imagen' | 'si' }
  | { ruta: string[]; etiqueta: string; clase: 'numero'; min: number; max: number; unidad: 'px' | 'grados'; paso?: number };

const color = (ruta: string, etiqueta: string): Campo => ({ ruta: ruta.split('.'), etiqueta, clase: 'color' });
const px = (ruta: string, etiqueta: string, min: number, max: number): Campo => ({ ruta: ruta.split('.'), etiqueta, clase: 'numero', min, max, unidad: 'px' });
const giro = (ruta: string, etiqueta = 'Giro'): Campo => ({ ruta: ruta.split('.'), etiqueta, clase: 'numero', min: -5, max: 5, unidad: 'grados', paso: 0.5 });
const icono = (ruta: string, etiqueta: string): Campo => ({ ruta: ruta.split('.'), etiqueta, clase: 'icono' });

/** Un título: su tamaño, color, sombra, giro y si va en mayúsculas. */
const titulo = (base: string, min = 12, max = 96): Campo[] => [
  px(`${base}.tamano`, 'Tamaño del título', min, max),
  color(`${base}.color`, 'Color del título'),
  color(`${base}.sombra`, 'Sombra del título'),
  giro(`${base}.giro`, 'Giro del título'),
  { ruta: `${base}.mayusculas`.split('.'), etiqueta: 'Título en mayúsculas', clase: 'si' },
];
const burbuja = (base: string, de: string): Campo[] => [
  color(`${base}.fondo`, `Fondo ${de}`),
  color(`${base}.texto`, `Texto ${de}`),
  color(`${base}.borde`, `Borde ${de}`),
  px(`${base}.radio`, `Esquinas ${de}`, 0, 30),
  px(`${base}.tamano`, `Letra ${de}`, 12, 24),
];

const TIPOS: [string, string][] = [
  ['aldeanos', 'Aldeanos'],
  ['forasteros', 'Forasteros'],
  ['esbirros', 'Esbirros'],
  ['demonios', 'Demonios'],
];
const PESTANAS: [string, string][] = [
  ['mensajes', 'Mensajes'],
  ['conversaciones', 'Charlas'],
  ['npcs', 'NPCs'],
  ['faroles', 'Faroles'],
  ['skin', 'Skin'],
  ['panel', 'Botón «Panel»'],
];

/** Cada grupo del formulario y, dentro, sus apartados con sus campos. */
const GRUPOS: { leyenda: string; ayuda?: string; apartados: { leyenda?: string; campos: Campo[] }[] }[] = [
  {
    leyenda: 'Marco de las ventanas',
    ayuda: 'El del reparto de la partida y el del panel lateral. Lo que no cambies se queda como siempre.',
    apartados: [
      {
        campos: [
          color('marco.fondo', 'Fondo'),
          { ruta: ['marco', 'imagen'], etiqueta: 'Imagen de fondo', clase: 'imagen' },
          color('marco.trama', 'Trama de puntos'),
          color('marco.borde', 'Borde'),
          px('marco.grosor', 'Grosor del borde', 0, 12),
          px('marco.radio', 'Esquinas', 0, 30),
          color('marco.sombra', 'Sombra dura'),
          color('marco.filo', 'Filo de fuera'),
        ],
      },
    ],
  },
  {
    leyenda: 'Reparto de la partida',
    apartados: [
      { campos: titulo('reparto.titulo') },
      { leyenda: 'Jugadores vivos', campos: [color('reparto.vivos.fondo', 'Fondo de la pegatina'), color('reparto.vivos.texto', 'Texto de la pegatina'), giro('reparto.vivos.giro')] },
      { leyenda: 'Números', campos: [px('reparto.numero.tamano', 'Tamaño', 16, 120), color('reparto.numero.color', 'Color')] },
      ...TIPOS.map(([t, nombre]) => ({
        leyenda: nombre,
        campos: [
          color(`reparto.tipos.${t}.color`, 'Color'),
          color(`reparto.tipos.${t}.hondo`, 'Color del fondo'),
          color(`reparto.tipos.${t}.tinta`, 'Color del nombre'),
          icono(`reparto.tipos.${t}.icono`, 'Icono (en las tarjetas)'),
        ],
      })),
    ],
  },
  {
    leyenda: 'Panel lateral',
    apartados: [
      {
        leyenda: 'Barra de pestañas',
        campos: [color('panel.barra.fondo', 'Fondo'), color('panel.barra.activa', 'Pestaña elegida'), color('panel.barra.textoActiva', 'Texto de la elegida'), color('panel.barra.texto', 'Texto de las demás')],
      },
      { leyenda: 'Iconos', campos: PESTANAS.map(([p, nombre]) => icono(`panel.iconos.${p}`, nombre)) },
      { leyenda: 'Contadores', campos: [color('panel.contador.fondo', 'Fondo'), color('panel.contador.texto', 'Texto'), giro('panel.contador.giro')] },
    ],
  },
  {
    leyenda: 'Chat',
    apartados: [
      { campos: titulo('chat.titulo') },
      { leyenda: 'Conversación elegida', campos: [color('chat.canal.fondo', 'Fondo'), color('chat.canal.texto', 'Texto'), giro('chat.canal.giro')] },
      { leyenda: 'Sin mensajes', campos: [icono('chat.vacio.icono', 'Icono'), color('chat.vacio.estallido', 'Estallido de detrás'), px('chat.vacio.tamano', 'Tamaño del título', 14, 60)] },
      { leyenda: 'Burbujas de los demás', campos: burbuja('chat.burbuja', 'de las burbujas') },
      { leyenda: 'Burbujas propias', campos: burbuja('chat.propia', 'de las propias') },
      {
        leyenda: 'Campo de escribir',
        campos: [color('chat.entrada.fondo', 'Fondo'), color('chat.entrada.borde', 'Borde'), color('chat.entrada.enviar', 'Botón de enviar'), icono('chat.entrada.iconoEnviar', 'Icono de enviar')],
      },
    ],
  },
  {
    leyenda: 'Título del guion',
    ayuda: 'La cartela del centro de la cabecera: el nombre del guion, su versión (si el nombre acaba con una, como «Alpha08d» o «v2») y el autor. Con algo cambiado, va con la letra de los títulos de las ventanas.',
    apartados: [
      {
        campos: [
          color('cartela.fondo', 'Fondo'),
          color('cartela.trama', 'Trama de puntos'),
          color('cartela.borde', 'Borde (y contorno del título)'),
          px('cartela.grosor', 'Grosor del borde', 0, 6),
          color('cartela.sombra', 'Sombra dura'),
          giro('cartela.giro'),
        ],
      },
      { leyenda: 'Nombre', campos: titulo('cartela.titulo', 14, 40) },
      { leyenda: 'Versión', campos: [color('cartela.version.fondo', 'Fondo de la pegatina'), color('cartela.version.texto', 'Texto de la pegatina'), giro('cartela.version.giro')] },
      { leyenda: 'Autor', campos: [color('cartela.autor.color', 'Color'), giro('cartela.autor.giro')] },
    ],
  },
];

type Objeto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const leer = (o: unknown, ruta: string[]): unknown => ruta.reduce<unknown>((x, k) => (esObjeto(x) ? x[k] : undefined), o);

/** Pone (o, con undefined, quita) un valor; lo que se queda vacío desaparece. */
function poner(o: Objeto | undefined, [k, ...resto]: string[], valor: unknown): Objeto | undefined {
  const dentro = resto.length ? poner(esObjeto(o?.[k]) ? (o![k] as Objeto) : undefined, resto, valor) : valor;
  const r: Objeto = { ...o, [k]: dentro };
  if (dentro === undefined || dentro === '') delete r[k];
  return Object.keys(r).length ? r : undefined;
}

/**
 * Las ventanas de la skin en el gestor: las fuentes, el marco, el reparto, el panel
 * lateral, el chat y la cartela del título del guion. Cada campo dice lo que hereda (y de quién) mientras no ponga lo suyo.
 */
const EditorVentanas = ({
  ventanas,
  heredadas,
  her,
  onCambio,
}: {
  ventanas: VentanasSkin | undefined;
  /** Lo heredado de otras skins (sin lo de serie). */
  heredadas: VentanasSkin | undefined;
  /** Lo heredado de una clave (con puntos, desde la definición) y de quién. */
  her: (clave: string, valor: string | undefined) => Heredado | undefined;
  onCambio: (v: VentanasSkin | undefined) => void;
}) => {
  const id = useId();
  const cambiar = (ruta: string[], valor: unknown) => onCambio(poner(ventanas as Objeto, ruta, valor) as VentanasSkin | undefined);
  const heredado = (ruta: string[]) => {
    const v = leer(heredadas, ruta);
    return v === undefined ? undefined : her(['ventanas', ...ruta].join('.'), String(v));
  };

  const campo = (c: Campo) => {
    const clave = c.ruta.join('.');
    const valor = leer(ventanas, c.ruta);
    const h = heredado(c.ruta);
    if (c.clase === 'color') return <CampoColor key={clave} etiqueta={c.etiqueta} valor={valor as string | undefined} heredado={h} onCambio={(v) => cambiar(c.ruta, v)} />;
    if (c.clase === 'numero')
      return (
        <CampoNumero
          key={clave}
          etiqueta={c.etiqueta}
          valor={valor as number | undefined}
          heredado={h && { valor: Number(h.valor), de: h.de }}
          min={c.min}
          max={c.max}
          paso={c.paso}
          unidad={c.unidad}
          onCambio={(v) => cambiar(c.ruta, v)}
        />
      );
    if (c.clase === 'si') return <SiNo key={clave} etiqueta={c.etiqueta} valor={valor as boolean | undefined} heredado={h} onCambio={(v) => cambiar(c.ruta, v)} />;
    return (
      <CampoArchivo
        key={clave}
        etiqueta={c.etiqueta}
        valor={valor as string | undefined}
        heredado={h}
        tipos={['imagen']}
        conSvg={c.clase === 'icono'}
        onCambio={(u) => cambiar(c.ruta, u)}
      />
    );
  };

  const fuente = (clave: 'titulos' | 'texto', etiqueta: string) => {
    const valor = ventanas?.fuentes?.[clave];
    const h = heredado(['fuentes', clave]);
    const idSel = `${id}-fuente-${clave}`;
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor={idSel} className="text-sm text-on-surface min-w-40">
            {etiqueta}
          </label>
          <select
            id={idSel}
            className={CLASE_CONTROL}
            value={esArchivoFuente(valor) ? 'subida' : (valor ?? '')}
            onChange={(e) => cambiar(['fuentes', clave], e.target.value === 'subida' ? undefined : e.target.value || undefined)}
          >
            <option value="">{h ? `La heredada, de ${h.de}` : 'La de la skin'}</option>
            {FUENTES_SALA.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
            <option value="subida">Una subida (WOFF2, TTF u OTF)</option>
          </select>
        </div>
        {(esArchivoFuente(valor) || valor === undefined) && (
          <CampoArchivo
            etiqueta={`Archivo de la fuente de ${etiqueta.toLowerCase()}`}
            valor={esArchivoFuente(valor) ? valor : undefined}
            tipos={['fuente']}
            onCambio={(u) => cambiar(['fuentes', clave], u)}
          />
        )}
      </div>
    );
  };

  return (
    <>
      <Grupo leyenda="Letras de las ventanas" ayuda="Para el reparto de la partida, el panel lateral y el título del guion. Sin ellas, las de la skin.">
        {fuente('titulos', 'Títulos y números')}
        {fuente('texto', 'Texto')}
      </Grupo>
      <Grupo leyenda="Forma del reparto">
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor={`${id}-forma`} className="text-sm text-on-surface min-w-40">
            Cada tipo, en
          </label>
          <select
            id={`${id}-forma`}
            className={CLASE_CONTROL}
            value={ventanas?.reparto?.forma ?? ''}
            onChange={(e) => cambiar(['reparto', 'forma'], e.target.value || undefined)}
          >
            <option value="">{heredadas?.reparto?.forma === 'tarjeta' ? 'Lo heredado (tarjetas)' : 'Como siempre (arcos)'}</option>
            <option value="arco">Arcos de piedra</option>
            <option value="tarjeta">Tarjetas con su icono</option>
          </select>
        </div>
      </Grupo>
      {GRUPOS.map((g) => (
        <Grupo key={g.leyenda} leyenda={g.leyenda} ayuda={g.ayuda}>
          {g.apartados.map((a, i) =>
            a.leyenda ? (
              <Grupo key={a.leyenda} leyenda={a.leyenda}>
                {a.campos.map(campo)}
              </Grupo>
            ) : (
              <div key={i} className="flex flex-col gap-4">
                {a.campos.map(campo)}
              </div>
            ),
          )}
        </Grupo>
      ))}
    </>
  );
};

/** Sí, no o lo de siempre (o lo heredado). */
const SiNo = ({ etiqueta, valor, heredado, onCambio }: { etiqueta: string; valor: boolean | undefined; heredado?: Heredado; onCambio: (v: boolean | undefined) => void }) => {
  const id = useId();
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <label htmlFor={id} className="text-sm text-on-surface min-w-0 flex-1">
        {etiqueta}
      </label>
      <select id={id} className={CLASE_CONTROL} value={valor === undefined ? '' : valor ? 'si' : 'no'} onChange={(e) => onCambio(e.target.value === '' ? undefined : e.target.value === 'si')}>
        <option value="">{heredado ? `Lo heredado (${heredado.valor === 'true' ? 'sí' : 'no'}, de ${heredado.de})` : 'Como siempre'}</option>
        <option value="si">Sí</option>
        <option value="no">No</option>
      </select>
    </div>
  );
};

export default EditorVentanas;
