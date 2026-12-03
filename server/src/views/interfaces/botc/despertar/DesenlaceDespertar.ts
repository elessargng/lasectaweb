/** Un desenlace posible de lo que hace el demonio: quién muere (null: nadie) y quien gasta su habilidad, con su recordatorio. */
export interface DesenlaceDespertar {
  muere: string | null;
  gasta?: { asiento: string; personaje: string; texto: string };
}
