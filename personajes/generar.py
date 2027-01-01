"""Pasa una ilustracion generada (docs/prompts-ilustraciones.md) a icono de personaje.

uso: python generar.py <imagen> <id del personaje> <bueno|malvado>

La imagen es el dibujo en tinta sobre fondo transparente. Sale recortado, a 400x400, y
teñido: el de un personaje bueno, <id>.png en azul y <id>-malvado.png en rojo; el de uno
malvado, <id>.png en rojo y <id>-bueno.png en azul. Se guardan en iconos/, que el
servidor del juego sirve por delante de los iconos descargados (mismo nombre de archivo).

Necesita Pillow y numpy.
"""
import os
import sys

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
LADO = 400
# Cuanto del lienzo puede ocupar: los alargados, mas ancho, para que no se queden pequeños
ANCHO, ALTO, DIAGONAL = 0.78, 0.66, 0.93
# La ficha pinta el icono algo subido: aqui baja para quedar centrado en su circulo
BAJA = 0.05
# De la tinta a la luz: oscuro, medio y claro
AZUL = [(14, 30, 64), (47, 108, 180), (214, 230, 246)]
ROJO = [(58, 8, 12), (160, 32, 42), (244, 214, 208)]
VARIANTES = {'bueno': (('', AZUL), ('-malvado', ROJO)), 'malvado': (('', ROJO), ('-bueno', AZUL))}


def recortar(im, umbral=24):
    ys, xs = np.where(np.asarray(im)[:, :, 3] > umbral)
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def encajar(im):
    im = recortar(im)
    diagonal = (im.width ** 2 + im.height ** 2) ** 0.5
    escala = LADO * min(ANCHO / im.width, ALTO / im.height, DIAGONAL / diagonal)
    im = im.resize((round(im.width * escala), round(im.height * escala)), Image.LANCZOS)
    lienzo = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
    lienzo.paste(im, ((LADO - im.width) // 2, (LADO - im.height) // 2 + round(LADO * BAJA)))
    return lienzo


def tenir(im, rampa):
    px = np.asarray(im).astype(float)
    luz = (0.299 * px[..., 0] + 0.587 * px[..., 1] + 0.114 * px[..., 2]) / 255
    bajo, alto = np.percentile(luz[px[..., 3] > 32], [2, 98])
    t = np.clip((luz - bajo) / (alto - bajo), 0, 1)
    canales = [np.interp(t, [0, 0.5, 1], [c[i] for c in rampa]) for i in range(3)]
    return Image.fromarray(np.dstack(canales + [px[..., 3]]).astype('uint8'), 'RGBA')


def generar(imagen, ident, alineamiento):
    icono = encajar(Image.open(imagen).convert('RGBA'))
    for sufijo, rampa in VARIANTES[alineamiento]:
        # Con paleta: pesa la cuarta parte y no se nota a este tamaño
        tenir(icono, rampa).quantize(colors=96, method=Image.Quantize.FASTOCTREE).save(
            os.path.join(AQUI, 'iconos', f'{ident}{sufijo}.png'), optimize=True)


if __name__ == '__main__':
    generar(*sys.argv[1:4])
