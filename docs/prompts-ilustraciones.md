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

Cada sujeto sale de lo que hace el personaje o de su nombre en la versión de La Secta. En
los siete de nombre inventado sin un sentido claro (Arsaquillo, Elsuyo, Quin-quij, Aljarero,
Afeira, Ruka y Domingoth) el sujeto es el motivo del icono de ahora, descrito con palabras
para que el generador lo dibuje de nuevo en el estilo de la web; no se le pasa la imagen.

#### Aldeanos

| Personaje | SUBJECT |
|---|---|
| Acróbata (acrobat) | a tumbler mid-somersault over a tightrope |
| Alquimista (alchemist) | a bubbling alembic over a small flame |
| Arsaquillo (alsaahir) | a tall water pipe (hookah) with its hose coiled around the base |
| Amnésico (amnesiac) | a head in profile with an open keyhole and a loose key |
| Artista (artist) | a paintbrush crossing a palette with one large drop |
| Ateo (atheist) | a toppled empty pedestal with a broken halo beside it |
| Aeronauta (balloonist) | a patched hot-air balloon with a small basket |
| Banshee (banshee) | a wailing veiled woman's face with streaming hair |
| Cazarrecompensas (bountyhunter) | a wanted poster pinned by a dagger, face torn off |
| Caníbal (cannibal) | a fork and a knife crossed over a bare bone |
| Sirvienta (chambermaid) | a ring of keys hanging on a feather duster |
| Chef (chef) | a cooking pot with a ladle and rising steam |
| Monaguillo (choirboy) | an open hymn book with a single candle behind it |
| Relojero (clockmaker) | a pocket-watch movement with exposed gears |
| Cortesano (courtier) | a goblet tipped over, spilling wine |
| Líder del culto (cultleader) | a hooded figure raising both arms before a candle |
| Soñador (dreamer) | a sleeping eye under a crescent moon with drifting clouds |
| Empático (empath) | two hands cupping a small glowing heart |
| Ingeniero (engineer) | a wrench crossed with a cogwheel |
| Exorcista (exorcist) | a bell, a closed book and a lit candle bound with a cord |
| Granjero (farmer) | a pitchfork standing in a sheaf of wheat |
| Pescador (fisherman) | a fish hook with a line coiled into a spiral |
| Florista (flowergirl) | a small bouquet tied with a ribbon, one petal falling |
| Bufón (fool) | a three-pointed jester's cap with bells |
| Pitonisa (fortuneteller) | a crystal ball on a claw-footed stand |
| Tahúr (gambler) | two dice tumbling beside a playing-card back |
| General (general) | a plumed helmet over two crossed batons |
| Chismoso (gossip) | two faces in profile, one whispering into the other's ear |
| Abuela (grandmother) | a pair of knitting needles through a ball of wool |
| Suma sacerdotisa (highpriestess) | a crescent-moon tiara above a veil |
| Cazador (huntsman) | a hunting horn hanging from a strap |
| Posadero (innkeeper) | a foaming tankard under a hanging inn sign |
| Investigador (investigator) | a magnifying glass over a muddy footprint |
| Malabarista (juggler) | three balls in an arc above two open hands |
| Rey (king) | a heavy crown resting on a cushion |
| Caballero (knight) | a kite shield with a sword behind it |
| Bibliotecario (librarian) | a stack of three books with a ribbon bookmark |
| Licántropo (lycanthrope) | a wolf's head howling in front of a full moon |
| Mago (magician) | a top hat with a wand and a burst of stars |
| Matemático (mathematician) | an abacus with scattered beads |
| Alcalde (mayor) | a chain of office with a large medallion |
| Juglar (minstrel) | a lute with a curling ribbon |
| Monje (monk) | two hands joined in prayer inside wide sleeves |
| Vigilante Nocturno (nightwatchman) | a lantern held up on a hooked pole |
| Noble (noble) | a signet ring pressing a wax seal |
| Oráculo (oracle) | a tripod bowl with smoke rising into an eye shape |
| Pacifista (pacifist) | a dove holding a broken arrow |
| Filósofo (philosopher) | an owl perched on a closed book |
| Duende (pixie) | a small winged figure sitting on a toadstool |
| Cultivador de Amapolas (poppygrower) | three poppies, one drooping, with seed pods |
| Predicador (preacher) | a raised hand over an open book on a lectern |
| Princesa (princess) | a slender tiara with a single teardrop gem |
| Profesor (professor) | a mortarboard cap on a human skull |
| Guardián de Cuervos (ravenkeeper) | a raven perched on a gloved fist |
| Sabio (sage) | a long-bearded face under a pointed hood |
| Marinero (sailor) | an anchor wrapped with rope and a bottle |
| Erudito (savant) | a quill writing on a scroll that curls into a question mark shape |
| Costurera (seamstress) | a needle and thread stitching through a button |
| Elsuyo (shugenja) | a wooden shrine gate with two posts and a curved lintel, a large round moon behind it |
| Exterminador (slayer) | a crossbow loaded with a single bolt |
| Encantador de Serpientes (snakecharmer) | a snake rising from a basket to a flute |
| Soldado (soldier) | a dented breastplate with a spear behind it |
| Administrador (steward) | a ledger with a large key lying across it |
| Dama del Té (tealady) | a teapot pouring into a cup |
| Pregonero (towncrier) | a hand bell mid-ring with a rolled proclamation |
| Enterrador (undertaker) | a spade standing in a fresh grave mound |
| Tonto del Pueblo (villageidiot) | a bucket worn upside down on a head as a hat |
| Virgen (virgin) | a single white lily in a slender vase |
| Lavandera (washerwoman) | a washboard in a wooden tub with soap bubbles |

