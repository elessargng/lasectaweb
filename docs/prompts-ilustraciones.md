# Prompts para las ilustraciones propias del juego online

Sustituyen a lo que hoy es copia del material oficial: la ficha (anverso, reversos, sudario y
recordatorio) y los iconos de los 181 personajes. El estilo es el de las ilustraciones que ya
son de La Secta: los tronos de los asientos libres (`client/public/sillas/tronos`), las máscaras
y velas del despertar (`client/public/despertar`) y las manos (`client/public/manos`).

Los prompts van en inglés, que es como mejor responden los generadores. Cada imagen se pide
con un prompt completo: el **bloque de estilo** + lo propio de la pieza. Los generadores no
recuerdan la imagen anterior, así que el bloque de estilo se repite siempre igual.

## 1. Bloque de estilo (se pega al principio de todos los prompts)

```
Hand-inked dark-fantasy illustration in the style of a gothic storybook engraving: bold black
contour lines of varying weight, cross-hatching and fine stipple shading, flat muted colours
with soft painted gradients, slightly worn and aged, a touch of candlelight warmth. Medieval
secret-society mood: crypts, brass, wax, parchment, midnight blue. Palette: midnight ink
#0b0914 and #121a33, aged brass and gold #d4af6a / #ecd29a / #9c7536, parchment #ebe2cc,
deep violet #4b3c86, blood red #9e1b25 only as a small accent. Original design, not based on
any existing board game, logo or franchise. No text, no letters, no numbers, no watermark,
no signature, no frame around the canvas.
```

## 2. La ficha

Todas a 1024×1024, redondas, centradas, de frente (vista cenital, sin perspectiva) y con fondo
transparente fuera del círculo. El nombre del personaje lo escribe la web en arco por la parte
de abajo, y el icono va en el centro: por eso el centro tiene que quedar tranquilo.

### 2.1 Anverso (`skins/default/ficha/anverso.webp`)

```
[STYLE BLOCK]
A single round game token seen exactly from above, filling the canvas, transparent background
outside the circle. Aged ivory-parchment disc with a thin worn brass rim. Around the edge, a
faint engraved border of small occult geometry: interlaced triangles, tiny stars and candle
flames, in pale sepia ink, low contrast. The centre two thirds of the disc is almost empty:
only a very subtle paper grain and a soft warm vignette, so a dark icon and dark lettering
placed on top stay perfectly legible. The lower arc of the border is plainer than the top,
leaving room for a curved name. Flat lighting, no drop shadow, no bevel, no 3D.
```

### 2.2 Reverso (`skins/default/ficha/reverso.webp`)

```
[STYLE BLOCK]
The back of a round game token seen exactly from above, filling the canvas, transparent
background outside the circle. Dark midnight-blue disc with a thin brass rim. In the centre,
an engraved brass emblem: an inverted triangle with a single candle flame inside it, ringed by
a thin circle of small stars. Radiating fine engraved lines from the emblem to the rim, like a
sunburst, in slightly lighter blue. Symmetrical, ornamental, low contrast outside the emblem.
Flat lighting, no drop shadow, no 3D.
```

### 2.3 Reverso de la ficha muerta (`skins/default/ficha/reverso-muerta.webp`)

```
[STYLE BLOCK]
The same token back as a dead version: round disc seen exactly from above, filling the canvas,
transparent background outside the circle. Cold violet-grey veined marble like a tombstone,
thin tarnished pewter rim. The same centre emblem (inverted triangle with a candle inside a
ring of stars) but the candle is snuffed out, with a thin curl of smoke, engraved in dull
silver. A hairline crack across the disc. Desaturated, cold, flat lighting, no 3D.
```

### 2.4 Sudario (`skins/default/ficha/sudario.webp`)

Va encima del avatar del jugador muerto, colgando desde arriba. Formato vertical, 768×1024,
fondo transparente.

```
[STYLE BLOCK]
A burial shroud banner hanging straight down from the top edge of the canvas, transparent
background. Tattered dark grey-black cloth, frayed and torn into two points at the bottom,
heavy inked folds. In the centre of the cloth, a small embroidered pale skull seen from the
front, simple and stylised, in bone white. No pole, no rope, no background, no text.
```

### 2.5 Ficha recordatorio (`client/public/recordatorio.webp`)

