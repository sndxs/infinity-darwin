# Revisión lógica del juego (2026-12-17)

Cuatro revisores independientes leyeron el código desde cero, cada uno en un
área:
- el ciclo científico,
- la economía y los objetos,
- el mundo y los gremios,
- la evaluación (ECD), las partidas guardadas y las páginas web.

**Estado: todo corregido en el ciclo 33** (ver [v4-papers.md](v4-papers.md)).

Durante la revisión nadie editó archivos. Los hallazgos marcados ✔ los verifiqué yo en el código.
Los demás vienen de los revisores (con su nivel de confianza) y no los
verifiqué uno por uno.

Gravedad:
- **A**: rompe el juego o la evaluación.
- **B**: lógica incorrecta que el jugador nota.
- **C**: texto o documentación desalineados.

## A. Graves

| # | Dónde | Inconsistencia | Escenario |
|---|---|---|---|
| A1 ✔ | `guild.js` guildInteract + `overworld.js:410-418` | El microbiólogo ya no puede nadar. El agua está en SAMPLE_TILES, y el gremio intercepta A antes de `swim()`. | Si eres microbiólogo (o estás en el paso 2 de su iniciación) y miras el agua, A toma una muestra o dice "necesitas un hisopo". Nunca entras al agua, así que pierdes el mar, el snorkel, los arrecifes y la iniciación marina. |
| A2 ✔ | `ecd/model.js:106,149` (+ otros) | Varias evidencias que solo pueden salir bien no están marcadas `oneSided`: `pop_sample`, `habitat_known`, `replication`, `lit_critical`, `explore_tier`, `lineage_view`, `lure_use`, `quest_done`, `lit_read`. Con el ajuste de flujo, suben el nivel sin tope. | En la simulación del revisor, 40 muestreos de individuos nuevos dan nivel Doctor en SAMP y EVO, y título de Ph.D. en Biología. |
| A3 ✔ | `noise.js:29` + `guilds.js` MILK, CELL | MILK y CELL no tienen `vary`. Un individuo variante produce el resultado "2", que ninguna regla puede predecir. | La nota muestra "fine" u "ON", pero cuenta como fallo. La pregunta de "predice primero" muestra dos opciones idénticas. |
| A4 | `noise.js` allowedMiss + `encounter.js:458-501` | Los fallos causados por variantes no se deduplican (los aciertos sí) y se cuentan como independientes, aunque el variante es el mismo individuo. | El revisor simuló un jugador que sostiene la hipótesis correcta: se la "refuta" el 27–38 % de las veces en dificultad 8–16. Los artículos correctos de la literatura también pueden marcarse refutados. |
| A5 ✔ | `gen/quests.js:171`, `scenes/quests.js:12` | La misión de REPLICAR se completa sola si ese artículo ya tenía veredicto, con cualquier evento. | Aceptas "Replicar X" ya replicado y, al entrar a cualquier pueblo, cobras 50 cr y una lupa. |
| A6 ✔ | `scenes/code.js` runScript | Los scripts SÍ puntúan (`scoreTest`), aunque los docs dicen "nunca se puntúan". | Con el script de ejemplo, que el jugador no escribió, se gana `test_discrim` en cada ejecución. |
| A7 | `gen/community.js` + `guild.js` communities | Formar una alianza da `eth_society` positivo cada vez. Terminarla y volver a formarla se puede repetir sin límite. | La ética sube sin tomar ninguna decisión. |
| A8 ✔ | `gen/officer.js:204` | La entrevista de fondos puntúa "honesto" por defecto (3 de 3) cuando no se afirma nada. | Una propuesta casi vacía da evidencia EVI/ETH positiva cada vez. |

## B. Lógica incorrecta visible