#### Forasteros

| Personaje | SUBJECT |
|---|---|
| Barbero (barber) | an open straight razor crossing a comb |
| Mayordomo (butler) | a covered serving tray held on one gloved hand |
| Doncella (damsel) | a tall pointed hennin hat with a trailing veil |
| Borracho (drunk) | a toppled tankard with a puddle and hiccup bubbles |
| Gólem (golem) | a blocky clay fist with a rune-shaped crack |
| Matón (goon) | a knuckle-duster on a clenched fist |
| Sombrerero (hatter) | a tall battered hat with a price tag on a string |
| Hereje (heretic) | a book torn in half with a flame between the halves |
| Ermitaño (hermit) | a small hut inside a hollow tree |
| Patoso (klutz) | a banana peel under a slipping boot |
| Lunático (lunatic) | a grinning crescent moon with a spiral eye |
| Niña de la Luna (moonchild) | a child's silhouette sitting on a crescent moon |
| Mutante (mutant) | a hand with six fingers, one of them a tentacle |
| Ogro (ogre) | a tusked brutish head with a tiny flower behind the ear |
| Médico de la Peste (plaguedoctor) | a beaked plague mask with round lenses |
| Político (politician) | a hand with crossed fingers behind a rosette |
| Maestro del Enigma (puzzlemaster) | a jigsaw piece with a keyhole in it |
| Recluso (recluse) | a shuttered window with one eye peering through a gap |
| Santo (saint) | a simple halo above a pair of bare feet |
| Chivato (snitch) | a pointing finger coming out of a keyhole |
| Adorable (sweetheart) | a heart-shaped locket on a chain, open |
| Manitas (tinker) | a hammer hitting a bent nail, sparks flying |
| Intransigente (zealot) | a clenched fist holding a banner on a pole |

#### Esbirros