Pequeña (se ve a unos 32 px): tiene que ser muy simple. 512×512, fondo transparente.

```
[STYLE BLOCK]
A small round reminder token seen exactly from above, filling the canvas, transparent
background outside the circle. Deep violet disc (#3d2a5c) with a slightly lighter soft centre
and a thin darker violet rim, a faint cloth-like grain. Completely plain: no emblem, no
pattern, no ornament, so a small icon and tiny white lettering placed on top stay legible.
Flat lighting, no 3D.
```

### 2.6 Anverso dorado, para los viajeros

El mismo anverso en oro: la ficha dice que es un viajero y el icono va en tinta negra hasta
que se le da alineamiento (entonces, azul o rojo). Lo mejor es pasarle al generador el
anverso ya hecho como imagen de referencia y pedir solo el cambio de material.

```
[STYLE BLOCK]
The same round game token as the reference image, same engraved border, same layout and same
empty centre, seen exactly from above, transparent background outside the circle. Change only
the material: the disc is now warm brushed gold leaf instead of parchment, with the border
engraved in darker antique gold and a thin polished brass rim. Matte, low contrast, so a black
ink icon and dark lettering placed on top stay perfectly legible. Flat lighting, no drop
shadow, no bevel, no 3D, no shine spots.
```

## 3. Los iconos de los personajes

### Cómo pedirlos

Hoy cada personaje tiene hasta cuatro archivos de 400×400 (el de por defecto, el bueno, el
malvado y el alternativo), que solo cambian de color. Recomendación: **generar un solo icono
por personaje, en tinta sobre un tono neutro, y teñirlo por programa** en azul (bueno), rojo
(malvado) y latón (viajeros, fabled y loric). Son 181 imágenes en vez de más de 500, y la
silueta es idéntica en las variantes.

Prompt de cada icono (se cambia solo la línea `SUBJECT`):

```
[STYLE BLOCK]
A single game-piece icon, centred, on a fully transparent background. SUBJECT: <subject>.
Drawn as one compact emblem with a strong, simple silhouette that reads clearly at 64 pixels:
thick outer contour, few large shapes, minimal inner detail, no tiny elements. Monochrome:
dark sepia ink lines with two or three flat tones of warm grey wash, no other colours. The
emblem fills about 70% of the square canvas with even empty margin all around. No background,
no ground shadow, no border, no circle behind it, no text.
```

Tamaño: 1024×1024 (se reducen a 400×400). Si el generador no da fondo transparente, pedir
«plain flat white background» y se recorta después.

### Los sujetos

Cada sujeto es el motivo del icono de ahora (si son unas gafas, unas gafas), descrito con
palabras para que el generador lo dibuje de nuevo en el estilo de la web. No se le pasa la
imagen original: no tiene que salir igual ni parecida, solo el mismo objeto. Así quien ya
conoce los iconos reconoce cada personaje.

Los de los viajeros se piden como los demás, en un solo tono, y el color se pone después
(`personajes/generar.py`): sin alineamiento, mitad azul y mitad rojo; con alineamiento, de un
solo color. Lo que dice que es un viajero es su ficha, la dorada (apartado 2.6).

#### Aldeanos

