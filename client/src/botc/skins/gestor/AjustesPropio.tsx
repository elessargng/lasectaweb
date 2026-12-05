import { useId, useRef, useState } from 'react';
import type { CapaPropia, EfectoPropio } from '../tipos';
import { CampoArchivo, CLASE_BOTON_PEQUENO, CLASE_CONTROL } from './campos';
import { CAPA_NUEVA } from './propioNuevo';

/** Como mucho, tantas capas (lo mismo que en el servidor). */
const MAX_CAPAS = 4;

const MOVIMIENTOS: [EfectoPropio['movimiento'], string][] = [
  ['aparecer', 'Aparecen y se apagan, aquí y allá'],
  ['caer', 'Caen'],
  ['subir', 'Suben'],
  ['derecha', 'Hacia la derecha'],
  ['izquierda', 'Hacia la izquierda'],
];

/**
 * Un número que se escribe con calma: se guarda al salir del campo (o con Intro),
 * llevado a su rango; mientras, se puede escribir cualquier cosa.
 */
const CampoNumero = ({
  etiqueta,
  valor,
  min,
  max,
  unidad,
  onCambio,
}: {
  etiqueta: string;
  valor: number;
  min: number;
  max: number;
  unidad: string;
  onCambio: (v: number) => void;
}) => {
  const id = useId();
  const [texto, setTexto] = useState(String(valor));
  const [antes, setAntes] = useState(valor);
  if (antes !== valor) {
    setAntes(valor);
    setTexto(String(valor));
  }
  const guardar = () => {
    const n = Number(texto.replace(',', '.'));
    const v = Number.isFinite(n) && texto.trim() !== '' ? Math.min(max, Math.max(min, Math.round(n))) : valor;
    setTexto(String(v));
    if (v !== valor) onCambio(v);
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-on-surface">
        {etiqueta}
      </label>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={guardar}
          onKeyDown={(e) => e.key === 'Enter' && guardar()}
          aria-describedby={`${id}-rango`}
          className={`${CLASE_CONTROL} w-24`}
        />
        <span id={`${id}-rango`} className="text-xs text-on-surface-muted">
          {unidad}, de {min} a {max}
        </span>
      </span>
    </div>
  );
};

/**
 * Los ajustes del efecto propio en el gestor: cómo se mueve, su tamaño, su velocidad,
 * si brilla y sus capas (de 1 a 4 imágenes, una encima de otra, cada una con su giro).
 * Cada capa es un grupo con su leyenda; al añadir una, el foco va a su imagen, y al
 * quitarla, a «Añadir capa».
 */
