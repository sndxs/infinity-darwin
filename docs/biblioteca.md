# La biblioteca (antes "Testing Station")

Cada pueblo tiene una **biblioteca** (techo morado). Reemplaza al Testing Station
y suma enseñanza y lectura a la evaluación. El objetivo es que se sienta como
un lugar acogedor donde el juego invierte en educación.

## El espacio

- Sala de **20 × 14 casillas** (los demás edificios miden 10 × 8). La cámara
  sigue al jugador.
- Piso de tablones, paredes verde oscuro con zócalo de madera, ventanas.
- **Chimenea** encendida (animada) con alfombra, dos sillones de terciopelo,
  lámparas de lectura y una mesita con té.
- **Ala de estantes** a la izquierda: un estante por tema, con pasillos entre
  ellos.
- **Aula** a la derecha: pizarra, la profesora y pupitres.
- Estantes de **física y matemática** a la derecha, abajo.
- **Escritorio de la bibliotecaria** frente a la puerta, y junto a la entrada
  **dos computadoras**: SKILLS & TESTS (izquierda) y GRANTS (derecha).
- **Revistero** de revistas científicas.
- Plantas, y 2–3 lectores que pasean y comentan lo que leen.

Muebles nuevos (`src/tiles.js`): `HEARTH_L/R`, `ARMCHAIR`, `LAMP`, `CARPET`,
`CHALK`, `LIBFLOOR`, `LIBWALL`, `DESK`.

## La profesora (Teacher Amara): lecciones en tu zona de desarrollo próximo

`src/gen/lessons.js`: **34 lecciones**.

- **De habilidad (17)**: siguen el modelo ECD. Una lección apunta a un nivel
  (`lv`):
  - un nivel por encima del tuyo = "tu siguiente paso" (prioridad alta);
  - dos niveles = "un desafío" (media);
  - más lejos = no se ofrece todavía;
  - ya dominada = repaso (baja).
- **De tema (17)**: siguen tus **puzzles abiertos**. Hay una por cada
  disciplina × conducta (16), más una sobre reglas con desempate, que aparece
  cuando tus puzzles llegan a challenge 2. Las de variantes genéticas aparecen
  desde challenge 5 (modelo de flujo).
- El menú muestra las **3 mejores** con su motivo ("Tu siguiente paso en
  HYPOTHESES (now Novice)", "Estás estudiando Kavo ahora mismo"). Siempre se
  reserva un lugar para el tema de lo que estás estudiando.
- Cada lección: unas páginas de explicación, luego un **QUICK CHECK** con
  opciones barajadas y retroalimentación. Al final recomienda un libro del
  estante correspondiente.
- **Enseñar no es evaluar**: el quick check se registra como evento en el log
  (`logEvent`), **nunca** como evidencia puntuada del ECD. Así la evaluación
  sigue midiendo lo que haces en el campo, no lo que recuerdas de una lección.
- Las lecciones **nunca revelan la regla oculta** de una criatura: enseñan
  conceptos y estrategias (cómo separar ideas rivales, qué es el pH, cómo
  distinguir una fracción de una pérdida fija).
- WHAT I LEARNED: lecciones tomadas y libros leídos.

## Los estantes: conocimiento científico

`src/gen/knowledge.js`: **29 libros cortos** con ciencia real, en 6 estantes.

| Estante | Libros |
|---|---|
| THE SCIENTIFIC METHOD | falsación (Popper), control de variables, tamaño de muestra y pseudo-replicación, variación y proporciones, revisión por pares y replicación |
| HISTORY OF SCIENCE | Darwin y el Beagle, Mendel, Rosalind Franklin y la Foto 51, Lavoisier, Arquímedes, Eratóstenes, Semmelweis |
| BIOLOGY | selección natural, selección sexual y señales honestas, forrajeo óptimo, rangos de tolerancia, genes y variantes |
| CHEMISTRY | ácidos, bases y pH; leer fórmulas; grupos funcionales y olores; estequiometría y reactivo limitante |
| PHYSICS | densidad y flotación, rebotes y energía, luz, color y energía (efecto fotoeléctrico), ondas y resonancia |
| MATHEMATICS | múltiplos y restos; primos, cuadrados y triangulares; sucesiones; encontrar la regla (inducción, navaja de Occam, desempates) |

- Cada libro tiene secciones y casi siempre termina con **IN THE FIELD**:
  cómo *usar* la idea en el juego, sin decir qué concluir.
- Los libros nuevos se marcan con `*`. La bibliotecaria sella tu tarjeta de
  lectura a los 5, 10, 20 y al leerlos todos.
- **Revistero (JOURNALS & PAPERS)**: abre tus números de revistas con papers
  de otros investigadores (copiar datos, comprobar si sus conclusiones se
  sostienen). En el menú de pausa la opción se llama ahora **JOURNALS**.

## Rincones acogedores

- **Sillón junto al fuego**: descansar. Cura el resfriado (chill) y a veces hay
  un libro olvidado en el apoyabrazos para leer.
- **Pizarra**: muestra la lección del día, la mejor de tu ZDP.
- Chimenea con el lema de la Royal Society, *Nullius in verba* ("no aceptes la
  palabra de nadie").

## Las computadoras (evaluación y financiamiento)

- **SKILLS & TESTS** (izquierda de la puerta): todo lo del antiguo Testing
  Station: MY PROFILE, TAKE A TEST, HOW IT WORKS, IS IT VALID?, EXPORT MY DATA.
- **GRANTS** (derecha de la puerta): elegir un financista y conversar con su
  program officer por videollamada. Antes estaba en la Field Station; ahora el
  científico de la estación te manda a la biblioteca.

## La bibliotecaria

Ya no evalúa. Te recibe, lleva tu **tarjeta de lectura** (libros leídos por
estante) y explica qué hay en la biblioteca. Los textos del juego, el argumento
de validez y la página de rutas ahora dicen "Library".