| Personaje | SUBJECT |
|---|---|
| Acróbata (acrobat) | two strings of striped triangular bunting flags hanging in a curve |
| Alquimista (alchemist) | a round corked potion flask with a swirl inside and a paper tag tied to its neck showing a skull and crossbones |
| Arsaquillo (alsaahir) | a tall water pipe (hookah) with its hose coiled around the base |
| Amnésico (amnesiac) | a large question mark whose curve holds the silhouette of a man's head in profile |
| Artista (artist) | a paint pot holding four paintbrushes, with drips of paint running down it |
| Ateo (atheist) | a ringed planet with a few small stars around it |
| Aeronauta (balloonist) | a striped hot-air balloon with a small basket |
| Banshee (banshee) | a long-haired woman seen from behind, kneeling with both arms raised to the sky |
| Cazarrecompensas (bountyhunter) | a pair of round dark spectacles with side shields, seen from the front |
| Caníbal (cannibal) | a slice of pie with an eyeball on top |
| Sirvienta (chambermaid) | a straw broom sweeping up a puff of dust |
| Chef (chef) | a tall puffed chef's hat |
| Monaguillo (choirboy) | a group of musical notes with a ribbon winding through them |
| Relojero (clockmaker) | a round clock face with two exposed gears in its centre |
| Cortesano (courtier) | a stemmed wine glass, half full |
| Líder del culto (cultleader) | an inverted triangle with an open eye in its centre and rays spreading to the edges |
| Soñador (dreamer) | a long drifting wisp of cloud curling into soft swirls |
| Empático (empath) | a heart painted in loose brush strokes with a smaller heart inside it |
| Ingeniero (engineer) | a single large cogwheel seen at a slight angle |
| Exorcista (exorcist) | a leather doctor's bag with two buckled straps and a handle |
| Granjero (farmer) | a pitchfork and a hoe crossed |
| Pescador (fisherman) | a large fish leaping, body arched, mouth open |
| Florista (flowergirl) | a single open flower on a long stem with one leaf |
| Bufón (fool) | a jester's cap with curling points, each ending in a small bell |
| Pitonisa (fortuneteller) | a crystal ball on a small scrolled stand, with an open eye inside it |
| Tahúr (gambler) | two dice, one leaning on the other |
| General (general) | a military rank badge: a five-pointed star over a pair of spread chevron wings |
| Chismoso (gossip) | a speech bubble with an exclamation mark inside and a long wavy tail |
| Abuela (grandmother) | a pair of round reading spectacles with folded arms |
| Suma sacerdotisa (highpriestess) | an ancient winged disc with two serpents, wings spread wide and flat |
| Cazador (huntsman) | a snow-capped mountain range with a line of pine trees at its foot |
| Posadero (innkeeper) | a wooden inn sign hanging from a bracket, shield-shaped, with a small house painted on it |
| Investigador (investigator) | a magnifying glass with a thick handle |
| Malabarista (juggler) | three juggling clubs and a ball in mid-air |
| Rey (king) | a fleur-de-lis |
| Caballero (knight) | a knight's helmet with a closed visor and a plume |
| Bibliotecario (librarian) | a thick closed book seen at an angle, with a ribbon bookmark |
| Licántropo (lycanthrope) | a wolf's paw print with four toe pads |
| Mago (magician) | an upturned top hat with a rabbit's ears sticking out and a few stars |
| Matemático (mathematician) | a triangle filled with smaller triangles spiralling inward |
| Alcalde (mayor) | the front of a town hall: a pediment on four columns over three steps |
| Juglar (minstrel) | a lyre |
| Monje (monk) | a wooden ringed cross hanging from a string of prayer beads |
| Vigilante Nocturno (nightwatchman) | an iron street lamp post with two lanterns |
| Noble (noble) | an ornate candelabra with curling arms and four candles |
| Oráculo (oracle) | a stylised ancient eye with a long curling tail under it |
| Pacifista (pacifist) | a dove in flight with spread wings |
| Filósofo (philosopher) | a long-stemmed curved smoking pipe |
| Duende (pixie) | a sitting teddy bear, one eye winking |
| Cultivador de Amapolas (poppygrower) | three poppies on thin stems with a few buds |
| Predicador (preacher) | a thick closed holy book with a cross on its cover and a ribbon bookmark |
| Princesa (princess) | a delicate scrollwork tiara |
| Profesor (professor) | an atom: a nucleus with three crossing orbits and their electrons |
| Guardián de Cuervos (ravenkeeper) | a raven perched on a branch in front of a full moon |
| Sabio (sage) | a thick melting candle with wax running down onto its holder |
| Marinero (sailor) | a ship anchor with a rope wound around it |
| Erudito (savant) | an old wooden wheelchair with a high back and large spoked wheels |
| Costurera (seamstress) | a pair of open sewing scissors with a thread curling around them |
| Elsuyo (shugenja) | a wooden shrine gate with two posts and a curved lintel, a large round moon behind it |
| Exterminador (slayer) | a drawn bow with an arrow ready to fly |
| Encantador de Serpientes (snakecharmer) | a coiled snake rearing up with open jaws |
| Soldado (soldier) | a heraldic shield divided in four quarters, with a star in one and a cross in another |
| Administrador (steward) | an unrolled scroll with lines of handwriting, on two wooden rods |
| Dama del Té (tealady) | a low round teapot with steam curling from its spout |
| Pregonero (towncrier) | a large hand bell with a wooden handle, tilted mid-ring |
| Enterrador (undertaker) | a gravedigger's shovel lying at an angle |
| Tonto del Pueblo (villageidiot) | a big spiral lollipop on a stick with a small bow tied under it |
| Virgen (virgin) | two plain wedding rings, interlocked |
| Lavandera (washerwoman) | a washing line with five garments pegged to it |