const AjustesPropio = ({
  numero,
  propio: p,
  token,
  onCambio,
}: {
  /** El número del efecto en la lista (para los nombres de los grupos). */
  numero: number;
  propio: EfectoPropio;
  token: string;
  onCambio: (p: EfectoPropio) => void;
}) => {
  const id = useId();
  const anadir = useRef<HTMLButtonElement>(null);
  const capasRef = useRef<HTMLDivElement>(null);
  // Tras añadir una capa, el foco a su primer botón: «Subir» su imagen (cuando ya está pintada)
  const enfocarCapa = (i: number) =>
    requestAnimationFrame(() => capasRef.current?.querySelectorAll<HTMLElement>('[data-capa]')[i]?.querySelector<HTMLButtonElement>('button')?.focus());

  const cambiar = (cambio: Partial<EfectoPropio>) => onCambio({ ...p, ...cambio });
  const cambiarCapa = (i: number, cambio: Partial<CapaPropia>) => cambiar({ capas: p.capas.map((c, j) => (j === i ? { ...c, ...cambio } : c)) });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-on-surface-muted">
        Sube imágenes PNG o WebP con fondo transparente (de unos 512 px). Las capas se ponen una encima de otra, centradas: la primera, debajo.
      </p>
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-movimiento`} className="text-sm text-on-surface">
            Movimiento
          </label>
          <select
            id={`${id}-movimiento`}
            className={CLASE_CONTROL}
            value={p.movimiento}
            onChange={(e) => cambiar({ movimiento: e.target.value as EfectoPropio['movimiento'] })}
          >
            {MOVIMIENTOS.map(([k, nombre]) => (
              <option key={k} value={k}>
                {nombre}
              </option>
            ))}
          </select>
        </div>
        <CampoNumero etiqueta="Tamaño mínimo" unidad="px" min={8} max={300} valor={p.tamano[0]} onCambio={(v) => cambiar({ tamano: [v, Math.max(v, p.tamano[1])] })} />
        <CampoNumero etiqueta="Tamaño máximo" unidad="px" min={8} max={300} valor={p.tamano[1]} onCambio={(v) => cambiar({ tamano: [Math.min(v, p.tamano[0]), v] })} />
        {p.movimiento !== 'aparecer' && (
          <CampoNumero etiqueta="Velocidad" unidad="px por segundo" min={5} max={300} valor={p.velocidad} onCambio={(v) => cambiar({ velocidad: v })} />
        )}
        <label className="flex items-center gap-2 text-sm text-on-surface">
          <input
            type="checkbox"
            checked={!!p.brillo}
            onChange={(e) => cambiar({ brillo: e.target.checked || undefined })}
            className="h-4 w-4 accent-theme-main focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main"
          />
          Brilla (suma luz, como las runas)
        </label>
      </div>

      <div ref={capasRef} className="flex flex-col gap-3">
        {p.capas.map((c, i) => (
          <fieldset key={i} data-capa className="flex flex-col gap-3 rounded border border-outline-ghost p-3">
            <legend className="px-1 font-ui text-xs uppercase tracking-wider text-theme-main">
              Capa {i + 1}
              {p.capas.length > 1 && (i === 0 ? ' (la de abajo)' : i === p.capas.length - 1 ? ' (la de arriba)' : '')}
              <span className="sr-only"> del efecto {numero}</span>
            </legend>
            <CampoArchivo etiqueta="Imagen" valor={c.imagen || undefined} tipos={['imagen']} token={token} onCambio={(u) => cambiarCapa(i, { imagen: u ?? '' })} />
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-giro-${i}`} className="text-sm text-on-surface">
                  Giro
                </label>
                <select
                  id={`${id}-giro-${i}`}
                  className={CLASE_CONTROL}
                  value={c.giro}
                  onChange={(e) => {
                    const giro = e.target.value as CapaPropia['giro'];
                    cambiarCapa(i, { giro, vueltas: giro === 'no' ? undefined : (c.vueltas ?? 6) });
                  }}
                >
                  <option value="no">No gira</option>
                  <option value="horario">Como las agujas del reloj</option>
                  <option value="antihorario">Al revés que las agujas del reloj</option>
                </select>
              </div>
              {c.giro !== 'no' && (
                <CampoNumero etiqueta="Vueltas por minuto" unidad="vueltas" min={1} max={60} valor={c.vueltas ?? 6} onCambio={(v) => cambiarCapa(i, { vueltas: v })} />
              )}
              {p.capas.length > 1 && (
                <button
                  type="button"
                  className={CLASE_BOTON_PEQUENO}
                  onClick={() => {
                    cambiar({ capas: p.capas.filter((_, j) => j !== i) });
                    requestAnimationFrame(() => anadir.current?.focus());
                  }}
                >
                  Quitar capa {i + 1}
                </button>
              )}
            </div>
          </fieldset>
        ))}
      </div>
      {p.capas.length < MAX_CAPAS && (
        <button
          ref={anadir}
          type="button"
          className={`${CLASE_BOTON_PEQUENO} self-start`}
          onClick={() => {
            cambiar({ capas: [...p.capas, CAPA_NUEVA] });
            enfocarCapa(p.capas.length);
          }}
        >
          Añadir capa
        </button>
      )}
    </div>
  );
};

export default AjustesPropio;
