# v3 Oceana

Rama `v3-oceana`. Tiene partidas propias (`infinity-darwin-save-v3-oceana`), así
que no afecta a quienes juegan la versión de `main`.

## 1. Lo que cambia

### Mares y continentes (`src/gen/geo.js`)

- El mundo se divide en celdas de Voronoi de unos 720 casilleros. Cada celda es
  un **continente**, y a lo largo de los bordes entre celdas corre un **mar
  abierto** de unos 80 casilleros de ancho, con costa irregular.
- El primer pueblo está en el centro del continente de origen: el mar más
  cercano queda a unos 280 pasos.
- Cada continente tiene nombre, un **clima** (templado, frío, tropical, seco,
  lluvioso o helado) y su propia **fauna**. Al llegar a uno nuevo aparece "LAND
  HO!", queda en el registro y cuenta como exploración.
- Los caminos terminan en la costa y no hay tren entre continentes: para
  cruzar hay que nadar.

### Biomas nuevos (`src/gen/terrain.js`, `src/tiles.js`)

Además de pradera, bosque, desierto, costa y montaña:

| Bioma | Casilleros | Hábitat de encuentros |
|---|---|---|
| Tundra y taiga | nieve, pinos nevados, matorral nevado, lagos helados | `snow` |
| Pantano | barro, juncos, charcos | `swamp` |
| Selva | palmeras, sotobosque | `jungle` |
| Sabana | pasto seco, acacias | `grass` |
| Volcánico | ceniza, basalto | (sin encuentros) |
| Fondo marino | arena, algas, coral, rocas, naufragios | `reef` |

La temperatura viene de un ruido de gran escala más el sesgo del clima de cada
continente, así que hay continentes casi helados y otros tropicales.

### Fauna por continente (`src/species.js`)

- Cada continente toma una de 30 faunas. La fauna `c` usa las familias
  `c*32 + disciplina + 4k` (8 familias por disciplina), y las plantas
  `PLANT_BASE + c*16 + ...`. La fauna 0 es la de casa: sus 6 familias originales
  no cambian, y se suman dos (una del arrecife y una del pantano).
- En las faunas lejanas, las 8 familias de cada disciplina cubren los 8
  hábitats, así que cada bioma tiene sus propias especies. Si a un lugar le
  falta un hábitat, usa el más parecido (nieve → pasto, selva → bosque, pantano
  y arrecife → agua).
- La generación sigue dependiendo de la distancia al origen, así que la
  dificultad y las variantes crecen igual que antes.

### Buceo (`src/scenes/underwater.js`)

- Nadando en mar abierto, A ofrece **SNORKEL**. Abajo hay un mundo propio con
  las mismas coordenadas: la costa de arriba es la pared de roca de abajo.
- Hay arena, bosques de algas (donde viven las especies de **arrecife**),
  coral, rocas y **naufragios** que se pueden rescatar una vez (dinero y
  objetos, con una historia corta).
- Un medidor de **AIRE** limita la inmersión. La tecnología de nado lo
  alarga. Al acabarse, el jugador sube a la superficie donde esté.

### Pueblos variados (`src/gen/towns.js`)

- Cada pueblo tiene su propio tamaño (ancho y alto) y su propio trazado. Cada
  edificio queda en una columna y una fila, pero su lugar exacto cambia. Las
  reglas del trazado garantizan que ninguna puerta quede tapada.
- Cada pueblo tiene un estilo: plaza, parque, huerto o sencillo.

### Música variada (`src/audio.js`)

Toda la música se compone al vuelo desde una semilla. Cada pieza es original y
usa uno de cinco estilos:

| Estilo | Inspiración | Rasgos |
|---|---|---|
| `baroque` | La música de la época de Newton | Clavecín, bajo que camina hacia el acorde siguiente, figuras de Alberti, progresiones por el círculo de quintas y el motivo repetido sobre cada acorde |
| `minuet` | Danza cortesana de la misma época | Compás de 3/4: bajo en el primer tiempo y acordes en el 2 y el 3 |
| `chip` | Música clásica de videojuegos de 8 bits | Melodía de pulso, bajo que salta de octava, arpegios rápidos y batería de ruido |
| `modern` | Música actual | Lo-fi (swing, acordes de séptima), synthwave (bajo pulsante, bombo en cada tiempo) y pop (I–V–vi–IV, bajo sincopado) |
| `ambient` | El mar | Pads lentos y una melodía con eco |

- **Por lugar:** cada pueblo y cada continente tienen sus propias piezas. Los
  continentes fríos, helados o lluviosos suenan en menor. El mar abierto y el
  fondo marino suenan ambient. Los encuentros son más rápidos (chip, synthwave
  o barroco en menor), y casas y laboratorios suenan lo-fi o barroco.
- **Rotación:** cada vez que vuelves a un lugar, y cada dos vueltas de una
  pieza, se compone otra nueva, muchas veces en otro estilo.

### Sorpresas (`src/gen/surprises.js`)

Primer paso del motor de [sorpresas.md](sorpresas.md): una sorpresa cada 10
minutos en promedio, nunca repetida en la vida de una partida. Hay 16 historias
(eclipse, migración, tormenta, la vieja naturalista, el niño curioso, la
periodista, el escéptico, el resultado demasiado perfecto, la lluvia y el
hambre, el contrabandista, el gigante, la carta de Darwin, la pescadora, la
feria, la floración y la replicación fallida).

## 2. Lentes de Schell usadas

Cada cambio se eligió con una lente de *The Art of Game Design* (Schell) y se
revisó contra la función del juego: que jugar enseñe a investigar (ver
[whitepaper-system.md](whitepaper-system.md)).

| Lente | Cambio | Relación con el aprendizaje |
|---|---|---|
| **Sorpresa** | Motor de sorpresas | La mitad de las historias son decisiones científicas: confusores, muestras chicas, datos demasiado perfectos, fuentes dudosas, responder con evidencia. Dan evidencia con los observables nuevos `sur_evidence`, `sur_stat` y `sur_cause`. Las opciones salen en orden aleatorio, para que acertar no dependa de la posición. |
| **Curiosidad** | Continentes con nombre, mar abierto, buceo | Cada continente es un árbol de la vida nuevo por mapear. Las especies de arrecife y de islas lejanas dan más casos de evolución en aislamiento. |
| **El mundo** | Biomas, climas y pueblos distintos | Hábitats variados obligan a registrar dónde vive cada especie (OBS) y vuelven útil el journal. |
| **Valor endógeno** | Naufragios, feria científica, premios por linaje | Las recompensas son por hacer ciencia (los especímenes más evolucionados ganan más), no por moler. |
| **Interés por la novedad / variedad** | 30 faunas, 8 hábitats | Más reglas distintas: más práctica de hipótesis sin repetir. |
| **Retroalimentación** | Banner "SURPRISE!", "LAND HO!", aire bajo el agua | El jugador entiende qué pasó y por qué. |

**Lo que se cuidó:**
- Ningún cambio de terreno afecta a quienes juegan `main`, porque las partidas
  están separadas.
- Las especies nuevas usan el mismo sistema de reglas, evidencia y variantes,
  así que todo lo que mide el modelo sigue valiendo.

## 3. Pendiente

- Puertos y viajes en barco con tripulación (ver la conversación de diseño).
- El atlas y el catálogo de tecnologías solo muestran la fauna de casa.
- El resto del catálogo de sorpresas: plantillas, cadenas largas y efectos de
  marca en el mapa.