#### Forasteros

| Personaje | SUBJECT |
|---|---|
| Barbero (barber) | a striped barber's pole with a ball on top |
| Mayordomo (butler) | a gloved hand holding up a covered serving tray with a domed lid |
| Doncella (damsel) | a lady's high-heeled shoe with a small flower on the toe |
| Borracho (drunk) | a wooden beer tankard overflowing with foam and bubbles |
| Gólem (golem) | a hulking stone golem made of boulders, crouching, seen from the front |
| Matón (goon) | a large handlebar moustache with curled tips |
| Sombrerero (hatter) | a pile of hats: a top hat, a pointed crooked hat and a feathered cap |
| Hereje (heretic) | an ornate cross turned upside down |
| Ermitaño (hermit) | a striped lighthouse on a rock |
| Patoso (klutz) | a banana peel lying open on the ground |
| Lunático (lunatic) | a thick hand-painted spiral |
| Niña de la Luna (moonchild) | an earring: a crescent moon with a small bead, hanging from a hook |
| Mutante (mutant) | a striped circus tent with a small flag on top |
| Ogro (ogre) | a crude wooden club bound with cord at the handle |
| Médico de la Peste (plaguedoctor) | a beaked plague mask with round lenses and loose straps |
| Político (politician) | a striped flag waving on a pole |
| Maestro del Enigma (puzzlemaster) | four jigsaw pieces, some joined and one apart |
| Recluso (recluse) | an oil lamp with a glass chimney, a small flame and a ring handle |
| Santo (saint) | a pair of spread feathered wings |
| Chivato (snitch) | a wide open mouth seen from the side, teeth and tongue showing, as if shouting |
| Adorable (sweetheart) | a ribbon tied in a big bow with two trailing ends |
| Manitas (tinker) | a double-ended spanner |
| Intransigente (zealot) | a fist gripping a bottle by the neck, with flames rising behind it |

#### Esbirros

| Personaje | SUBJECT |
|---|---|
| Asesino (assassin) | a short dagger pointing down at an angle |
| Barón (baron) | a tall top hat with a striped band |
| Artífice (boffin) | a conical laboratory flask with foam boiling over its rim |
| Bombero / Bomberman (boomdandy) | a round black bomb with a lit, sparking fuse |
| Comecocos (cerenovus) | a brain seen from above, one half natural and the other half made of clockwork and gears |
| Abogado del diablo (devilsadvocate) | a pair of balance scales, one pan lower than the other |
| Gemela Malvada (eviltwin) | two identical little girls with pigtails, holding hands |
| Instigador (fearmonger) | a ragged cloaked figure raising one clawed hand high |
| Goblin (goblin) | two rows of teeth floating alone with nothing around them, arranged in a very wide crescent like a grin: an upper row and a lower row of separate blunt teeth, the biggest in the middle and smaller towards the ends, where the crescent curls up into a small hooked point on each side. Only the teeth: no lips, no gums, no tongue, no mouth interior, no face, and empty space between one tooth and the next |
| Padrino (godfather) | a single rosebud on a stem with two leaves |
| Harpía (harpy) | a bird of prey's muscular leg ending in long curved talons |
| Marioneta (marionette) | a puppeteer's wooden control cross with strings hanging down |
| Mente Maestra (mastermind) | a high-backed armchair on a single pedestal foot, seen from the front |
| Chaqueteador (mezepheles) | a feather quill finishing a flourished signature |
| Organillero (organgrinder) | a small capuchin monkey, the trained pet of a street musician, an animal drawn as in a natural history engraving, wearing a little buttoned waistcoat and a small round pillbox cap, sitting and holding out a tin cup for coins |
| Quin-quij (pithag) | a pot-bellied three-legged cauldron with two handles, bubbles and a curl of steam |
| Envenenador (poisoner) | a corked test tube half full of liquid, tilted |
| Psicópata (psychopath) | a hatchet with a long handle |
| Mujer Escarlata (scarletwoman) | a lipstick kiss mark: a pair of full lips |
| Espía (spy) | a masquerade half mask with a ribbon tie |
| Invocador (summoner) | a circle painted in a single rough brush stroke, not quite closed |
| Visir (vizier) | a studded metal circlet with long blade-like points hanging down from it |
| Viuda (widow) | a black widow spider seen from above: small head, large glossy round abdomen, eight long thin legs spread out |
| Bruja (witch) | a crooked pointed witch's hat with a buckled band |
| Hechicero (wizard) | an occult seal: a circle holding a star made of crossing lines and small curls |
| Espectro (wraith) | a ghostly skull suggested only by separate splashes of ink, with no outline: two large angular ink blotches for the eye sockets, a small blot between them for the nose, and below them a fan of thin dripping streaks for the teeth and jaw, tapering to a point; short horizontal splashes and flecks fly out to both sides like wisps. Mirrored left and right like a folded-paper inkblot. The head itself is left empty, only the ink marks imply it. Flat solid ink with rough splattered edges, no hatching and no shading |
| Tatachan (xaan) | a scaled snake looped into a figure of eight, biting its own tail |

