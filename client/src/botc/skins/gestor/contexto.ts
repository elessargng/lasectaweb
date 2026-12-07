import { createContext } from 'react';

/** Lo que necesitan los campos del editor: la sesión, la skin que se edita y si se puede cambiar. */
export interface ContextoEditor {
  token: string;
  idSkin: string;
  /** Las del repositorio no se cambian: se ven, y se clonan o se versionan. */
  soloLectura: boolean;
}
export const EditorSkinContexto = createContext<ContextoEditor>({ token: '', idSkin: '', soloLectura: true });

/** Un valor que la skin hereda: cuál es y de qué skin sale (su nombre). */
export interface Heredado {
  valor: string;
  de: string;
}