| Personaje | SUBJECT |
|---|---|
| Asesino (assassin) | a stiletto dagger hidden inside a folded cloak |
| Barón (baron) | a small coronet over a heavy money pouch |
| Artífice (boffin) | a pair of goggles over a spring and a vial |
| Bombero / Bomberman (boomdandy) | a round black bomb with a lit, sparking fuse |
| Comecocos (cerenovus) | an open human head with a bite taken out of the brain |
| Abogado del diablo (devilsadvocate) | a pair of scales with a small horned skull on one pan |
| Gemela Malvada (eviltwin) | two identical faces back to back, one with horns |
| Instigador (fearmonger) | a clawed shadow hand reaching over a small figure |
| Goblin (goblin) | a long-eared grinning head with a notched ear |
| Padrino (godfather) | a ringed hand held out to be kissed |
| Harpía (harpy) | a taloned bird foot gripping a mask |
| Marioneta (marionette) | a string-puppet hanging from a wooden cross bar |
| Mente Maestra (mastermind) | a chess king casting a spider's shadow |
| Chaqueteador (mezepheles) | a coat turned half inside out, each half a different pattern |
| Organillero (organgrinder) | a barrel organ with a crank and a small monkey on top |
| Quin-quij (pithag) | a pot-bellied three-legged cauldron with two handles, bubbles and a curl of steam |
| Envenenador (poisoner) | a small vial with a skull stopper and one drop falling |
| Psicópata (psychopath) | a cracked smiling mask with a cleaver behind it |
| Mujer Escarlata (scarletwoman) | a lace fan half covering a woman's eye |
| Espía (spy) | an eye looking through a keyhole |
| Invocador (summoner) | a chalk circle with a clawed hand rising from it |
| Visir (vizier) | a jewelled turban with a long feather |
| Viuda (widow) | a mourning veil over a wine glass |
| Bruja (witch) | a crooked pointed hat on a broom |
| Hechicero (wizard) | a gnarled staff topped with a glowing orb |
| Espectro (wraith) | a hollow-eyed hooded shade trailing into smoke |
| Tatachan (xaan) | a conjurer's cloth being whipped away with a flourish of stars |

#### Demonios

| Personaje | SUBJECT |
|---|---|
| Aljarero (alhadikhia) | a flat-topped felt fez hat seen from the side, with a long tassel and a bead |
| Frank Furt (fanggu) | a fanged sausage curled like a serpent on a fork |
| Diablillo (imp) | a small horned imp head with a forked tail curling around it |
| Zagal (kazali) | a horned shepherd boy's head with a crook |
| Legión (legion) | many identical hollow masks overlapping in a cluster |
| Leviatán (leviathan) | a sea serpent coiled around a sinking ship |
| Monstruito / Monster (lilmonsta) | a tiny round monster with one tooth, inside a cradle |
| Leech (lleech) | a fat leech curled into a ring with a round toothed mouth |
| Torito / Bull (lordoftyphon) | a small bull's head with a nose ring and one broken horn |
| Afeira (nodashii) | an octopus seen from the front, bulbous head and eight curling tentacles |
| Ojo (ojo) | a single staring eye with a slit pupil and sharp lashes |
| Capo (po) | a fedora hat over a thorned rose |
| Ruka (pukka) | a single long curved fang, like a sickle, dripping one drop of venom |
| Rito / Rite (riot) | a ritual dagger over a burning brazier |
| Domingoth (shabaloth) | a wide fanged mouth with a huge tongue licking its upper teeth |
| Vigoroso (vigormortis) | a skeleton arm flexing a muscle |
| Virtuoxo (vortox) | a violin whose scroll twists into a spiral vortex |
| Blablador (yaggababble) | a wide open mouth with a very long curling tongue |
| Zombie (zombuul) | a rotting hand pushing up out of the ground |

#### Viajeros

| Personaje | SUBJECT |
|---|---|
| Aprendiz (apprentice) | a small hammer and an oversized apron |
| Barista (barista) | a steaming cup with a heart drawn in the foam |
| Mendigo (beggar) | an open hand holding a single coin |
| Obispo (bishop) | a mitre with a crozier behind it |
| Coleccionista de Huesos (bonecollector) | a sack with bones sticking out of the top |
| Burócrata (bureaucrat) | a rubber stamp over a pile of forms |
| Carnicero (butcher) | a cleaver stuck in a chopping block |
| Cascarrabias / Changer (cacklejack) | a scowling face with a mask being swapped over it |
| Pervertido (deviant) | a devil mask with its tongue out, worn sideways |
| Gángster (gangster) | a violin case, slightly open |
| Gnomo (gnome) | a pointed cap and a long beard, no face visible |
| Pistolero (gunslinger) | a flintlock pistol with a wisp of smoke |
| Meretriz (harlot) | a garter with a small key tucked in it |
| Juez (judge) | a gavel striking its block |
| Institutriz (matron) | a pair of pince-nez glasses over a ruler |
| Chivo Expiatorio (scapegoat) | a goat's head with a rope around its neck |
| Ladrón (thief) | a gloved hand lifting a coin purse |
| Vudú (voudon) | a stitched cloth doll stuck with three pins |