#### Demonios

| Personaje | SUBJECT |
|---|---|
| Aljarero (alhadikhia) | a flat-topped felt fez hat seen from the side, with a long tassel and a bead |
| Frank Furt (fanggu) | a hand with long nails holding up a glass orb with clouds swirling inside |
| Diablillo (imp) | a three-pronged trident with barbed tips |
| Zagal (kazali) | an abstract glyph of two spirals joined by sweeping horn-like strokes |
| Legión (legion) | the print left by a wet hand pressed flat against a window pane, seen from the other side: not a hand, only its flat stamped mark, with the blotchy palm and the finger pads as separate smudges and bare gaps at the joints. The print has SIX digits: one thumb out to the side and FIVE fingers side by side, six in total, one more than a human hand. A few thin drips run down from the palm. Flat solid ink, no volume, no skin, no nails, no wrist |
| Leviatán (leviathan) | an interlaced endless knot of flowing bands, wider than tall |
| Monstruito / Monster (lilmonsta) | a bowler hat with tentacles creeping out from under it |
| Leech (lleech) | a single tentacle with suckers rising from a dark puddle |
| Torito / Bull (lordoftyphon) | a bull's head seen from the front, with wide horns |
| Afeira (nodashii) | an octopus seen from the front, bulbous head and eight curling tentacles |
| Ojo (ojo) | a single eyeball wrapped in flames |
| Capo (po) | a round splash of thick liquid with long drips running down |
| Ruka (pukka) | a single long curved fang, like a sickle, dripping one drop of venom |
| Rito / Rite (riot) | an eight-pointed star of arrows pointing outward from a centre |
| Domingoth (shabaloth) | a wide fanged mouth with a huge tongue licking its upper teeth |
| Vigoroso (vigormortis) | an old key whose bow is a small skull, with a pair of wings spread from its shaft |
| Virtuoxo (vortox) | a tornado funnel |
| Blablador (yaggababble) | a set of wind-up chattering teeth on two little feet, wide open |
| Zombie (zombuul) | a rotting hand with torn flesh, reaching upward |

#### Viajeros

| Personaje | SUBJECT |
|---|---|
| Aprendiz (apprentice) | a hammer and a chisel lying side by side |
| Barista (barista) | a steaming cup on a saucer |
| Mendigo (beggar) | an empty wooden bowl |
| Obispo (bishop) | a bishop's mitre with a cross on its front |
| Coleccionista de Huesos (bonecollector) | two large bones crossed and tied together with cord |
| Burócrata (bureaucrat) | a sheaf of written documents with a wax seal |
| Carnicero (butcher) | a butcher's cleaver |
| Cascarrabias / Changer (cacklejack) | a light bulb with a visible filament, with a six-pointed toy jack in front of its base |
| Pervertido (deviant) | a spiked leather collar with a buckle |
| Gángster (gangster) | a fedora hat with a band |
| Gnomo (gnome) | a striped pointed cap whose tip curls over |
| Pistolero (gunslinger) | two flintlock pistols, one above the other |
| Meretriz (harlot) | a laced corset with frilled edges |
| Juez (judge) | a gavel raised over its sounding block |
| Institutriz (matron) | a lorgnette: a pair of spectacles on a long handle |
| Chivo Expiatorio (scapegoat) | a goat's head in profile with a ridged curved horn and a shaggy beard |
| Ladrón (thief) | a large cut diamond with a sparkle |
| Vudú (voudon) | a decorated sugar skull with painted swirls and stars |