| # | Dónde | Inconsistencia |
|---|---|---|
| B1 ✔ | `menu.js:265` | Las estaciones de campo secuencian ADN de las ramas ocultas y de humanos, aunque el texto dice que no saben qué hacer con ellas. |
| B2 ✔ | `pet.js:27-34` | Cualquier especie puede ser mascota: humanos, patógenos, fósiles extintos o especies abisales "que morirían en la superficie". |
| B3 ✔ | `guild.js:108` | Todos los acertijos de iniciación (salvo el del veterinario) puntúan `sur_cause` ("notó un factor de confusión"), incluso el de consentimiento del antropólogo y el del robot. |
| B4 | `menu.js:185-215` askReporting | Las preguntas de ética al publicar (citar, reportar, dar crédito) se hacen sobre afirmaciones que NO se publican en ese lugar, y no se repiten tras un rechazo. |
| B5 | `encounter.js:186`, `menu.js:200`, `stories.js` | El saber local se asocia a la FAMILIA y no a la especie. Una historia correcta sobre la generación 2 aparece en la generación 0 y puede marcarse "falsa" para siempre. |
| B6 | `community.js`, `guild.js` | Historias, alianzas y confianza se guardan por NOMBRE de pueblo, y los nombres se repiten (hay 512 posibles). Dos pueblos con el mismo nombre se mezclan. |
| B7 | `guild.js` storyTalk | Desde el paso 2 de la iniciación de antropología, ningún habitante vuelve a dar consejos, direcciones ni el lema del pueblo: solo su historia. |
| B8 ✔ | `encounter.js:938` | TEST queda bloqueado aunque queden pruebas gratis (pan, yogur): `tired()` se llama sin `'test'`. |
| B9 | `journal.js:119,131` | El diario muestra una meta de evidencia (7/7, 2/2) distinta de la del encuentro (7/10, 2/3) en especies con variantes. |
| B10 | `factors.js:130-134` | El texto de una regla rival de matemática dice que una carta "no cambia nada", pero sí cambia el puntaje mediante una interacción (587 de 2000 rivales). |
| B11 | `code.js:169` | `test()` en los scripts descarta los mensajes de REFUTADO o "evidencia suficiente": la hipótesis puede caer sin aviso. |
| B12 ✔ | `scenes/quests.js:7` | La recompensa de la misión de brote se muestra como "[object Object] items". |
| B13 ✔ | `gen/quests.js:167` | La misión de coautoría pide un comportamiento concreto, pero acepta cualquiera de la especie. |
| B14 | `encounter.js:91` + encuesta | Los voluntarios humanos pueden "enfermarse" y recibir antiparasitario para animales, y la cura promete una ESENCIA que nunca llega. |
| B15 ✔ | `encounter.js:68-89` | El pan de abeja (`next.net`) se gasta sin efecto en plantas raras y otros encuentros de grupo fijo. |
| B16 ✔ | `overworld.js:251-254` | La NUBE DE HUMO no evita encuentros si hay un señuelo activo (el señuelo la anula). |
| B17 | `farming.js:42,60` | La vida digital "se puede cultivar", pero pide ADN secuenciado, y se le pueden tomar muestras con hisopo. |
| B18 | `species.js:263-284` | Dos especies distintas pueden llamarse igual en la misma generación (153 choques con la semilla 12345). |
| B19 | `species.js:427` | Los humanos tienen un nombre científico al azar ("Zeria spiralis") en vez de Homo sapiens. |
| B20 | `atlas.js:54` | El Atlas muestra reglas calculadas sin la dificultad de flujo, así que pueden no ser las que usa el juego. |
| B21 | `pathspage.js:37-43` | La página de progresiones dice que el tope es Experto; el modelo llega a Doctor. |
| B22 ✔ | `materials.js:178` | La ecuación dice "SPRING + POINTER", pero consume resorte + ESPEJO. |
| B23 | `materials.js:328` | La bengala del banco marca la receta de mezcla GLOW FLARE como conocida sin haberla mezclado. |
| B24 | `materials.js` | Materiales sin uso: lana, quitina y ámbar. Productos que no sirven para nada: sal, metano, óxido, CuSO4, magnesia y CaCl2. Tampoco se pueden vender. |
| B25 | `flow.js` (newGame) | `money` no se inicializa, y unas partes asumen 0 y otras 60. |
| B26 | `encounter.js:861` | La panacea cuenta como un "buen diagnóstico" sin haber examinado. |
| B27 | `encounter.js:344` | `hyp_commit` solo puede restar: nunca se llama con un resultado bueno. |
| B28 | varios | Detalles menores: con sarpullido se puede muestrear vía tecnología; TRATAR ofrece medicinas humanas; la brújula activa el enfriamiento de la baliza; el fertilizante también acelera reservas; los humanos solo tienen generación 0 pero el árbol ofrece la generación 1; un gremio puede tapar el lema de la capital. |

## C. Textos y documentación

- **Visor de código (`code.js`, terminal):** dice que leer el código nunca revela las reglas. Pero con la semilla, que se muestra, y el código de `species.js` se pueden calcular. También dice que las reglas se eligen "al crear el mundo", cuando en realidad se fijan al primer encuentro.
- **`docs/ECD.md`:**
  - habla de 4 niveles, pero son 8;
  - le falta STAT;
  - le faltan campos del modelo y el ajuste de flujo;
  - sigue diciendo "Testing Stations" en vez de bibliotecas;
  - dice que `station_use` está limitado, y no lo está.
- **Habilidades que prometen de más:**
  - la sala del veterinario dice "parásitos y gérmenes", pero solo llegan parásitos;
  - "presiona C en cualquier lugar" solo funciona en el mapa;
  - "habla con cualquiera" no incluye viajeros ni tenderos.
- **Comentarios desactualizados:** dicen "seis ramas" o "seis campos"; ahora son 9.
- **Texto de granjas (`farms.js`):** dice "parte Y esencia", pero el juego alterna "parte O esencia".

## Revisado y consistente

- **Puzzles:** en todos, `sig` coincide con `outcome`, las entradas cubren lo que se puede generar y nunca hay NaN.
- **Revisión por pares:** compara la regla completa, así que no acepta una regla falsa ni rechaza una correcta.
- **Candidatos:** la verdad siempre está entre las hipótesis, sin duplicados.
- **Química:** todas las ecuaciones están balanceadas y los quizzes tienen la respuesta correcta.
- **Identificadores:** no hay choques entre rangos de familias, `speciesById` reconstruye todas las especies, y cada paso de iniciación usa casillas que existen.
- **Evaluación:** todas las evidencias usan observables definidos.