#### Fabled

| Personaje | SUBJECT |
|---|---|
| Ángel (angel) | a pair of feathered wings around a small flame |
| Budista (buddhist) | a lotus flower over a singing bowl |
| La cagué (deusexfiasco) | a storyteller's hand dropping a stack of tokens, an "oops" gesture |
| Djinn (djinn) | an oil lamp with smoke forming a face |
| Agorero (doomsayer) | a cracked hourglass with the sand running out |
| Duquesa (duchess) | an ornate hand mirror with a coronet on top |
| Barquero (ferryman) | a hooded figure poling a small boat |
| Engañador (fibbin) | a face with a very long nose behind a smiling mask |
| Violinista (fiddler) | a violin and bow crossed, one string snapped |
| Bibliotecario del Infierno (hellslibrarian) | a horned skull wearing reading glasses, finger to lips |
| Revolucionario (revolutionary) | a raised torch crossed with a pitchfork |
| Centinela (sentinel) | a watchtower with a single lit window |
| Espíritu de Marfil (spiritofivory) | a carved ivory tusk with a ghostly face in it |
| Juguetero (toymaker) | a wind-up key in the back of a wooden toy soldier |

#### Loric

| Personaje | SUBJECT |
|---|---|
| Mandamás (bigwig) | a towering powdered wig on a wig stand |
| Contrabandista (bootlegger) | a barrel with a hidden bottle inside a cut-away side |
| Jardinero (gardener) | pruning shears cutting a rose stem |
| Señor de la guerra / God of War (godofug) | a horned war helmet over a crude stone club |
| Hindú (hindu) | a wheel with eight spokes inside a lotus |
| Truhanes (knaves) | two playing-card jacks peeking from behind one card |
| Papa (pope) | a triple-tiered tiara with two crossed keys |
| Atrapatormentas (stormcatcher) | a glass jar with a lightning bolt trapped inside |
| Thor (tor) | a short-handled war hammer with a storm cloud behind it |
| Ventrílocuo (ventriloquist) | a wooden dummy's head with a hinged jaw on a hand |
| Bromista / Joker (zenomancer) | a jester's marotte, a stick topped with a grinning head |

## 4. Avisos antes de generar

- **Nada de marcas ajenas.** «Comecocos», «Bomberman», «Thor», «Joker» y «Frank Furt» son
  nombres que recuerdan a personajes o marcas conocidas. Los sujetos de arriba evitan su aspecto
  (nada de Pac-Man, del Bomberman de los videojuegos, del Thor o el Joker de los cómics): si el
  generador tira hacia ellos, añadir «not resembling any existing character or franchise».
- **Coherencia.** Generar primero 6 u 8 iconos de prueba (uno de cada tipo) y la ficha, verlos
  juntos a tamaño real (72 px) sobre la ficha, y ajustar el bloque de estilo antes de pedir los
  181. Si el generador admite imagen de referencia o semilla fija, usar siempre la misma.
- **Qué más conviene revisar** por si también es material ajeno: el fondo «botc.app» de la
  sala (`client/public/fondos/botc.webp`), los logos de las ediciones
  (`client/public/Logo_*.png`, `client/public/ediciones/`), las hojas
  (`client/public/hoja*.webp`), el aspa de los votos (`client/public/aspa.webp`) y la insignia
  `client/public/ccc-sleeve.png`.