#### Fabled

| Personaje | SUBJECT |
|---|---|
| Ángel (angel) | a plain halo ring seen at an angle |
| Budista (buddhist) | an open lotus flower seen from the front |
| La cagué (deusexfiasco) | a hand giving a thumbs up, rising out of a cloud |
| Djinn (djinn) | an oil lamp with a curl of smoke rising from its spout |
| Agorero (doomsayer) | a jagged lightning bolt |
| Duquesa (duchess) | a heavy shoulder cape falling in deep folds, fastened at the neck, with nobody wearing it |
| Barquero (ferryman) | a hooded figure poling a long boat with a curled prow |
| Engañador (fibbin) | a pair of boots with curled-up toes and turned-down cuffs |
| Violinista (fiddler) | a violin with its bow laid across it |
| Bibliotecario del Infierno (hellslibrarian) | a stack of three heavy old books, one with a clasp |
| Revolucionario (revolutionary) | a raised clenched fist |
| Centinela (sentinel) | a tall wrought-iron double gate with scrollwork on top |
| Espíritu de Marfil (spiritofivory) | a mammoth skull seen from the front with two long curved tusks |
| Juguetero (toymaker) | a jointed wooden jumping-jack puppet in a pointed hat, arms and legs flung out |

#### Loric

| Personaje | SUBJECT |
|---|---|
| Mandamás (bigwig) | a judge's long curled wig with nobody wearing it |
| Contrabandista (bootlegger) | a wooden crate on small wheels with a skull and crossbones painted on its side |
| Jardinero (gardener) | a young fern shoot uncurling from a small mound of soil |
| Señor de la guerra / God of War (godofug) | a shaggy fur cap with two big horns and a string of beads along its brim |
| Hindú (hindu) | the Om symbol painted with a brush |
| Truhanes (knaves) | a playing-card jack, mirrored top and bottom as on a card, with puffed striped sleeves and a spear held diagonally |
| Papa (pope) | an apple with a leaf on its stalk and one bite taken out |
| Atrapatormentas (stormcatcher) | a pair of riveted aviator's goggles with a strap |
| Thor (tor) | a tall arched tunnel of nested arches receding into the distance |
| Ventrílocuo (ventriloquist) | a sock puppet on a hand, with bulging eyes and wild stringy hair |
| Bromista / Joker (zenomancer) | a spiral fan of thin curling tendrils, winding like a nautilus shell |

## 4. Avisos antes de generar

- **Nada de marcas ajenas.** «Comecocos», «Bomberman», «Thor», «Joker» y «Frank Furt» son
  nombres que recuerdan a personajes o marcas conocidas, pero los sujetos de arriba salen del
  icono y no del nombre, así que no las tocan. Al generador se le pasa solo el sujeto, nunca
  el nombre del personaje.
- **El mismo objeto, otro dibujo.** El sujeto dice qué es, no cómo está dibujado el original.
  Si un resultado se parece demasiado al icono de ahora (misma postura, mismo encuadre),
  se pide otra variante.
- **Los dudosos.** En unos pocos iconos el motivo no es evidente y la descripción es mi
  lectura: Ruka (una forma curva, descrita como colmillo), Zagal (un glifo de dos espirales),
  Visir (un aro con puntas largas hacia abajo), Harpía (una pata con garras), Duquesa (una
  capa) y Truhanes (una sota de baraja). Conviene mirarlos antes de generar.
- **Coherencia.** Generar primero 6 u 8 iconos de prueba (uno de cada tipo) y la ficha, verlos
  juntos a tamaño real (72 px) sobre la ficha, y ajustar el bloque de estilo antes de pedir los
  181. Si el generador admite imagen de referencia o semilla fija, usar siempre la misma.
- **Qué más conviene revisar** por si también es material ajeno: el fondo «botc.app» de la
  sala (`client/public/fondos/botc.webp`), los logos de las ediciones
  (`client/public/Logo_*.png`, `client/public/ediciones/`), las hojas
  (`client/public/hoja*.webp`), el aspa de los votos (`client/public/aspa.webp`) y la insignia
  `client/public/ccc-sleeve.png`.
