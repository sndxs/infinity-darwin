# v4: self-improvement via papers

Rama `v4-papers`. Ciclo: leer un paper de aprendizaje basado en juegos o de
didáctica de las ciencias → extraer ideas → analizar si mejoran el juego (y si
respetan las reglas del diseño: títulos solo por ECD, enseñar ≠ evaluar) →
implementar → probar → anotar aquí.

Las partidas de v4 usan su propia clave; la primera vez copian la partida de
v3 (sin tocarla).

---

## Resumen de mejoras por ciclo

Se actualiza en cada ciclo. Ninguna mejora puntúa: los títulos siguen saliendo
solo del modelo ECD.

| Ciclo | Paper | Qué cambió en el juego | Dónde |
|---|---|---|---|
| 1 | O'Rourke et al. 2014, *Brain Points* (premiar el proceso) | Al cerrar un puzzle: "GOOD PROCESS" cuando usaste 2 o más buenos hábitos (test nuevo, arriesgado, una variable a la vez, revisar la idea), y una nota de esfuerzo ("did not make you struggle" / "your persistence paid off"). | `encounter.js` |
| 2 | McLaren et al. 2022, autoexplicación enfocada | Al reclamar una regla: "EXPLAIN IT TO YOURSELF": ¿cuál de tus tests descartó a la idea rival? La respuesta nombra la regla rival. | `encounter.js` |
| 3 | Dunlosky et al. 2013, práctica de recuerdo y repaso espaciado | La maestra Amara pide repasos de lecciones a intervalos crecientes (15, 45, 120, 300 min de juego). Acertar sube la lección de caja; fallar la devuelve al inicio. La pizarra avisa "REVIEW TODAY". | `lessons.js`, `library.js` |
| 4 | Lazonder & Harmsen 2016, guía de indagación | Guía de pasos (1 OBSERVE, 2 IDEA, 3 TEST, 4 REVIEW) en el menú del encuentro. Con pista en grado 0; solo el paso en grado 1; desaparece después. | `encounter.js` |
| 5 | Chase et al. 2009, efecto protegido | Opción **TEACH** en la mascota: le enseñas una regla ya establecida y la prueba en un caso real. Si le enseñaste mal, falla justo donde tu regla se rompe. | `pet.js` |
| 6 | Brod et al. 2018, predecir antes de ver | "PREDICT FIRST" en el primer test de cada encuentro. Después: "SURPRISE!" si el resultado rompe tu expectativa, y aviso si tu predicción no era la de tu propia idea. | `encounter.js` |
| 7 | Renkl & Atkinson 2003, ejemplos resueltos que se desvanecen | Encuentro 1: ejemplo completo de cómo separar dos ideas. Encuentro 2: solo el paso 1, el resto lo haces tú. Desde el 3: nada. | `encounter.js` |
| 8 | Hattie & Timperley 2007, retroalimentación | Rechazo en peer review y refutación: "HOW IT WENT" con tus números y "NEXT STEP". | `menu.js`, `encounter.js` |
| 9 | Richland, Kornell & Kao 2009, pretesting | Amara pide adivinar antes de cada lección ("any answer is fine") y elogia cambiar de opinión con evidencia. | `library.js` |
| 10 | Chen & Klahr 1999, control de variables | "THINK": si cambiaste 2 o más variables y el resultado cambió, ¿sabes cuál fue? Máximo 3 veces. **Bug arreglado:** el observable `test_cov` ahora lee las variables reales de cada disciplina. | `encounter.js` |
| 11 | Dunlosky & Rawson 2012, sobreconfianza | Antes del peer review: "HOW SURE ARE YOU?" sobre una afirmación. El veredicto dice si tu confianza coincidió con el resultado ("Confidence is not evidence..."). | `menu.js`, `interior.js` |
| 12 | Schwartz & Bransford 1998, casos contrastados | La primera vez en cada puzzle que dos observaciones difieren en UNA sola variable y el resultado cambia: "CONTRAST: ... differ ONLY in food ... So food matters here. Does your idea say why?" Máx. 4 por partida, hasta grado 2. | `encounter.js` |
| 13 | Zimmerman & Kitsantas 1997; Bandura & Schunk 1981, metas cercanas de proceso | Nueva opción **MY GOAL** con Amara: eliges una meta de proceso (2 tests arriesgados, cambiar una sola cosa 3 veces, 4 casos nuevos, revisar tras un fallo). El progreso se ve en los encuentros ("YOUR GOAL: 2/4"). Tras 2 metas cumplidas se desbloquea una meta de resultado (paper aceptado). | `goals.js`, `library.js`, `encounter.js`, `menu.js` |
| 14 | Mayer 2009, coherencia (carga cognitiva) | Auditoría con autopiloto: ~1,6 mensajes de ayuda v4 por encuentro, aceptable. Se quitó una redundancia: si tu predicción no coincidía con tu propia idea salían "Careful" y "SURPRISE" juntos; ahora sale solo "Careful". | `encounter.js` |
| 15 | Smith, Carey & Wiser 1985, peso vs densidad | **Puzzle de física FLOTAR**: nueva variable PEBBLES (piedras que carga). Cada piedra hace su cuerpo más denso, así que flotar depende de la densidad, no del peso. La idea rival "lo pesado se hunde" aparece y se refuta con una carga pesada en salmuera densa. Arreglado: la etiqueta bajo el tanque mostraba el índice crudo. | `physics.js`, `encounter.js` |
| 16 | Krebs et al. 1977, dieta óptima (carboneros) | **Puzzle de biología CAZAR**: nueva variable BIG PREY AROUND (pocas/muchas). Nueva regla de dieta óptima: con muchas presas grandes ignora las chicas aunque estén cerca. "Más grande siempre es mejor, esté donde esté" pasa de regla verdadera a rival errónea (ignora el costo de la persecución). | `biology.js` |
| 17 | Gauchon & Méheut 2007, reactivo limitante | **Puzzle de química ELABORAR**: nueva variable CHALK SCOOPS (tiza en la mezcla). El reactivo limitante ahora se ve de verdad: cuando se acaba la tiza, más ácido no da más gas. Química no tenía rivales erróneas; ahora aparecen tres concepciones de estudiantes: "más ácido siempre da más gas", "todo se convierte en gas" y "se acaba lo que pones en menor cantidad". | `chemistry.js` |
| 18 | Van Dooren et al. 2008, ilusión de linealidad | **Puzzle de matemáticas APILAR**: cuando la torre crece de forma no lineal (cuadrados, triangulares, potencias de 2, Fibonacci), aparece una rival lineal o proporcional que encaja con las notas ("twice the days, twice the stones"). Al refutar una idea lineal, un TIP propio del campo: mirar cuánto crece cada día (tabla de diferencias). Nuevo gancho `refuteTip` para que cada puzzle dé consejos de su disciplina. | `math.js`, `encounter.js` |
| 19 | Kuhn 2007; Kuhn et al. 2008, razonar con varias variables | **Tipo de puzzle NUEVO "varias causas a la vez"** (`factors`), en las 4 disciplinas: física BALANCEO (la tarea del péndulo de Inhelder y Piaget: solo el largo de la cuerda cuenta, la carga no), química DISOLVER (calor, polvo y revolver aceleran; el color del frasco no), biología CRECER (calor, comida, días largos; el canto no) y matemáticas PUNTOS (cartas que suman, con bonos de interacción). Hay que descubrir qué factores importan y SUMAR sus efectos para predecir. Las rivales usan el mito de cada campo. 4 lecciones nuevas en la biblioteca. | `factors.js` (nuevo), `behaviours.js`, `lessons.js` |
| 20 | Siegler 1976, balanza; Noelting 1980, jugo de naranja | **Tipo de puzzle NUEVO "comparar dos lados"** (`balance`), en las 4 disciplinas: física SUBIBAJA (peso × distancia), química NEUTRAL (fuerza × volumen del ácido), biología ESTANQUES (comida por pez, Milinski 1979) y matemáticas JUGO (proporción de jugo). Las rivales son las reglas de los estudiantes que encontró Siegler (solo el peso; el peso y luego la distancia) y la estrategia aditiva de Noelting (jugo MENOS agua). Solo los casos "en conflicto" las separan, y el TIP de refutación lo dice. Arreglos: 4 filas caben en el panel de prueba; THINK no se suma a una refutación; la opción extra de PREDECIR ya no da números negativos. | `balance.js` (nuevo), `encounter.js`, `noise.js`, `lessons.js` |
| 21 | Klahr & Dunbar 1988, búsqueda en dos espacios | **Tipo de puzzle NUEVO "la tecla misteriosa REPEAT"** (`repeat`): la criatura hace una secuencia corta y luego su propio REPEAT n. Biología CANTO (frases), física TAMBOR (golpes), química CADENA (monómeros de un polímero), matemáticas DÍGITOS. ¿Repite todo n veces, los últimos n pasos, el paso n o el último paso n veces? Como en el estudio, la idea inicial típica ("todo n veces") suele estar entre las candidatas, y solo los casos con n menor Y mayor que el largo las separan. Lección "What does REPEAT do?" en las 4 disciplinas. Los CONTRASTES automáticos se apagan aquí (alargar la secuencia siempre cambia el resultado). | `repeat.js` (nuevo), `encounter.js`, `lessons.js` |
| 22 | McDermott & Shaffer 1992; Shipstone 1984, circuitos | **Puzzle NUEVO de física "circuitos vivos"** (`circuit`): el jugador arma ampolletas EN FILA, FILAS lado a lado y CELDAS, y ve cuánto brilla una. La pila mantiene el voltaje, no la corriente. Las rivales son las dos ideas más persistentes de los estudiantes: "la pila da corriente fija" (filas en paralelo se atenúan) y "cada ampolleta recibe una parte igual". Las especies difieren en la resistencia interna de su pila. El dibujo no delata el brillo. | `circuits.js` (nuevo), `lessons.js` |
| 23 | Mendel 1866; Lewis & Wood-Robinson 2000, herencia | **Puzzle NUEVO de biología "cruzas"** (`cross`): cruzar madre y padre de tres líneas (OSCURA, MIXTA, PÁLIDA) y ver 4 crías (el cuadro de Punnett). Reglas: domina lo oscuro, domina lo pálido o dominancia incompleta. Rivales de los estudiantes: herencia por MEZCLA ("blending") y "las crías salen a la madre". La cruza MIXTA × MIXTA las separa (3:1 contra "todas intermedias"). | `genetics.js` (nuevo), `lessons.js` |
| 24 | Hackling & Garnett 1985, concepciones sobre equilibrio | **Puzzle NUEVO de química "el estanque en equilibrio"** (`shift`): agregar A, agregar B, enfriar o calentar, y ver hacia dónde se DESPLAZA A ⇌ B (Le Chatelier) y con qué fuerza. Cada especie tiene su reacción: el calor la empuja hacia adelante o hacia atrás; en especies avanzadas A es un sólido (agregarlo no cambia nada). Rivales de los estudiantes: "agregar cualquier sustancia la hace avanzar" (tratar cada sustancia por separado), "calentar siempre empuja hacia adelante", "la temperatura no hace nada". | `equilibrium.js` (nuevo), `lessons.js` |
| 25 | Lecoutre 1992, sesgo de equiprobabilidad | **Puzzle NUEVO de matemáticas "dados de concha"** (`chance`): elegir cuántos dados y un total; la criatura muestra de cuántas FORMAS sale. Lo oculto es cuántas caras tienen sus dados (3 a 6). Rivales: "todo total sale de una sola forma" (el sesgo que Lecoutre halló en más de 1000 estudiantes) y "1+2 y 2+1 son la misma forma" (el error de d'Alembert). | `chance.js` (nuevo), `lessons.js` |
| 26 | Saunders & Rennie 2013; Reiss 1999; Russell & Burch 1959 (3R); curso INTEGRITY; Grinnell et al. 2017; Zeidler et al. 2005 | **Ética de la investigación en el modelo ECD**: noveno constructo ETH con 4 hebras para los 4 campos (honestidad y crédito, cuidado de las criaturas con las 3R, seguridad y ambiente, consecuencias para las personas). 5 observables nuevos, 8 dilemas en el mundo (física, química, biología y matemáticas), ítems de dilema en la prueba de la biblioteca, el libro "Doing Science Right", 4 lecciones (una por nivel) y la progresión de aprendizaje de 8 niveles. Se puntúa la calidad de las RAZONES, no una opinión. | `model.js`, `paths.js`, `items.js`, `surprises.js`, `knowledge.js`, `lessons.js`, `validity.js` |
| 27 | Curso INTEGRITY; Grinnell et al. 2017 (integridad en ciencia escolar) | **Ética en el acto de publicar**: antes de la revisión por pares, dos decisiones reales de autor. Si tu afirmación usa notas importadas del paper de otro investigador: CITARLAS o no (`eth_credit`). Si algunas de tus notas no encajan con tu idea: REPORTARLAS o dejarlas fuera (`eth_integrity`). Así la evidencia ética sale de lo que el jugador HACE, no solo de dilemas. | `menu.js`, `interior.js` |
| 28 | Saunders & Rennie 2013 (la ética como conversación) | **Pregunta para pensar después de cada dilema**: "THINK ABOUT IT: ¿quién vive río abajo de tus experimentos?". No se puntúa; queda en el registro para que el docente la retome en clase. | `surprises.js` |
| 29 | Shaffer 2006 (juegos epistémicos); Gee 2004 (espacios de afinidad); Dolbear 1897; Dodick & Orion 2003; Snow 1855 | **Profesiones secretas**: seis gremios ocultos (entomología, geología, biología marina, veterinaria, medicina, microbiología). Cada uno tiene: un negocio de fachada en algunos pueblos, una iniciación de 3 pasos (fijarse en algo, razonar y probarlo en terreno), un juramento ético, una habilidad, una rama oculta del árbol de la vida, un puzzle propio y una progresión de 6 niveles. Las pistas están fuera del juego (`guilds.html`). | `professions.js`, `guild.js`, `guilds.js`, `species.js`, `towns.js`, `interiors.js`, `overworld.js`, `underwater.js`, `menu.js`, `guilds.html` |
| 30 | Lavoisier 1789 (conservación de la masa); idea del usuario | **Granjas temáticas y química real**: cada familia da 2 materiales de su campo (elementos de química, componentes de física, patrones de matemática, materiales biológicos, y de los gremios miel, seda, minerales, luciferina, gérmenes debilitados, microbios). En el BANCO del laboratorio se combinan en compuestos reales (H2O, NaCl, NH3, CuSO4...), luego en reacciones más avanzadas (neutralización, fotosíntesis, fermentación, fundición de minerales) y en objetos con sus propiedades reales (pila de Volta, telescopio, vacuna, penicilina, jabón...). La primera vez hay que balancear la ecuación (registrado, sin puntaje). | `materials.js`, `farming.js`, `biotech.js`, `techdata.js`, `menu.js`, `medicine.js`, `catalogue.js` |
| 31 | Liebig 1840 (ley del mínimo); Berkes 1999 (saber ecológico tradicional); Durham 1991 y Tishkoff 2007 (coevolución gen-cultura: la lactasa); Israel 1998 (investigación participativa); Carroll 2020 (principios CARE); ideas del usuario | **Gremios de botánica y antropología, y los humanos en el árbol de la vida.** Botánica: flora rara escondida en flores, helechos y cactus, con un puzzle sobre el recurso más escaso. Antropología: la gente te cuenta su historia de vida (con consentimiento); su saber sobre las criaturas se vuelve una hipótesis "[told by …]" y al publicar se pide darle crédito. HUMANOS (Homo sapiens) es una rama del árbol, con un puzzle de quién digiere la leche de adulto. A las personas nunca se las cría: lo que se cuida son **alianzas con comunidades**, que dan favores, regalos y saber local según la confianza. | `guilds.js`, `stories.js`, `community.js`, `guild.js`, `species.js`, `professions.js`, `interiors.js`, `encounter.js`, `menu.js`, `farming.js`, `sprites.js`, `remnants.js`, `overworld.js`, `interior.js`, `guilds.html` |
| 32 | Wolfram 1983 (autómatas celulares); Cook 2004 (regla 110 universal); Papert 1980 (programar para pensar); Wing 2006 (pensamiento computacional); divulgación responsable de fallas (ISO/IEC 29147); idea del usuario | **Gremio de computación, "ver el código".** La iniciación es un homenaje propio a la de Neo: una pantalla que te llama por tu nombre, un glitch (el mundo repite algo dos veces) y la elección entre la pastilla azul y la roja. Después, con la tecla C, el mapa se ve como los números de los que está hecho; la TERMINAL abre el código fuente real del juego; LEER SU CÓDIGO muestra la función del puzzle sin revelar la regla oculta. La VIDA DIGITAL (autómatas celulares) vive en el código. Desde el nivel 3 se escriben SCRIPTS en JavaScript que hacen experimentos dentro de un encuentro. | `code.js` (nuevo), `guild.js`, `guilds.js`, `professions.js`, `interiors.js`, `species.js`, `sprites.js`, `encounter.js`, `overworld.js`, `input.js`, `farming.js`, `materials.js`, `guilds.html` |
| 33 | Revisión lógica del código desde cero (4 revisores); Wald 1945 (pruebas secuenciales) para el conteo de fallos | **Corrección de ~45 inconsistencias lógicas** (informe en `docs/revision-logica.md`): el microbiólogo vuelve a nadar; los logros que solo pueden salir bien ya no suben niveles; las variantes se cuentan por individuo (la hipótesis correcta se refutaba 11–14 %, ahora 1–2 %; las falsas caen más); MILK y CELL ya no dan resultados imposibles; misión de replicar, scripts, honestidad en fondos, ADN de ramas, mascotas, pueblos por coordenadas, saber local por especie, acertijos con su propia habilidad, nombres de especie sin repetir, Homo sapiens, materiales con uso, textos y ECD.md al día | `noise.js`, `encounter.js`, `guild.js`, `menu.js`, `model.js`, `community.js`, `stories.js`, `quests.js`, `code.js`, `species.js`, `materials.js`, `techdata.js`, `farming.js`, `pet.js`, `officer.js`, `grants.js`, `journal.js`, `tree.js`, `atlas.js`, `pathspage.js`, `flow.js`, `save.js`, `ECD.md` |
| 34 | Idea del usuario; Israel 1998 (investigación participativa) | **De mascota a AMIGO, y el espíritu del pueblo.** Las personas nunca se tienen como mascota: un pueblo aliado puede acompañarte con su ESPÍRITU, una lucecita que escucha, recuerda y aprende (sin comida ni juegos). Se queda mientras el pueblo confíe en ti. Los autómatas celulares siguen pudiendo ser amigos | `pet.js`, `community.js`, `guild.js`, `overworld.js`, `surprises.js`, `story.js`, `guilds.html` |
| 35 | Pedido del usuario (videos); observaciones de juego del usuario | **Videos de los gremios y tres arreglos.** Grabadora de desarrollo (`tools/record.js`, 2x, subtítulos) con un recorrido por gremio desde una partida nueva. Los edificios de gremio ahora muestran su letrero de tienda. Máximo 3 comportamientos por especie, y los no vistos salen primero. La visión de código deja ver el mundo en verde con los números encima. El mar profundo (a más de 25 casillas de la costa) se ve más oscuro | `render.js`, `tools/record.js`, `tools/autopilot.js`, `server.js`, `overworld.js`, `behaviours.js`, `encounter.js`, `code.js` |
| 36 | Observaciones del usuario sobre los edificios de los gremios | **Cada gremio en su lugar, y secretos en el suelo.** Medicina en un HOSPITAL grande de 5×4 (por dentro: camas, recepción con farmacia para personas, oficina del médico); al iniciarte eres ESTUDIANTE DE MEDICINA. Entomología y geología en las dos alas de un MUSEO. Biología marina en un cobertizo en la ORILLA del mar. Botánica en un JARDÍN que prepara 4 TÉS con las hojas de tus plantas. Microbiología en la estación de campo. Veterinaria en el REFUGIO DE ANIMALES: farmacia solo para animales, cura a tu amigo y a tus granjas (que ahora pueden enfermar), con un diagnóstico. Objetos ocultos y RESTOS HUMANOS ANTIGUOS bajo suelo aparentemente vacío (A); la visión de código los muestra. Los antropólogos reciben pistas al escuchar historias, piden permiso al pueblo y excavan | `tiles.js`, `towns.js`, `pipeline.js`, `world.js`, `overworld.js`, `professions.js`, `guild.js`, `interiors.js`, `interior.js`, `market.js`, `farming.js`, `pet.js`, `techdata.js`, `menu.js`, `encounter.js`, `secrets.js` (nuevo), `species.js`, `behaviours.js`, `disciplines/guilds.js`, `code.js`, `darwin.js`, `guilds.html` |
| 37 | Observación del usuario: los humanos antiguos no deben verse como especie | **La antropología sin vista de especie.** Excavar (con permiso) da un HALLAZGO (aguja de hueso, hoja de piedra, collar de conchas…, que se queda con el pueblo), su profundidad y edad, y una muestra de ADN ANTIGUO. En la casa de té, ADN ANTIGUO compara la muestra con ADN que gente viva dio con consentimiento: ¿quiénes son sus descendientes? (más marcadores compartidos = familia más cercana) y ¿a quién se le cuenta primero? Se quitaron las especies humanas antiguas y su encuentro | `guild.js`, `secrets.js`, `community.js`, `species.js`, `behaviours.js`, `disciplines/guilds.js`, `encounter.js`, `farming.js`, `professions.js`, `guilds.html` |
| 38 | Observación del usuario: ¿de dónde sale el ADN de personas vivas? Debe enseñar la ética correcta | **Estudio de ADN con consentimiento.** Leer la muestra antigua (edad, que es humana) no necesita ADN de nadie. Saber quiénes son sus descendientes exige un ESTUDIO DE ADN que el pueblo acuerda: solo si ya te conoce (historias escuchadas con permiso) y con 5 decisiones de ética de investigación (propósito único, decir no sin presión, muestras codificadas sin nombres, retirarse cuando quieras, el pueblo decide sobre sus datos). Luego la comparación usa a los voluntarios del pueblo y dos paneles de referencia que consintieron | `guild.js`, `guilds.html` |
| 39 | Pedido del usuario: ver el tren y los barcos avanzar por el mapa | **Vías, puertos y viajes visibles.** Todos los caminos fuera de los pueblos llevan una vía de tren (dibujada encima, con rectas, curvas y cruces). El tren sale de la estación, recorre la calle principal y sigue las vías de nodo en nodo por la ruta más corta en tierra, con locomotora, dos carros y humo; la cámara lo sigue (B: más rápido). Cada pueblo a menos de 40 casillas de la costa tiene un PUERTO en la orilla con FERRY a los puertos cercanos de la costa y de otros continentes; el barco navega por una ruta de mar (búsqueda en el océano). El tren ya no dice que hay que cruzar el mar nadando | `render.js`, `scenes/train.js`, `scenes/overworld.js`, `gen/towns.js`, `gen/interiors.js`, `scenes/interior.js`, `gen/surprises.js`, `tools/autopilot.js` |
| 40 | Comentario del usuario sobre el ciclo 39: las vías deben ir aparte de los caminos, la estación debe mostrar cómo uno sube, los puertos deben estar en el mar y los barcos no deben entrar a tierra | **Ferrocarril propio, andén y muelles.** Las vías son líneas aparte (`gen/rails.js`): unen cruces junto a cada pueblo y no tocan pueblos, puertos ni mar; donde cruzan un camino hay paso a nivel y sobre ríos un puente. Cada estación tiene un ramal que sale por su pared lateral. Por dentro, la estación es un andén: el tren llega, caminas a la puerta, subes y parte; al llegar bajas en el andén del otro pueblo. Los puertos tienen un muelle que sale hacia el mar (en cualquier dirección) y un ferry amarrado al final; caminas por el muelle, subes y el barco (visto de lado, con cabina y bandera) navega solo por agua abierta, lejos de la costa | `gen/rails.js` (nuevo), `gen/pipeline.js`, `tiles.js`, `render.js`, `gen/towns.js`, `gen/interiors.js`, `scenes/interior.js`, `scenes/overworld.js`, `scenes/train.js`, `tools/autopilot.js` |
| 41 | Decisiones del usuario sobre las inconsistencias: mundo 1, 2, 3 y 8, e historia H4 | **Pueblos coherentes con su lugar.** Cada pueblo mira su bioma dominante y si tiene la costa cerca (`gen/land.js`). Su suelo, sus árboles, sus flores y su anillo usan los materiales del bioma (nieve y pinos, arena y cactus, ceniza y basalto...). El nombre se arma con partes del lugar (Frostholm, Dunewell, Saltport). El lema dice algo verdadero del pueblo. Cada gremio se instala donde está su ciencia. Cada continente tiene una oficina de su SCIENCE FUND (en casa, en el pueblo inicial), que reemplaza a la «Royal Society» | `gen/land.js` y `gen/fund.js` (nuevos), `gen/names.js`, `gen/towns.js`, `gen/professions.js`, `gen/nodes.js`, `gen/geo.js`, `gen/interiors.js`, `scenes/interior.js`, `scenes/overworld.js`, `scenes/menu.js`, `darwin.js` |
| 42 | Decisiones del usuario sobre la historia: H1, H3, H6, H7, H8, H9, H10 y las tres menores; quitar «más evolucionadas» (mundo 6, texto) | **Textos y ética.** Parientes en vez de ancestros: nada está «más evolucionado», y la feria de ciencia premia el mejor árbol familiar respaldado por ADN. Los lugareños usan nombres locales («quick green scuttler»); el nombre científico aparece en el diario cuando tú describes la especie. Las decisiones éticas y de razonamiento ya no dan puntos ni dinero: tienen consecuencias en la historia, y ECD sigue registrando la evidencia. El té amargo ya no cura veneno (eso lo hace el hospital). Las monedas antiguas se pueden registrar y llevar al museo, o vender: es una señal de ética (`eth_heritage`) sin premio visible. Sin plazos largos («un mes», «todo el verano»). Cada personaje con nombre muestra su pronombre. La rival publica una retractación. El pueblo busca a la persona perdida. Las reservas son zonas protegidas de un parque nacional con su guardaparques y sus reglas | `gen/pronouns.js` (nuevo), `species.js`, `gen/story.js`, `gen/surprises.js`, `gen/dialogue.js`, `gen/wanderers.js`, `gen/quests.js`, `gen/interiors.js`, `gen/knowledge.js`, `gen/professions.js`, `gen/techdata.js`, `ecd/model.js`, `ecd/items.js`, `disciplines/guilds.js`, `scenes/guild.js`, `scenes/farms.js`, `scenes/journal.js`, `scenes/menu.js`, `scenes/quests.js`, `scenes/train.js`, `darwin.js` |
| 43 | Decisión del usuario, mundo 6: la complejidad de las especies la decide el modelo de flow | **Quién aparece según tu zona de flow.** La dificultad de cada especie ya se fijaba con el flow (`ecd/flow.js`) la primera vez que la encontrabas. Ahora además los encuentros se inclinan hacia las especies que encajan con tu zona: cuando las reglas fáciles ya no te desafían, aparecen más las de reglas difíciles, en cualquier lugar; cuando te cuesta, las que están sobre tu zona retroceden. Las especies dominadas siguen apareciendo, menos. Los puntos por secuenciar y por genética de poblaciones siguen la dificultad, no la generación. Los textos ya no atan la dificultad ni las variantes a la distancia | `ecd/flow.js`, `species.js`, `scenes/overworld.js`, `scenes/underwater.js`, `scenes/menu.js`, `ecd/items.js`, `gen/wanderers.js` |
| 44 | Decisión del usuario, mundo 10: día/noche y estaciones (vegetación, migraciones) | **Reloj del mundo.** El tiempo avanza con tus pasos y con los viajes (un día = 360 pasos; una estación = 4 días). Amanecer, día, atardecer y noche oscurecen el mapa, y de noche las ventanas brillan. La vegetación templada cambia: verde fresco con flores en primavera, dorada en otoño, escarchada en invierno. Cada especie animal tiene su horario (de día, de noche o al amanecer y atardecer) y algunas son migrantes que pasan el invierno lejos. De noche puedes descansar en cualquier edificio hasta el amanecer. La fecha y la hora se ven abajo a la derecha | `clock.js` (nuevo), `scenes/overworld.js`, `scenes/interior.js`, `scenes/encounter.js`, `scenes/underwater.js`, `tools/autopilot.js` |
| 45 | Dos detalles menores del ciclo 41 | **Letreros sobre el suelo del pueblo y nombres sin repetir cerca.** El letrero y el tablón de anuncios ya no traen pasto pintado: se dibujan sobre el suelo vecino (nieve, arena, ceniza...). Los nombres de pueblo no se repiten dentro de 7 regiones en ninguna dirección, y lejos llevan un prefijo por bloque (New, Old, Upper...): un nombre solo vuelve a 21 regiones o más | `tiles.js`, `render.js`, `gen/names.js`, `gen/towns.js` |
| 46 | Segunda lista de inconsistencias, tiempo y clima (1-7, 17-22) | **Estaciones locales, clima y tiempo real.** Hemisferios (al sur, estaciones al revés), estación húmeda y seca en tierras cálidas, lluvia/nieve/niebla en el mapa, granjas que descansan en la estación magra, duraciones en horas y días, ventanas que muestran el paisaje, encuentros y mar que oscurecen, regreso a la estación sin teletransporte. Detalle de cada decisión en `docs/registro-inconsistencias.md` | `clock.js`, `scenes/overworld.js`, `scenes/encounter.js`, `scenes/underwater.js`, `scenes/interior.js`, `scenes/menu.js`, `gen/farming.js`, `gen/surprises.js`, `gen/techdata.js`, otros textos |
| 47 | Segunda lista, criaturas y ética (8-10, 23-28) | **Nada se le quita a un ser vivo.** Partes y esencias son cosas que mudan o dejan; la mascota solo de especies domesticables y ya no interviene en experimentos; voluntarios con té, no cebo; naufragios reportados como patrimonio; jardines con pocas semillas; cosechas por correo dentro del continente y paquetes en la estación de campo al otro lado del mar; informe del parque con el guardaparques. Detalle en `docs/registro-inconsistencias.md` | `pet.js`, `remnants.js`, `gen/farming.js`, `gen/techdata.js`, `scenes/encounter.js`, `scenes/underwater.js`, `scenes/farms.js`, `scenes/menu.js`, `gen/quests.js`, `gen/gadgets.js` |
| 48 | Segunda lista, linaje y premios (11-13, 29-31) | **SPLIT en vez de GEN.** El nivel de un linaje se llama SPLIT (cuántas veces se dividió la familia desde el primer pueblo); se explica por qué las especies cambian con la distancia (poblaciones que se separan, como los pinzones); la feria premia explicar el árbol, no vuelve a pagar los vínculos; los consejos de Darwin y la estación ya no atan variantes ni premios a la distancia. Detalle en `docs/registro-inconsistencias.md` | `scenes/encounter.js`, `scenes/menu.js`, `gen/surprises.js`, `darwin.js`, `gen/knowledge.js` y textos en 15 archivos |
| 49 | Segunda lista, qué mundo es este (14-16, 32-42, 48) | **Un mundo modelo, dicho una vez.** El creador responde «WHAT IS THIS WORLD?»: un modelo para hacer ciencia, con criaturas inventadas y biología real, gente que vive ahí hace milenios, la historia de la Tierra en las bibliotecas y Charles como retrato de Darwin. El espíritu del pueblo es una lámpara con historias escritas; biología solo real (doble hélice); papers ajenos usan el nombre local; Charles cruza el mar en ferry; el continente de casa tiene nombre; monedas al museo más cercano. Detalle en `docs/registro-inconsistencias.md` | `scenes/creator.js`, `darwin.js`, `pet.js`, `scenes/guild.js`, `genetics.js`, `scenes/library.js`, `gen/geo.js`, `gen/fund.js`, `gen/interiors.js`, `scenes/overworld.js` y otros |
| 50 | Segunda lista, ciencia, tecnología, instituciones y presentación (43-47, 49-52) | **Sin atajos mágicos.** La lupa y la tecnología descartan ideas con una observación real que entra a tus notas; objetos médicos como barreras e higiene, no «la sangre aprende»; ingresos pasivos como regalías por tus diseños; gremios con publicación abierta y revisión por especialistas; becas del fondo del continente; errores de conexión dichos dentro del mundo; A = Z y B = X explicado; los 8 hábitats nombrados. Detalle en `docs/registro-inconsistencias.md` | `scenes/encounter.js`, `gen/techdata.js`, `gen/gadgets.js`, `scenes/guild.js`, `scenes/menu.js`, `scenes/grants.js`, `gen/officer.js`, `scenes/flow.js`, `darwin.js`, `gen/dialogue.js`, `scenes/creator.js` |
| 51 | Culturas por continente (pedido del usuario) | **Cada continente construye y se viste a su manera.** Motor `gen/culture.js`: 12 tradiciones (11 inspiradas en tradiciones humanas reales y 2 inventadas, más la de casa) elegidas según el clima, mezcladas con un socio comercial; `architecture.js` pinta techos, muros, ventanas, puertas, bases y adornos; la ropa (prendas, sombreros, tramas) en `sprites.js`. |
| 52 | NPC que bloquean caminos y puertas (pedido del usuario) | **La gente deja libre el paso.** Regla única `clearway.js`; ubicación inicial y movimiento la respetan; abren paso si chocas con ellos y vuelven a casa por el camino más corto. |
| 53 | Kornell & Bjork 2008; Brunmair & Richter 2019; Firth et al. 2021 (intercalar) · Loewenstein 1994 vía To et al. 2016; Kang et al. 2009; Gruber et al. 2014 (curiosidad) · Garris et al. 2002; Crookall 2010, 2014; Roungas et al. 2018 (debriefing) · Yuan et al. 2011; Porter & Kientz 2013 (accesibilidad) | **Cuatro ideas con varios estudios detrás:** disciplinas intercaladas en los encuentros; OPEN QUESTIONS en el menú; un debrief del día al atardecer (sin puntaje); OPTIONS de accesibilidad (velocidad del texto, efectos del clima, correr con un toque). | `overworld.js`, `debrief.js`, `prefs.js`, `menu.js`, `dialog.js`, `input.js` |
| 54 | Mayer 2009 (principio de señalización); Richter, Scheiter & Eitel 2016; Alpizar, Adesope & Wong 2020 (metaanálisis, d ≈ 0,38) | **Palabras clave resaltadas.** En los diálogos, las palabras en MAYÚSCULAS (pasos, botones, herramientas) se dibujan en azul; si la página es casi toda mayúsculas, no se resalta nada (señalar poco para que sirva). | `ui.js`, `dialog.js` |
| 55 | Gentner, Loewenstein & Thompson 2003 (codificación analógica); Alfieri, Nokes-Malach & Schunn 2013 (metaanálisis de comparación de casos, d ≈ 0,50) | **«SAME SHAPE!»: la misma ley en dos disciplinas.** Cuando la revisión por pares acepta una regla de tipo «varias causas», «comparar dos lados» o «REPEAT» y ya publicaste una del mismo tipo en OTRA disciplina, el juego las pone lado a lado y nombra el patrón común (una vez por par). | `menu.js` |
| 56 | Okabe & Ito 2002 (paleta segura para daltonismo); WCAG 2.x, criterio 1.4.1 (no usar solo el color); Yuan, Folmer & Harris 2011 | **Nunca solo el color.** Auditoría: todas las notas ya dicen su resultado con palabras. Verde y rojo pasan a verde azulado y bermellón (seguros para daltonismo), y en el cortejo el pretendiente elegido lleva además una marca ▲. | `encounter.js`, `assessment.js`, `journal.js` |
| 57 | Ryan, Rigby & Przybylski 2006; Przybylski, Rigby & Ryan 2010 (autodeterminación en juegos: relación con otros) | **La gente se entera de tu trabajo.** Cada paper aceptado se vuelve noticia: los pueblos cerca de la estación la saben al instante; los demás, dos días después. Los habitantes la comentan, con tu nombre, una vez cada uno. | `dialogue.js`, `menu.js`, `overworld.js`, `interior.js` |
| 58 | Bennett, Lubben & Hogarth 2007 (síntesis de 17 experimentos: enseñanza en contexto); Hulleman & Harackiewicz 2009, *Science* (valor de utilidad generado por el alumno) | **«TRY IT AT HOME» y «WHERE ELSE?».** La primera vez que publicas una regla de cada tipo y disciplina, el veredicto agrega un experimento seguro de cocina (siempre con un adulto) y una pregunta para que pienses dónde importa eso en tu vida, con un ejemplo después. | `gen/athome.js`, `menu.js` |
| 59 | ICO 2020, *Age Appropriate Design Code*, estándar 13 (nada de empujones para alargar el uso; dar pausa y guardado); Przybylski & Weinstein 2017 (hipótesis «Ricitos de Oro»: el juego moderado no daña); regla 20-20-20 (American Optometric Association) | **Recordatorio de descanso.** Tras 45 minutos de juego en una misma sesión, en un paso por el mapa (nunca en medio de un experimento), el juego se guarda, lo dice y sugiere descansar. Sin rachas ni premios por quedarse ni castigos por irse. Se apaga en OPTIONS. | `breaks.js`, `main.js`, `overworld.js`, `menu.js`, `prefs.js` |
| 60 | WCAG 2.x, criterios 2.3.1 (destellos) y 2.3.3 (animación); Game Accessibility Guidelines (Ellis et al.); `prefers-reduced-motion` (W3C Media Queries 5) | **CALM VISUALS.** Una opción que quita el destello blanco de los relámpagos (el cielo solo se oscurece un poco) y los parpadeos de la visión de código. Viene activada si el sistema del jugador ya pide menos movimiento. | `prefs.js`, `stage.js`, `code.js`, `menu.js` |
| 61 | Rello, Pielot & Marcos 2016, «Make it big!» (CHI: el tamaño de letra mejora la lectura con dislexia); Rello & Baeza-Yates 2013 (fuentes para dislexia); Game Accessibility Guidelines (tamaño de texto) | **LARGE TEXT.** Una opción que dibuja los diálogos con letra de 10 px y dos líneas por página. La paginación mejoró para todos: una oración larga ya no deja la anterior sola en una página. | `dialog.js`, `prefs.js`, `menu.js` |
| 62 | Wilson & Linville 1982; Perry et al. 1993; Hamm et al. 2014 (reentrenamiento atribucional); Siler, Lee & Bero 2015, *PNAS* (los 14 papers más citados habían sido rechazados) | **El primer rechazo es normal.** La primera vez que la revisión por pares rechaza una regla, el juego agrega: todos los investigadores reciben rechazos; los 14 papers más citados de un estudio de tres revistas médicas habían sido rechazados primero; un rechazo no dice nada de TI, dice qué idea descartar y qué probar. | `menu.js` |
| 63 | Nielsen 1994 (heurística 1: visibilidad del estado del sistema); Shneiderman, *Designing the User Interface* (las 8 reglas de oro: retroalimentación informativa) | **«SAVED ✓» visible.** El juego se guardaba solo cada 40 pasos sin decirlo. Ahora, junto a la fecha, aparece «SAVED ✓» durante 2 segundos (como mucho una vez por minuto), para que se sepa que se puede parar en cualquier momento. | `save.js`, `overworld.js` |
| 64 | Shneiderman (reglas de oro: permitir deshacer, prevenir errores); Norman 2013, *The Design of Everyday Things* (los «deslices»); Nielsen 1994 (heurística 5: prevenir errores) | **Auditoría de acciones irreversibles.** Empezar un mundo nuevo, abandonar un encargo, vender y soltar una granja ya pedían confirmación. Solo el diálogo de soltar granja dejaba el cursor sobre la opción destructiva; ahora KEEP va primero, como en los demás. | `farms.js` |
| 65 | Rhodes, Leslie, Yee & Saunders 2019, *Psychological Science* («hacer ciencia» y no «ser científico»); Lei et al. 2019; Mueller & Dweck 1998 (elogiar el proceso, no la capacidad) | **Lenguaje de acción.** Auditoría de los textos: «My daughter wants to be a scientist» pasa a «has started doing experiments of her own», y Darwin ya no dice «You have a naturalist's eye» (capacidad) sino «You looked closely before you answered» (proceso). | `dialogue.js`, `darwin.js` |
| 66 | Miller, Nolla, Eagly & Uttal 2018, *Child Development* (metaanálisis Draw-a-Scientist, 78 estudios); Dasgupta & Asgari 2004 (modelos contraestereotípicos) | **Cinco libros nuevos de historia de la ciencia.** De unos 17 científicos nombrados, solo 2 eran mujeres y casi todos europeos. Se agregan Chien-Shiung Wu y Ibn al-Haytham (física), Barbara McClintock (biología), y Florence Nightingale y Katherine Johnson (matemática), cada uno con su lección de método. | `knowledge.js` |
| 67 | Gollwitzer & Sheeran 2006 (intenciones de implementación «cuando… entonces…», metaanálisis de 94 estudios, d ≈ 0,65); Zimmerman 2002 (la planificación abre el ciclo de autorregulación) | **Un plan para mañana.** Tras el resumen del atardecer, el jugador puede elegir qué estudiar mañana (entre sus tres preguntas abiertas más avanzadas) o seguir sin plan. Al amanecer, el juego lo repite como «WHEN you meet X, THEN …», y un aviso aparece al encontrar esa especie. Opcional y sin puntaje. | `debrief.js`, `overworld.js` |
| 68 | Game Accessibility Guidelines (más de un dispositivo de entrada; juego con una mano); Xbox Accessibility Guidelines; Yuan, Folmer & Harris 2011 | **Mando y una sola mano.** Soporte para cualquier mando estándar (cruceta o palanca, A/B, START, SELECT = mapa, gatillo = correr) y teclas Q = B y E = START, para jugar solo con la mano izquierda (WASD + ESPACIO + Q + E + SHIFT) o solo con la derecha (flechas + J + K + ENTER). | `input.js`, `main.js` |
| 69 | Nielsen 1994 (heurística 6: reconocer antes que recordar); Game Accessibility Guidelines («dar el detalle de todos los controles») | **Tarjeta CONTROLS.** En OPTIONS, una sola pantalla con todas las teclas, el juego a una mano y el mando, con las palabras clave resaltadas. | `menu.js` |
| 70 | Game Accessibility Guidelines y guías de subtítulos de la BBC (mostrar quién habla) | **Quién habla.** El cuadro de diálogo tiene una pestaña con el nombre de quien habla: los habitantes con un nombre inventado fijo y su pueblo («Raler · Nether Suncross»), los viajeros con su nombre y oficio, y los residentes de los interiores con su nombre. | `gen/people.js`, `dialog.js`, `main.js`, `overworld.js`, `interior.js` |
| 71 | Jant, Haden, Uttal & Babcock 2014, *Child Development*; Pagano, Haden, Uttal & Cohen 2019, *Science Education* (conversar en casa después); Fiorella & Mayer 2013, 2014 (aprender explicando) | **«TALK ABOUT IT».** El resumen del atardecer termina con una forma de empezar una conversación sobre la criatura del día: describirla a alguien en casa y pedirle que adivine su regla, y luego explicarle cómo la PROBARÍAS. | `debrief.js`, `overworld.js` |
| 72 | Darken & Sibert 1996, CHI (orientarse en mundos virtuales grandes: mapas, puntos de referencia y marcas propias); Chen & Stanney 1999 | **Marcas en el mapa.** START en el mapa abre PINS: marcar el lugar actual como NEST, CAMP, RARE ONE o COME BACK, o quitar la marca más cercana (máximo 12). Una marca fuera de vista se ve como una flecha de su color en el borde. Con CALM VISUALS, el jugador ya no parpadea en el mapa. | `map.js` |
| 73 | Brown & Ryoo 2008, *JRST* («la ciencia como lenguaje»: primero la idea, después el término); Brown & Spang 2008 | **Libro «Words Scientists Use».** Un glosario en el estante de MÉTODO donde cada entrada dice la idea con palabras de todos los días y recién al final le da su nombre (17 términos del juego). El lector de libros ahora resalta las palabras en MAYÚSCULAS, como los diálogos. | `knowledge.js`, `reader.js` |
| 74 | ICO 2020, *Age Appropriate Design Code*, estándar 8 (minimizar datos); COPPA (16 CFR 312: el correo y el teléfono de un niño son datos personales) | **Privacidad en FEEDBACK.** Antes de que el mensaje salga del dispositivo (y también en la copia local) se borra lo que parece un correo, un teléfono o un enlace, salvo el número de mundo. La opción pública de GitHub ahora dice que es PÚBLICA y que requiere cuenta (13 años o más). | `feedback.js` |
| 75 | Andersen et al. 2012, CHI («The impact of tutorials on games of varying complexity»); principio de preentrenamiento de Mayer | **Ayuda justo a tiempo en el menú.** La primera vez que abres JOURNAL, QUESTIONS, JOURNALS, QUESTS, CAREER o FARMS, una sola línea explica para qué sirve esa pantalla (por ejemplo, que JOURNALS son papers de OTROS investigadores y no tu diario). | `menu.js` |
| 76 | Game Accessibility Guidelines («ninguna información esencial solo por sonido»); WCAG 1.1/1.3.3 (no depender de un solo sentido); ICO 2020, estándar 8 | **Nunca solo sonido.** Auditoría de los 85 efectos de sonido: solo uno avisaba un error únicamente con un pitido (el nombre vacío al crear personaje). Ahora también lo dice en pantalla. Esa pantalla agrega «A nickname is fine!»: no hace falta el nombre real. | `create.js` |
| 77 | Butterfield & Metcalfe 2001 (efecto de hipercorrección); Metcalfe 2017, *Annual Review of Psychology* («Learning from errors») | **«REMEMBER?»** Cuando la revisión rechaza una afirmación hecha con FAIRLY o VERY SURE, el contraejemplo se guarda. La próxima vez que te encuentras con esa especie en ese puzzle, vuelve una sola vez: la pregunta en una página y la respuesta en la siguiente. | `menu.js`, `encounter.js` |
| 78 | McNeill, Lizotte, Krajcik & Marx 2006, *Journal of the Learning Sciences*; McNeill & Krajcik 2008 (afirmación, evidencia y razonamiento); desvanecimiento como en Renkl & Atkinson 2003 | **Tu paper en tres partes.** En los tres primeros papers aceptados, el veredicto agrega «CLAIM / EVIDENCE / REASONING» con tus datos reales (notas, individuos, pruebas arriesgadas). Después el andamio desaparece. | `menu.js` |
| 79 | WCAG 2.x, criterio 1.4.3 (contraste mínimo de 4,5:1 para texto); Game Accessibility Guidelines («contraste suficiente») | **Auditoría de contraste.** El gris de las pistas (MUTED) tenía 2,74:1 sobre el papel crema, muy por debajo de 4,5:1. Pasa a #736e62 (4,6:1). Otros seis colores de texto que estaban entre 3,7 y 4,2 se oscurecieron manteniendo el tono, hasta unos 4,6:1. | `ui.js` y 16 escenas |
| 80 | Nielsen 1994 (heurística 9: ayudar a reconocer, diagnosticar y recuperarse de los errores); Shneiderman (manejo simple de errores) | **Errores que explican y ayudan.** «Saving failed!» pasa a decir qué pasó, por qué puede pasar (ventana privada, almacenamiento lleno) y qué hacer. Antes, si el autoguardado fallaba, solo quedaba en la consola; ahora se avisa una vez por sesión. | `save.js`, `menu.js`, `overworld.js` |
| 81 | Mayer 2009/2021 (coherencia y segmentación); Flesch-Kincaid como medida gruesa; Plain Language guidelines (frases de una idea) | **Auditoría de legibilidad.** Se midieron 3.333 frases del juego: 10,1 palabras por frase, grado Flesch-Kincaid 5,1 (adecuado para 12+). Las seis frases más largas (31 a 38 palabras), que mezclaban dos o tres ideas, se partieron en frases de una idea. | `encounter.js`, `guild.js`, `knowledge.js`, `remnants.js` |
| 82 | Altmann & Trafton 2002 (memoria de metas: retomar una tarea necesita una pista); Iqbal & Horvitz 2007, CHI (recuperarse de interrupciones); Game Accessibility Guidelines («recordar el objetivo actual») | **«WELCOME BACK».** Al CONTINUAR una partida, una página resume lo que habías dejado abierto: la idea que estabas probando, las afirmaciones listas para revisión y tu plan. Si no hay nada abierto, no aparece. | `flow.js` |
| 83 | Ainsworth 2006, *Learning and Instruction* (marco DeFT: funciones de las representaciones múltiples); Tabak & Reiser 2008 y Lehrer & Schauble 2004 (organizar datos para ver patrones) | **Las notas en TABLA.** En la pantalla de hipótesis, ◀▶ cambia entre la lista (las 10 últimas notas) y una tabla con TODAS las notas agrupadas por caso, con su cuenta («EATS x2») y los casos con resultados que chocan arriba. | `encounter.js` |
| 84 | Wood, Moxley, Tighe & Wagner 2018, *Journal of Learning Disabilities* (metaanálisis de texto a voz, d ≈ 0,35 en comprensión); Game Accessibility Guidelines («salida de voz del texto en pantalla») | **READ ALOUD.** Nueva opción (apagada por defecto): cada página de diálogo se lee con la voz del propio navegador. Las palabras en MAYÚSCULAS de énfasis se dicen como palabras, no letra por letra, y el ritmo sigue la velocidad de texto. Nada sale del dispositivo. | `prefs.js`, `dialog.js`, `menu.js` |
| 85 | Prueba de regresión (sin paper nuevo: control de calidad después de 31 ciclos) | **Partida automática larga** con el mundo 2027, texto instantáneo: unos 2,5 minutos, 109 pasos, 10 encuentros, 1 paper aceptado, y visitas a la estación de campo, el mercado, el laboratorio de biotecnología y la estación de pruebas. **Cero errores** en la consola. | (ninguno) |
| 86 | Wood & Wood 1999 (tutoría contingente: ayudar solo lo necesario); Aleven, Stahl, Schworm, Fischer & Wallace 2003, *Review of Educational Research* (búsqueda de ayuda en entornos de aprendizaje) | **PISTA a pedido.** En la pantalla de hipótesis, START da una pista que cada vez dice un poco más: (1) cuántas ideas siguen en pie y qué prueba las haría discrepar; (2) dos ideas concretas para comparar; (3) un caso que las separa. Nunca cuenta en contra. | `encounter.js` |
| 87 | Nielsen 1994 (heurística 6: reconocer antes que recordar; heurística 10: ayuda y documentación); Game Accessibility Guidelines («detallar todos los controles») | **CONTROLS al día.** La tarjeta de controles del ciclo 69 suma las teclas de los ciclos 72, 83 y 86: START da una PISTA (hipótesis) o pone MARCAS (mapa), y ◀▶ muestra las notas como TABLA. El interlineado se ajusta para que todo quepa en una pantalla. | `menu.js` |
| 88 | Zimmerman 2002 (fase de autorreflexión del aprendizaje autorregulado); Bannert & Reimann 2012 (indicaciones de reflexión); Di Stefano, Gino, Pisano & Staats 2016 (reflexionar después de practicar mejora el rendimiento) | **«THIS SITTING».** Al GUARDAR, una línea con lo que hiciste desde que te sentaste a jugar (especies nuevas, notas nuevas, papers aceptados) y una pregunta: ¿qué probarías primero la próxima vez? Solo cuentas reales; si no hubo avance, no aparece. | `save.js`, `menu.js`, `overworld.js` |
| 89 | Las mismas fuentes del ciclo 84 (Wood et al. 2018; Game Accessibility Guidelines): la voz debe cubrir todo el texto, no solo una parte | **READ ALOUD también en los libros.** La biblioteca y los documentos (ReaderScene) leen cada sección al abrirla (título y cuerpo, sin las marcas de estilo) y se callan al cerrar el libro. | `reader.js` |
| 90 | Buzick & Stone 2014, *Educational Measurement* (metaanálisis de la lectura en voz alta como acomodación en pruebas); Li 2014 (metaanálisis) | **READ ALOUD en el autodiagnóstico.** La prueba de la evaluadora dibuja su propia pantalla, así que no tenía voz. Ahora lee cada pregunta con sus opciones numeradas y, al responder, la respuesta correcta y su explicación. Se calla al salir. | `assessment.js` |
| 91 | Las del ciclo 84 (Wood et al. 2018; Game Accessibility Guidelines); auditoría de cobertura | **READ ALOUD en los encuentros.** Los encuentros, el corazón del juego, muestran sus mensajes en su propio recuadro y no en el diálogo común, así que no tenían voz. Ahora cada página se lee al aparecer. Se revisaron las demás escenas: solo el visor de código tiene texto propio, y es código, no prosa. | `encounter.js` |
| 92 | Game Accessibility Guidelines («menús usables con salida de voz»); WCAG 4.1.2 (nombre, rol y posición de cada control) | **Menús con voz.** Con READ ALOUD, todo menú de opciones (`ChoiceScene`) dice cuántas opciones hay al abrirse y, al mover el cursor, la opción marcada. Así un jugador que no ve bien la pantalla puede navegar. | `dialog.js` |
| 93 | Las del ciclo 92 (Game Accessibility Guidelines; WCAG 4.1.2) | **Voz en los menús propios del encuentro.** El menú de acciones (OBSERVE, TEST…) y la lista de hipótesis se dibujan aparte de `ChoiceScene`. Ahora dicen la acción marcada (la primera vez con la paciencia que queda) y la idea marcada, avisando si está tachada. | `encounter.js` |
| 94 | Las del ciclo 92 (Game Accessibility Guidelines; WCAG 4.1.2: nombre y valor de cada control) | **Voz en el diseño de pruebas.** La pantalla TEST, donde se arma el caso a probar, dice la fila marcada y su valor («food: berry») y vuelve a hablar al cambiarlos. Con esto, todo el ciclo observar → proponer → probar se puede jugar de oído. | `encounter.js` |
| 95 | WCAG 1.3.1 (información y relaciones: lo que la pantalla muestra con el formato debe estar también en el texto); Game Accessibility Guidelines (identificar quién habla en los subtítulos) | **La voz dice quién habla.** La pestaña con el nombre del hablante (ciclo 70) era solo visual. Ahora READ ALOUD empieza la primera página con «Raler, Nether Suncross: …» o «Charles Darwin: …». | `dialog.js` |
| 96 | WCAG 2.2.1 (tiempo suficiente) y 4.1.3 (mensajes de estado); Game Accessibility Guidelines | **Los avisos breves también se oyen.** Los carteles del mapa (nombre del pueblo al entrar, amanecer, estación nueva, «Your plan…», mejoras de tecnología) duran 2,5 s y eran solo visuales. Con READ ALOUD ahora se dicen. | `overworld.js` |
| 97 | Prueba de regresión con READ ALOUD prendido (control de calidad de los ciclos 84 y 89 a 96) | **Partida automática con voz** (voz interceptada; mundo 7777, texto instantáneo): unos 90 s, 43 pasos, 6 encuentros (alimentación y la tecla misteriosa REPEAT), 191 frases dichas. **Cero errores.** | (ninguno) |
| 98 | Las del ciclo 61 (Rello, Pielot & Marcos 2016; WCAG 1.4.4, cambiar el tamaño del texto); auditoría de cobertura como en el ciclo 91 | **LARGE TEXT en los encuentros.** El recuadro de mensajes del encuentro tenía su propio formato fijo (letra 8, 3 renglones) e ignoraba la opción LARGE TEXT. Ahora usa el mismo `LOOK()` del diálogo: letra 10 en 2 renglones, paginada igual. | `dialog.js`, `encounter.js` |
| 99 | Las de los ciclos 61 y 98 (Rello, Pielot & Marcos 2016; WCAG 1.4.4) | **LARGE TEXT en los libros.** El lector de libros y documentos usaba letra fija de 5. Con LARGE TEXT, ahora todo se agranda 1,3 veces (cuerpo, títulos y viñetas) y el interlineado y las líneas por pantalla se ajustan. Se sigue desplazando con ↑↓. | `reader.js` |
| 100 | Auditoría de cobertura de READ ALOUD y LARGE TEXT (después de los ciclos 84 y 89 a 99) | **Lo que falta, por escrito.** Se listaron las pantallas que dibujan texto propio sin pasar por el diálogo, los menús ni el lector. Siguen sin voz ni letra grande el diario, el mapa, el árbol de familias, la creación de personaje, el formulario de opinión, los desafíos de Darwin y el escenario de historias. Quedan anotadas como trabajo pendiente. | `docs/v4-papers.md` |
| 101 | Las del ciclo 84; primer punto de la lista pendiente del ciclo 100 | **El diario, con voz.** Con READ ALOUD, el diario describe con palabras lo que muestra. En la lista: nombre y veces visto. En la ficha: cada comportamiento con su estado (establecido y la regla, en revisión, tu hipótesis, o cuántas observaciones). En el genoma: cuántas muestras de ADN. | `journal.js` |
| 102 | Las del ciclo 84; Darken & Sibert 1996 (orientarse con puntos de referencia, ciclo 72); segundo punto de la lista del ciclo 100 | **El mapa, con voz.** Con READ ALOUD, al abrir el mapa o cambiar el zoom se dice el zoom y el pueblo más cercano, con la distancia en pasos y la dirección («Nearest town: Heronford, about 69 steps south-west»), o «You are in …» si estás en él. | `map.js` |
| 103 | Las de los ciclos 84 y 92 (WCAG 4.1.2: nombre y valor); tercer punto de la lista del ciclo 100 | **Creación de personaje con voz.** Con READ ALOUD, cada fila de la creación de personaje dice su nombre y su valor al cambiar («pronouns: he/him», «skin tone: 2 / 8»). La casilla del nombre ya es un campo de texto real, que los lectores de pantalla anuncian solos. | `create.js` |
| 104 | Game Accessibility Guidelines («las opciones de accesibilidad deben estar disponibles antes de empezar a jugar»); límite anotado en el ciclo 103 | **READ ALOUD desde la pantalla de título.** Una nueva opción del título prende o apaga la voz antes de crear el personaje, así ayuda desde el primer minuto. El menú del título también se lee. | `title.js` |
| 105 | Las del ciclo 84; siguiente punto de la lista del ciclo 100 | **Árbol de familias con voz.** Con READ ALOUD, el árbol dice la familia, la especiación y la especie marcada («Math family, split 1: Wasanut»), si su ADN está secuenciado, o «not found yet». | `tree.js` |
| 106 | Cierre del ciclo 100: las tres pantallas que faltaban (WCAG 4.1.2; Game Accessibility Guidelines) | **READ ALOUD completo.** Los desafíos de Darwin leen la página del cuaderno (notas, ideas, tachadas) y la pregunta, y al mover el cursor dicen la opción y la idea que esa letra representa. El escenario de historias lee cada línea con quién la dice y las opciones. El formulario de opinión anuncia sus instrucciones, el tema y el estado, y su campo de texto tiene nombre accesible. | `challenge.js`, `stage.js`, `feedback.js` |
| 107 | Pedido del usuario (2026-12-18): consentimiento para compartir registros con fines de investigación, y un aviso por cada jugador nuevo. Decisión del usuario: preguntar la edad a todos y pedir los registros solo a mayores de 18 | **Edad y consentimiento.** La creación de personaje empieza preguntando la edad (menos de 13, 13 a 17, 18 o más). Solo a los adultos se les ofrece compartir sus registros de juego (con NO marcado de entrada), y pueden cambiarlo cuando quieran en OPTIONS. **Aviso de jugador nuevo**, anónimo y anunciado en la pantalla de edad. Ambos se envían a formularios privados de Google y quedan apagados hasta configurarlos. | `create.js`, `research.js`, `config.js`, `save.js`, `title.js`, `menu.js`, `ecd/model.js` |
| 108 | Pedido del usuario (2026-12-18): versiones en inglés, español y chino. Decisión del usuario: por etapas, y lo no traducido queda en inglés | **Motor de idiomas, etapa 1.** Selector LANGUAGE en el título y en OPTIONS. La traducción se aplica al dibujar el texto, al paginar los diálogos y al leer en voz alta, con la voz del idioma. Diccionarios de 138 entradas para español y chino: título, creación y consentimiento, menús, opciones, controles, guardado, descansos y bienvenida. En chino, las líneas se cortan entre caracteres y se usa la fuente CJK del sistema. Las opciones que no caben se achican | `i18n.js`, `lang/*.js`, `tools/lang/`, `ui.js`, `dialog.js`, `prefs.js`, `title.js`, `menu.js` |
| 109 | Comentario del usuario (2026-12-18, con captura): «LANGUAGE: ENGLISH» se salía del menú del título | **Desbordes de texto.** El menú del título toma el ancho de su opción más larga. Las etiquetas del MAPA no salen de la pantalla. Nuevo detector `tools/overflow.js`: revisado en EN/ES/ZH, sin desbordes | `title.js`, `map.js`, `tools/overflow.js` |
| 110 | Pedido del usuario (2026-12-18): crear los formularios y dejar el juego listo para el público | **Formularios conectados.** Se crearon en la cuenta del creador «Infinity Darwin - Research logs» (con una hoja de cálculo vinculada) y «Infinity Darwin - New players» (con aviso por correo en cada respuesta). El juego no envía nada desde localhost. Quien apaga los registros ve su código para pedir que se borren. Los errores de los scripts del jugador ya no se registran | `config.js`, `research.js`, `menu.js`, `code.js` |
| 111 | Pedido del usuario: «seguir buscando desbordes» | **Detector más completo.** El detector ahora dibuja los cuadros por su cuenta y revisa también el borde inferior. `tools/screens.js` recorre unas 80 pantallas en EN/ES/ZH. Se corrigieron tres desbordes | `tools/overflow.js`, `tools/screens.js`, `assessment.js`, `market.js`, `encounter.js` |
| 112 | Pedido del usuario: «páginas con catálogos… y cualquier página extra necesaria para que el juego tenga éxito», y publicarlo | **Páginas para el lanzamiento.** Nuevas: Guía, Objetos, Biblioteca, Docentes y Privacidad (EN/ES/中文). Una barra común en todas las páginas. README corregido. Versión pública «v4 · DECEMBER 2026» | `guide.html`, `items.html`, `library.html`, `teachers.html`, `privacy.html`, `src/site.js`, `src/pages.css`, `src/itemspage.js`, `src/librarypage.js`, `README.md`, `index.html`, `config.js` |
| 113 | Pedido del usuario: «Start translating» (etapa 2: encuentros y diálogos del pueblo, ES/中文) | **El juego entero en tres idiomas.** El motor de traducción ahora separa los mensajes por oraciones, no deja que patrones sueltos se traguen párrafos enteros, y no traduce dos veces lo ya paginado. Diccionarios nuevos: marco del encuentro, plantas, biología, química, física, matemáticas, los rompecabezas nuevos, pueblo y mundo, la gente y las habilidades (≈2.000 entradas). Los nombres locales de las criaturas se arman en cada idioma | `src/i18n.js`, `src/ui.js`, `src/scenes/dialog.js`, `src/species.js`, `src/disciplines/{factors,repeat,equilibrium}.js`, `src/scenes/overworld.js`, `tools/lang/2…11-*.txt`, `tools/lang/extract.py` |
| 114 | Pedido del usuario: «Start stage 3» (etapa 3: cultura, cartas, historias de vida, gremios y profesiones, ES/中文) | **Los pueblos y los gremios hablan los tres idiomas.** Diccionarios nuevos para las tradiciones y la descripción de cada cultura, las cartas de las comunidades, las historias de vida, las nueve profesiones (tienda, examen de entrada, niveles, dilemas éticos, rumores), los rompecabezas de cada gremio y las escenas de los gremios (excavaciones, ADN antiguo, el estudio de ADN con una comunidad). ≈2.900 entradas en total | `src/gen/{community,stories}.js`, `src/scenes/guild.js`, `src/disciplines/guilds.js`, `tools/lang/12…16-*.txt` |
| 115 | Pedido del usuario: «i started in the spanish version and there is still a lot lot of english going on.. try yourself and see... test chinese as well. there are sometimes pines that have white as background but there is no snow behind» | **Se juega en español y en chino, y lo que salía en inglés ahora está traducido.** Partidas automáticas en ES (semillas 4040 y 5151) y en 中文 (7070) para ver qué texto quedaba en inglés; doce diccionarios nuevos (17 a 28: menú, interiores, sorpresas, historias, amistad animal, mercado y farmacia, laboratorio biotecnológico, hábitats, fin del día, preguntas del desafío, mapa y árbol, tablón de anuncios); tres reglas nuevas del motor de traducción; pinos con fondo de pasto (`PINE_G`) donde no hay nieve. | Partida ES: 6 encuentros, 0 errores, sin frases en inglés salvo fragmentos de los catálogos. Partida 中文: 12 encuentros, 0 errores. Pinos: 0 de 107 pinos nevados quedan sobre pasto en la zona revisada. |
| 116 | Pedido del usuario: «yes keep translating» (tras el ciclo 115: faltaban los catálogos largos) | **La biblioteca, el laboratorio biotecnológico y el banco de química hablan los tres idiomas.** Cuatro diccionarios nuevos: las lecciones de la biblioteca (`29-lessons`), los 36 libros (`30-books`), las tecnologías, medicinas y objetos (`31-tech`) y los materiales y reacciones (`32-materials`); unas 1.500 líneas en ES y 中文. Arreglos para que se traduzcan: títulos cortados o en mayúsculas, la lista de efectos de cada tecnología y la regla resumida del cuadro de hipótesis. | Frases fijas de los cuatro catálogos sin traducir: de unas 1.770 a 0 (salvo nombres propios, fórmulas y palabras sueltas idénticas). Partida ES (semilla 8181): 8 encuentros, 0 errores; quedó una frase a medias, ya arreglada. Partida 中文 (semilla 9292): 8 encuentros y una estación de campo, 0 errores, sin frases en inglés. |
| 117 | Pedido del usuario: «keep traslating» (tras actualizar `main` con el ciclo 116) | **Los catálogos chicos que quedaban en inglés hablan español y chino.** Cuatro diccionarios nuevos (`33-officer-paths`, `34-library-darwin`, `35-misc`, `36-scope-farms`, unas 570 líneas): los tres oficiales de becas y su rúbrica, la escena de becas, los niveles de las trayectorias de aprendizaje, los dos argumentos de validez, la biblioteca y la docente Amara, las visitas de Charles y **los cuatro acertijos de su cuaderno** (que estaban enteros en inglés), avatares, comentarios, historias de vida, el diario, el microscopio, las granjas y la torre del creador. Un escáner nuevo (un tokenizador real de JavaScript que pasa cada texto por el `T()` del juego) encontró las líneas que el escáner anterior saltaba. Arreglos de código: el traductor ahora parte por oraciones también dentro de una parte ("Pero esta mañana vi algo nuevo. {0}" dejaba "¡It se lo come!"); el microscopio, la tabla de enfermedades, las etiquetas de los factores (caliente+removido), los títulos del cuaderno, las tareas del tablón y los puntos cardinales del tren se traducen por piezas. | Partidas automáticas en español (semillas 7373 y 2828) y en chino (4646), y los cuatro acertijos de Darwin en ambos idiomas: sin errores y sin oraciones en inglés. |
| 118 | Pedidos del usuario: «the wiki pages do not have versions in the three languages? go and update those too», y tres reportes jugando en español (azul que se corta en los acentos, diálogos que se escriben en inglés y luego cambian, mensajes de granjas que se salen del ancho, objetos del mercado en inglés) | **Las 11 páginas web hablan EN / ES / 中文, y cuatro errores del juego en español quedan arreglados.** `src/pagelang.js` traduce cada página al cargar (con el mismo diccionario del juego) y un selector EN/ES/中文 en la barra superior; las páginas generadas (atlas, objetos, biblioteca, trayectorias, tecnologías) pasan sus datos por el diccionario. Cinco diccionarios nuevos (`37` a `41`, unas 600 líneas). En el juego: palabras en mayúsculas con tilde siguen en azul, las escenas escriben ya traducidas, los avisos con varias cosas las ponen una por línea, y el mercado muestra los nombres traducidos | Revisión automática de las 11 páginas en es y zh: sin texto en inglés salvo nombres propios y rutas de archivos, sin errores de consola. Juego en es: HIPÓTESIS y ESTACIÓN en azul completas, escena a medio escribir ya en español, aviso de granjas con 5 cosas en 8 líneas dentro de la pantalla, lista del mercado traducida; piloto automático 6 encuentros, 0 errores |

---

## Ciclo 1. Elogiar el proceso, no el talento

**Paper:** O'Rourke, Haimovitz, Ballweber, Dweck & Popović (2014). *Brain
Points: A Growth Mindset Incentive Structure Boosts Persistence in an
Educational Game.* CHI 2014. (Leído el PDF completo.)

**Qué dice:** en *Refraction* (15.000 niños) se reemplazaron los puntos por
completar niveles por "brain points" que premian conductas de proceso: probar
una idea nueva, empezar de nuevo, avanzar un paso, esforzarse. Para que no se
pueda "farmear", un punto exige **dos** conductas distintas. Los mensajes
elogian esfuerzo y estrategia ("You worked hard and tried new ideas!"), nunca
la inteligencia. Si un nivel no exigió esfuerzo, se dice: "ese nivel no te dio
la oportunidad de esforzarte; te daremos uno más difícil". Resultado: más
tiempo de juego, más uso de estrategias y, sobre todo, más persistencia de los
estudiantes con dificultades (efectos pequeños pero claros).

**Análisis para Infinity Darwin:**
- Los **puntos** chocan con una decisión de diseño (los títulos los da solo el
  modelo ECD, sin "puntos falsos"). → No se adoptan.
- El **elogio al proceso** sí encaja: el juego ya detecta conductas de buena
  investigación (casos nuevos, test riesgoso, cambiar una variable, revisar
  tras una refutación). Revisé los textos: no hay elogios a la inteligencia.
- El mensaje de **"no te costó → vendrán más difíciles"** encaja con el modelo
  de flujo, que ya sube la dificultad.

**Implementado:**
- Al salir de un encuentro, si hiciste **al menos dos tipos** de buenas jugadas
  (como en Brain Points), aparece `GOOD PROCESS: 3 new cases, 1 risky test...`
  con un elogio de estrategia (p. ej. "You gave your idea a real chance to
  fail"). Queda en el registro, no suma puntos.
- Al dejar una hipótesis lista para revisión: si fue en el primer encuentro,
  "That one did not make you struggle much. The next puzzles will stretch you
  more."; si tomó 4+ encuentros, "Your persistence paid off".
- Código: `habit()`, `habitLine()` y `solvedNote()` en `src/scenes/encounter.js`;
  `flowSolved` devuelve cuántos encuentros tomó.

**Prueba:** bot en el navegador; aparecieron los mensajes de "no te costó".
El de GOOD PROCESS no salió cuando el bot solo hacía casos nuevos (un solo
tipo), como debe ser.

---

## Ciclo 2. Autoexplicación enfocada tras resolver

**Paper:** McLaren, Richey, Nguyen & Mogessie (2022). *Focused
self-explanations lead to the best learning outcomes in a digital learning
game.* ICLS 2022. (Leído el texto completo.) Contexto: Johnson & Mayer (2010),
autoexplicación en juegos.

**Qué dice:** en *Decimal Point* (214 alumnos de 5.º y 6.º) se compararon tres
tipos de pregunta tras resolver: menú de opciones, completar con banco de
palabras, y "enfocada" (respuesta propia que debe usar un concepto clave). La
enfocada ganó en el post-test diferido (una semana después) frente al menú;
sin diferencias en disfrute. El menú es más rápido.

**Análisis:** el juego ya enseña qué es un test RIESGOSO, pero el jugador nunca
tiene que **explicarse** por qué su evidencia convence. Un texto libre es
difícil de corregir en el juego y lento con el teclado; un menú genérico es la
versión más débil. Punto medio: un menú **enfocado en sus propios datos**: elegir
cuál de *sus* tests podría haber refutado su idea. Obliga a mirar la evidencia
con el concepto clave (riesgo = las ideas rivales predicen distinto).

**Implementado:**
- Cada test hecho con una hipótesis guarda si fue riesgoso y qué idea rival
  predecía otra cosa.
- Al quedar lista para revisión, si hubo tests riesgosos **y** seguros, aparece
  `EXPLAIN IT TO YOURSELF`: "¿Cuál de tus tests podría haber demostrado que tu
  idea era FALSA?" con 3 de sus tests. Después explica con la rival concreta:
  "En *size 2 at 8 m*, tu idea y la rival '...' predecían cosas distintas".
- No puntúa (solo queda en el registro): enseñar ≠ evaluar.
- Código: `explainQuestion()` y `askExplain()` en `src/scenes/encounter.js`.

**Prueba:** forcé el estado en el navegador; la pregunta, las opciones y la
retroalimentación se muestran bien.

---

## Ciclo 3. Repaso espaciado con práctica de recuperación

**Paper:** Dunlosky, Rawson, Marsh, Nathan & Willingham (2013). *Improving
Students' Learning With Effective Learning Techniques.* Psychological Science
in the Public Interest 14(1). (Leída la versión de *American Educator*, 2013,
"Strengthening the Student Toolbox".)

**Qué dice:** de 10 técnicas, solo dos tienen "alta utilidad": **práctica de
prueba** (recuperar de memoria, con retroalimentación, hasta acertar al menos
una vez y volver a acertar otro día) y **práctica distribuida** (repartir en
sesiones; la masiva da fluidez engañosa y se olvida). La **intercalación**
(mezclar tipos de problemas) es prometedora: en un estudio, 3 veces mejor en el
test diferido. Releer y subrayar tienen baja utilidad.

**Análisis:** las lecciones de la profesora se daban una vez y nunca volvían:
justo el patrón "masivo" que se olvida. Encaja bien un repaso espaciado. El
recuerdo libre sería mejor que el reconocimiento, pero escribir en el juego es
lento; se pide **recordar antes de ver las opciones** y luego elegir.

**Implementado:**
- Cada lección tomada entra en "cajas" (Leitner): vuelve como **REVIEW** a los
  15, 45, 120 y 300 minutos de juego. Acierto → la próxima vez más tarde; error →
  vuelve a la primera caja ("como una tarjeta al fondo del mazo").
- El repaso va primero (sin páginas): "Try to recall it before you look at the
  options". Retroalimentación con la explicación; si falla, "forgetting is
  normal".
- Intercalación: el repaso evita repetir la misma familia que el anterior.
- La pizarra avisa "REVIEW TODAY: ...".
- No puntúa (solo registro). Código: `reviewDue`, `recordReview` en
  `src/gen/lessons.js`; `teach(..., review)` en `src/scenes/library.js`.

**Prueba:** con tiempos de juego simulados, el menú mostró `REVIEW: An idea
that fits ALL your notes` ("you learned 43 minutes ago"); al acertar pasó a la
caja 1.

---

## Ciclo 4. Guía de indagación que se desvanece

**Paper:** Lazonder & Harmsen (2016). *Meta-analysis of inquiry-based learning:
Effects of guidance.* Review of Educational Research 86(3). (Leído el resumen
del Clearing House Unterricht, TU München, con las tablas de efectos.)

**Qué dice:** 72 estudios (5 a 22 años). La guía mejora las actividades de
indagación (d = 0.66), el éxito al hacerlas (d = 0.71) y el aprendizaje
(d = 0.50). Tipos, de menos a más específico: restricciones de proceso,
**informes de estado** (progreso), **indicaciones** (recordar un paso),
heurísticas (paso + cómo), andamios, explicaciones. Las diferencias entre tipos
no son significativas: lo clave es que haya guía adecuada, no necesariamente
la más específica.

**Análisis:** en el encuentro el novato ve "What will you do?" y seis acciones,
sin un mapa del ciclo. Un informe de estado + indicación cabe en ese recuadro.
Para no hacer la guía permanente (y no regalar la evaluación), se desvanece con
el nivel ECD de la disciplina. No cambia ninguna regla de evidencia.

**Implementado:**
- Nivel 0 (Novice) en la disciplina: el recuadro muestra el ciclo
  `1 OBSERVE · 2 IDEA · 3 TEST · 4 REVIEW`, con el paso actual resaltado, los
  hechos marcados, y una pista breve ("TEST where rivals disagree", "TEST
  another individual"...).
- Nivel 1: solo los pasos. Nivel 2 o más: "What will you do?" como antes.
- Código: `guideStep()` y `drawGuide()` en `src/scenes/encounter.js`.

**Prueba:** encuentro de química de un jugador nuevo: aparece `> 1 OBSERVE` y
"OBSERVE: 3+ notes first" (captura revisada).

---

## Ciclo 5. Aprender enseñando: la mascota como protegida

**Paper:** Chase, Chin, Oppezzo & Schwartz (2009). *Teachable Agents and the
Protégé Effect: Increasing the Effort Towards Learning.* Journal of Science
Education and Technology 18(4). (Leído el resumen del repositorio de Stanford;
el texto completo no estaba accesible.)

**Qué dice:** con *Betty's Brain*, los alumnos que creían estar **enseñando** a
un agente dedicaron más tiempo a aprender (leer, revisar) y aprendieron más que
los que aprendían para sí mismos, con el mayor efecto en los de menor
rendimiento. Explicaciones de los autores: sentido de responsabilidad hacia el
protegido, un entorno donde el conocimiento se mejora revisando, y un "colchón"
para el ego: el error es del agente, no tuyo.

**Análisis:** el juego ya tiene mascota (una especie real que se puede criar)
con alimentar y jugar, pero sin rol de aprendizaje. Convertirla en protegida
encaja: enseñar una regla obliga a recuperarla (práctica de recuerdo, ciclo 3)
y, si sale mal, el error se ve en la mascota, lo que invita a revisar las notas.
Solo se enseñan reglas **ya establecidas**, así la mascota nunca regala
observaciones de puzzles abiertos.

**Implementado:**
- Nueva opción **TEACH** en el menú de la mascota. Pregunta por una regla que
  estableciste (prioriza la menos enseñada): "How does its absorbing work?".
- Eliges entre la regla verdadera y dos rivales plausibles (puedes mirar el
  diario antes).
- La mascota prueba un caso real. Si enseñaste mal, se elige un caso donde tu
  regla falla, para que se vea: "Bean looks puzzled. Maybe the rule you taught
  was not quite right... that is how teachers learn too."
- Si sale bien: vínculo +2 la primera vez. No puntúa en el ECD.
- Código: `teachPet()` en `src/pet.js`.

**Prueba:** en el navegador, los dos caminos: regla equivocada (la mascota
falla con un caso concreto) y regla correcta (acierta, vínculo +2).

---

## Ciclo 6. Predecir antes de ver

**Paper:** Brod, Hasselhorn & Bunge (2018). *When generating a prediction
boosts learning: The element of surprise.* Learning and Instruction 55. (Leídas
las páginas 1-2 del PDF: resumen, introducción y diseño.)

**Qué dice:** con tareas de geografía y fútbol, pedir una **predicción antes**
de ver el resultado mejoró el aprendizaje frente a juzgar "qué habría
predicho" después. Con pupilometría: solo cuando se predijo antes, un resultado
inesperado produjo **sorpresa**, y la fuerza de esa sorpresa se relacionó con
cuánto se aprendió. Condición: retroalimentación inmediata con la respuesta
correcta.

**Análisis:** en el juego, al testear con una hipótesis, el juego **calcula**
la predicción por el jugador ("Your hypothesis predicted..."). El jugador nunca
genera la predicción, y nunca se comprueba si sabe derivarla de su propia idea
(algo que cuesta de verdad, sobre todo con reglas compuestas). Preguntarlo en
cada test sería pesado; una vez por encuentro es suficiente para crear el hábito.

**Implementado:**
- El **primer test** con una hipótesis en cada encuentro abre `PREDICT FIRST`:
  "Before you look: what does YOUR idea predict?" con los resultados posibles
  (p. ej. NO / EATS).
- Después del resultado:
  - si tu predicción no coincide con lo que dice tu propia idea: "Careful: your
    own idea says EATS here. Work out what your idea predicts before testing it."
  - si el resultado rompe tu expectativa: "SURPRISE! ... A broken expectation is
    the moment to learn something."; si no, "Just as you predicted."
- Queda en el registro (coincidió con su idea / sorpresa). No puntúa.
- Código: `runTest()` y `doTest(guess)` en `src/scenes/encounter.js`.

**Prueba:** encuentro con una hipótesis equivocada; predije NO; el juego mostró
la advertencia de derivación y la sorpresa, en ese orden, tras la observación.

---

## Ciclo 7. Ejemplo resuelto que se desvanece

**Paper:** Renkl & Atkinson (2003). *Structuring the transition from example
study to problem solving in cognitive skills acquisition: A cognitive load
perspective.* Educational Psychologist 38. (Más Atkinson, Renkl & Merrill 2003
y Renkl et al. 2002 sobre el sentido del desvanecimiento; leídos resúmenes.)

**Qué dice:** para novatos, estudiar **ejemplos resueltos** rinde más que
resolver problemas desde cero (menos carga cognitiva). Lo mejor es una
transición gradual: ir quitando pasos resueltos hasta que el alumno resuelve
solo. Quitar primero los **últimos** pasos (desvanecimiento hacia atrás) funciona
mejor que quitar los primeros. Mejora la transferencia cercana. Con más
experiencia el ejemplo deja de ayudar: hay que retirarlo.

**Análisis:** la jugada clave del juego (elegir un test que separe dos ideas)
nunca se muestra hecha; el jugador la descubre por ensayo y error. La guía del
ciclo 4 dice *qué* paso toca, pero no *cómo* se razona. Un ejemplo resuelto con
el caso real del encuentro enseña el razonamiento sin dar la respuesta (no dice
cuál idea es la verdadera).

**Implementado:**
- **1er encuentro** de un jugador nuevo (grado 0, sin hipótesis): `WORKED
  EXAMPLE`: 1) dos ideas que encajan con lo visto; 2) un caso real donde
  discrepan y qué predice cada una; 3) "so a scientist tests ...: whatever
  happens, one idea is out".
- **2º encuentro**: `EXAMPLE, YOUR TURN`: el paso 1 igual; desde el paso 2,
  "Your turn: find a case where these two ideas DISAGREE, and TEST it".
- **Después**: nada (queda la guía del ciclo 4 hasta grado 1).
- Contador `st.worked`. Código en el constructor de `EncounterScene`.

**Prueba:** tres encuentros seguidos de un jugador nuevo: el 1º muestra el
ejemplo completo (p. ej. "green seed 2: the first says NO, the second says
EATS"), el 2º la versión desvanecida y el 3º nada. Se ve en el diálogo del encuentro.

---

## Ciclo 8. Retroalimentación que mira hacia adelante

**Paper:** Hattie & Timperley (2007). *The Power of Feedback.* Review of
Educational Research 77(1). (Y el metaanálisis de Wisniewski, Zierer & Hattie
2020, que lo confirma: la retroalimentación más informativa rinde más.)

**Qué dice:** la retroalimentación eficaz responde a tres preguntas: **¿adónde
voy?** (feed-up), **¿cómo voy?** (feed-back) y **¿qué sigue?** (feed-forward).
Funciona en cuatro niveles: tarea, proceso, autorregulación y persona. Los
niveles de proceso y autorregulación son los más potentes; el elogio a la
persona ("¡qué listo!") casi no ayuda.

**Análisis:** el juego ya decía bien *cómo fue* ("REJECTED... counterexample")
y el ciclo 1 añadió elogio de proceso. Pero al **rechazar** un paper o
**refutar** una idea no decía **qué hacer ahora**, que es justo cuando el
jugador está más perdido. Además, el rechazo no conectaba el resultado con el
proceso concreto del jugador (cuántos tests, cuántos arriesgados).

**Implementado:**
- **Rechazo en peer review** (`publishNotes` en `src/scenes/menu.js`):
  - "HOW IT WENT: 4 confirmations (1 risky) on 2 individuals supported it, but
    none of them tried a case like this one."
  - "NEXT STEP: the counterexample is now in your notes. Find an idea that fits
    ALL your notes, and test it where it differs from your old idea before you
    claim again."
- **Refutación en el encuentro**: se añade "NEXT STEP: pick an idea that also
  fits this new case (check your notes), then test where it differs from the
  one that just failed."
- Todo es de nivel proceso/autorregulación; nada sobre la persona. Nada puntúa.

**Prueba:** forcé una afirmación equivocada (4 confirmaciones, 1 arriesgada, 2
individuos) y fui a la estación: el rechazo muestra el contraejemplo, el
balance con los números del jugador y el siguiente paso.

---

## Ciclo 9. Adivina antes de la lección (pretesting)

**Paper:** Richland, Kornell & Kao (2009). *The pretesting effect: Do
unsuccessful retrieval attempts enhance learning?* Journal of Experimental
Psychology: Applied 15(3). (Relacionado: Kornell, Hays & Bjork 2009; y la
"falla productiva" de Kapur.)

**Qué dice:** en 5 experimentos con un texto de ciencia (la visión), quienes
respondieron preguntas **antes** de leer recordaron mejor que quienes usaron
ese tiempo en estudiar más, **incluso en las preguntas que fallaron** en el
pretest. Un intento fallido prepara la mente para la respuesta.

**Análisis:** las lecciones de la maestra Amara iban: explicación → pregunta.
Darle la vuelta es barato y aprovecha la misma pregunta. Riesgo: que el jugador
sienta que lo evalúan antes de enseñarle; se mitiga diciendo explícitamente que
equivocarse está bien y que no puntúa (las lecciones solo se registran).

**Implementado** (`teach()` en `src/scenes/library.js`):
- Lección nueva: "Before I explain..., take a guess at this question. Do not
  worry about getting it wrong: a guess gets your brain ready to learn."
- Pregunta con el encabezado `TAKE A GUESS FIRST (ANY ANSWER IS FINE)`.
- "You guessed: ... Hold on to that guess while I explain." → la lección →
  "Now, with all that: what is your answer? Change it or keep it."
- Si cambió de una respuesta equivocada a la correcta: "you changed your mind
  with the evidence. That is exactly what scientists do."
- Los repasos espaciados (ciclo 3) no cambian.
- Arreglado de paso: "on the the scientific method shelf".

**Prueba:** lección "An idea that fits ALL your notes": adiviné mal, leí la
lección, respondí bien; salió el mensaje de cambio de opinión y `done` quedó
con `ok: 1, box: 0`.

---

## Ciclo 10. Control de variables, con pregunta de sondeo

**Paper:** Chen & Klahr (1999). *All other things being equal: Acquisition and
transfer of the control of variables strategy.* Child Development 70(5).

**Qué dice:** los niños de 7 a 10 años rara vez descubren solos la estrategia
de **cambiar una sola cosa a la vez**. Lo que más ayudó fue la instrucción
explícita más **preguntas de sondeo** ("¿puedes saber con seguridad, con este
experimento, si X importa?"); el aprendizaje se transfirió a otras tareas
semanas después. Explorar solo, sin esa ayuda, apenas mejoró la estrategia.

**Análisis:** el juego mide el control de variables (observable `test_cov` del
ECD) pero nunca **dice nada** al jugador: el hábito solo se elogia cuando ya
existe (ciclo 1). Falta el sondeo en el momento justo: cuando cambió varias
cosas a la vez **y** el resultado cambió, que es cuando la confusión es real.

**Bug encontrado al implementarlo:** el código del ECD buscaba las variables
con claves fijas (`n`, `c`, `f`), pero cada disciplina usa otras (`s`, `b`,
`d`...). Resultado: en Física solo contaba el color, y en "hunt" de Biología o
en "feed" de Física con brillo no contaba nada. Ahora las variables salen de
las filas del propio test (`B.rows`), que es lo que el jugador ve y controla.
Esto **corrige el observable** `test_cov` en todas las disciplinas.

**Implementado** (`scoreTest()` y `doTest()` en `src/scenes/encounter.js`):
- Si desde el último test cambiaron 2 o más variables y el resultado cambió:
  "THINK: since your last test you changed prey size and distance at once, and
  the result changed. Can you tell for sure WHICH change did it? Change one
  thing at a time and the answer is clear."
- Se desvanece: máximo 3 veces por partida, y solo hasta grado 2.
- No puntúa (el observable `test_cov` ya existía).

**Prueba:** encuentros en Biología (hunt: prey size + distance), Física,
Química y Matemáticas. Aparece solo en las conductas con varias variables y con
los nombres correctos de cada disciplina.

---

## Ciclo 11. ¿Qué tan seguro estás? (calibración)

**Paper:** Dunlosky & Rawson (2012). *Overconfidence produces underachievement:
Inaccurate self-evaluations undermine students' learning and retention.*
Learning and Instruction 22. (Leídos resumen y citas secundarias.)

**Qué dice:** los estudiantes que sobreestiman lo que saben dejan de estudiar
antes de tiempo y rinden y retienen menos. Juzgar bien el propio aprendizaje es
una habilidad que se puede entrenar con retroalimentación sobre la precisión del
juicio.

**Análisis:** en el juego, el equivalente a "dejar de estudiar" es reclamar una
regla antes de tiempo. El peer review ya da el veredicto, pero no se compara con
lo que el jugador creía. Pedir la confianza **antes** del veredicto y contrastarla
después entrena la calibración, sin puntuar.

**Implementado:**
- En la estación, PUBLISH abre `BEFORE THE REVIEW: HOW SURE ARE YOU?` (NOT SURE /
  FAIRLY SURE / VERY SURE) para una afirmación pendiente (`askConfidence` en
  `src/scenes/menu.js`, llamado desde `interior.js`).
- El veredicto añade una línea de calibración: aceptado sin estar seguro → "your
  evidence was stronger than you thought"; rechazado estando muy seguro →
  "Confidence is not evidence: ask which rival idea have I NOT tested?"; etc.
- Solo se registra en el log. Una sola pregunta por visita.

**Prueba:** afirmación equivocada con VERY SURE → mensaje de sobreconfianza;
afirmación correcta con NOT SURE → "stronger than you thought".

---

## Ciclo 12. Casos contrastados

**Paper:** Schwartz & Bransford (1998). *A Time for Telling.* Cognition and
Instruction 16(4). (Leídos resúmenes; el PDF está en wright.edu.)

**Qué dice:** analizar **casos contrastados** (pares que difieren en un rasgo
clave) ayuda a notar qué rasgos importan, como en el aprendizaje perceptual.
Eso crea un "momento para explicar": después, la explicación o la lectura se
aprovechan mucho más. Leer o escuchar la explicación sin haber contrastado
casos rindió menos.

**Análisis:** las notas del encuentro ya contienen pares así, pero el jugador
novato no los ve: lee una lista. Señalar el primer par "limpio" de cada puzzle
enseña a mirar las notas como un científico, y conecta con el ciclo 10 (una
variable a la vez): ahí se avisa del test confuso, aquí se muestra el
informativo. Cuidados:
- en linajes con variantes (`v > 0`) el cambio podría deberse a una variante:
  no se señala;
- en el cortejo (`court`) el rival cambia fuera de las filas del test, así que
  ningún par difiere en una sola cosa: se excluye (lo detecté en la prueba).

**Implementado** (`contrast(o)` en `src/scenes/encounter.js`, llamado en
`observe`): "CONTRAST: "brown nectar 5 -> EATS" and "brown beetle 5 -> NO"
differ ONLY in food, and the result changed. So food matters here. Does your
idea say why?". Una vez por conducta, máximo 4 por partida, solo hasta grado 2.
No puntúa.

**Prueba:** cuatro especies. Aparece en "feed" de Biología con el par correcto.
No aparece en las conductas de una sola variable ni en el cortejo (antes de
excluirlo, mostraba pares falsos).

---

## Ciclo 13. Metas cercanas que elige el jugador

**Papers:** Zimmerman & Kitsantas (1997). *Developmental phases in
self-regulation: Shifting from process goals to outcome goals.* Journal of
Educational Psychology 89(1). Y Bandura & Schunk (1981). *Cultivating
competence, self-efficacy, and intrinsic interest through proximal
self-motivation.* JPSP 41(3). (Trabajos clásicos; no releí el texto completo
en esta sesión.)

**Qué dicen:** las metas **cercanas** (alcanzables pronto) producen más
progreso, más autoeficacia y más interés que las lejanas. Al aprender una
habilidad, rinden más las metas de **proceso** ("cómo lo hago") que las de
resultado; cuando el proceso se automatiza, conviene **pasar** a metas de
resultado. Registrar uno mismo el progreso potencia el efecto.

**Análisis:** el juego tiene metas lejanas y externas (misiones del tablón,
títulos), pero ninguna meta de proceso que el jugador **elija** y vea avanzar.
Los hábitos ya se detectan (ciclo 1: novel, cov, risky, revise), así que la
medición está hecha; faltaba convertirla en una meta propia.

**Implementado:**
- `src/gen/goals.js`: metas de proceso y una de resultado (paper aceptado), que
  se desbloquea al cumplir 2 de proceso.
- Opción **MY GOAL** en el menú de Amara (`chooseGoal` en `library.js`):
  eliges, ves tu progreso o la cambias. "You pick it; I will not grade it."
- En el encuentro, cada avance añade "YOUR GOAL: 4 new cases (2/4)" y al final
  "GOAL MET: ... You set it and you did it." (`habit()` → `goalTick`).
- Paper aceptado en la estación cuenta para la meta de resultado (`menu.js`).
- Solo se registra en el log; no entra en el ECD ni en los títulos.

**Prueba:** elegí "4 new cases" con Amara; en un encuentro, 8 tests mostraron
1/4, 2/4, 3/4 y GOAL MET. Con 2 metas cumplidas aparece "Get a paper
accepted", y aceptar un paper la completa.

---

## Ciclo 14. Auditoría de carga: ¿demasiados mensajes?

**Paper:** Mayer (2009). *Multimedia Learning* (2.ª ed.), principio de
**coherencia**: se aprende mejor cuando se quita el material que no hace falta
(y Sweller, teoría de la carga cognitiva: la memoria de trabajo es limitada).
(Principio conocido; no leí un texto nuevo en esta sesión.)

**Por qué ahora:** los ciclos 6, 7, 8, 10, 12 y 13 añadieron mensajes al
encuentro. Cada uno se justifica solo, pero juntos podían saturar. Antes de
añadir más, había que medir.

**Medición:** autopiloto, 6 encuentros, partida nueva. El autopiloto registra
cada texto dos veces; corregido eso, unas 10 líneas de ayuda v4 en 6 encuentros
(~1,6 por encuentro), frente a ~80 líneas totales. Carga aceptable, y la mayoría
de ayudas se desvanecen solas (ejemplo resuelto: 2 encuentros; THINK: 3 veces;
CONTRAST: 4 veces; guía: hasta grado 1).

**Problema encontrado:** al predecir algo distinto de lo que dice tu propia
idea, salían dos mensajes seguidos ("Careful..." y "SURPRISE!..."). La sorpresa
ahí no tiene sentido: el error es de lectura de tu idea, no de expectativa.

**Implementado:** un solo mensaje. "Careful" tiene prioridad; "SURPRISE" solo
si tu predicción sí era la de tu idea y el mundo la rompió (`doTest` en
`encounter.js`).

**Prueba:** forzando predicciones distintas de la idea, cada test muestra
exactamente un mensaje de predicción. El autopiloto corrió sin errores.

**Para el futuro:** si se añaden más ayudas al encuentro, repetir esta medición
y mantener ~2 o menos por encuentro.

---

## Desde el ciclo 15: los puzzles mismos

El usuario pidió centrar las mejoras en los **puzzles** y en que sean más
representativos de cada ciencia, leyendo papers del contenido. Cada puzzle ya
se apoya en un concepto real (ver `docs/puzles-por-disciplina.md`). El criterio
ahora: buscar qué idea **central** del campo falta en cada puzzle, y qué
**concepción errónea documentada** podría aparecer como hipótesis rival
(`wrongRule`), de modo que razonar como experto ayude a descartarla.

## Ciclo 15. Física: flotar depende de la densidad, no del peso

**Paper:** Smith, Carey & Wiser (1985). *On differentiation: A case study of
the development of the concepts of size, weight, and density.* Cognition 21.

**Qué dice:** siguieron a 78 niños de 3 a 9 años. En los pequeños, el
concepto de peso es "lo que se siente pesado" y la densidad no existe; solo
hacia los 8-9 años peso y densidad se separan. De ahí viene la idea, muy
estudiada después, de que "lo pesado se hunde".

**Análisis:** el puzzle FLOTAR tenía una sola variable (la densidad del
líquido), así que la confusión peso/densidad nunca podía aparecer ni
refutarse. Para que la densidad sea una **razón** entre dos cosas hace falta
cambiar la masa del cuerpo sin cambiar su volumen.

**Implementado** (`src/disciplines/physics.js`, `habitat.pv = 3`):
- Nueva fila **PEBBLES** (0-3 piedras en su bolsa). Cada piedra sube la
  densidad del cuerpo 0,04 g/mL: flota si el líquido ≥ cuerpo + piedras.
- Rivales erróneos nuevos: **"heavy things sink, whatever the liquid"** (solo
  importa la carga) y **"the pebbles change nothing"** (solo importa el
  líquido). La prueba arriesgada: mucha carga en salmuera densa, o poca carga
  en agua dulce.
- La narración y el dibujo muestran las piedras.
- Las notas abiertas de flotar de partidas anteriores se reinician (por `pv`);
  los resultados publicados se conservan.
- Arreglado de paso: bajo el tanque se veía "DENSITY 9" (índice crudo); ahora
  usa el formato de la fila ("DENSITY 1.16") en todos los puzzles de hábitat.

**Prueba:** 8 especies de física con hábitat. En 160 conjuntos de candidatas
aparecieron los rivales "heavy things sink" (74), "pebbles change nothing"
(60) y el antiguo "denser liquid pulls it down" (26), siempre coherentes con
las notas. En un encuentro, la fila PEBBLES y el dibujo funcionan.

---

## Ciclo 16. Biología: la dieta óptima

**Paper:** Krebs, Erichsen, Webber & Charnov (1977). *Optimal prey selection in
the great tit (Parus major).* Animal Behaviour 25(1).

**Qué dice:** cinco carboneros cautivos elegían entre presas rentables y poco
rentables que pasaban en una cinta. Cuando ambas eran raras, comían las dos.
Cuando las presas rentables se volvían frecuentes, **ignoraban las poco
rentables, sin importar lo frecuentes que fueran ellas**, tal como predice el
modelo de dieta óptima (la transición fue gradual, no de golpe: los pájaros
dedicaban tiempo a muestrear).

**Análisis:** el puzzle CAZAR ya usaba forrajeo óptimo (tamaño × k ≥
distancia), pero le faltaba la predicción más característica del campo: la
decisión sobre una presa depende de **qué otras presas hay**. Además, una de
las reglas verdaderas era "persigue presas de tamaño ≥ n, por lejos que estén",
que contradice el costo de la persecución: un biólogo la descartaría.

**Implementado** (`src/disciplines/biology.js`, `hunt.pv = 3`):
- Nueva fila **BIG PREY AROUND** (FEW / MANY); se ve en la narración y en el
  dibujo (presas grandes al fondo).
- Nueva regla **diet**: persigue si vale la carrera y, cuando hay MANY presas
  grandes, ignora las menores que s. Es la regla más frecuente desde el nivel 1.
- "Bigger is always better, however far" pasa a **rival errónea**, junto con
  "hunts only when big prey are MANY" (confundir abundancia con decisión).
- En las reglas que no dependen de la abundancia, la nueva variable es
  irrelevante: descubrirlo también es razonamiento científico (y el sondeo del
  ciclo 10 ayuda).

**Prueba:** 10 especies de biología con caza: reglas verdaderas diet (6), near
(3), ratio (1). En 200 conjuntos de candidatas aparecen las rivales "bigger is
better" (95) y "only when plentiful" (51), siempre coherentes con las notas.
El encuentro muestra las tres filas y el dibujo.

---

## Ciclo 17. Química: el reactivo limitante, con dos reactivos

**Paper:** Gauchon & Méheut (2007). *Learning about stoichiometry: from
students' preconceptions to the concept of limiting reactant.* Chemistry
Education Research and Practice 8(4). (Leído el resumen; más el material de la
RSC para 14-16 años sobre el error "el reactivo en menor cantidad es el
limitante".)

**Qué dice:** en alumnos de 15-16 años conviven dos concepciones opuestas:
"**ambos reactivos se consumen por completo**, sean cuales sean las
proporciones" (más fuerte si están en el mismo estado físico) y "**solo uno de
los reactivos se transforma**" (un agente activo y un objeto pasivo). La
enseñanza movió sobre todo a quienes no respondían hacia la respuesta correcta,
pero cambió poco las respuestas equivocadas. Otro error frecuente: creer que el
limitante es el que hay en menor cantidad, sin mirar la proporción.

**Análisis:** el puzzle ELABORAR tenía una sola variable (gotas de ácido) y el
límite fijo escondido en la regla: el "reactivo limitante" no se podía
manipular, así que era una meseta numérica más que una idea química. Y química
era la única disciplina sin rivales erróneas (`wrongRule`).

**Implementado** (`src/disciplines/chemistry.js`, `hunt.pv = 3`):
- Nueva fila **CHALK SCOOPS** (1-3). Burbujas = mín(gotas / m, q × cucharadas):
  la tiza se agota y entonces más ácido no da más gas (como CaCO3 + 2 HCl → CO2).
- Reglas verdaderas: `react` y, desde el nivel 1, `excess` (las primeras gotas
  se neutralizan).
- Rivales erróneas (las concepciones del paper):
  - "more acid always makes more gas" (solo importa uno de los reactivos);
  - "acid and chalk all turn into gas" (ambos se consumen sin importar la
    proporción);
  - "whatever you add less of runs out" (limitante = menor cantidad).
- La narración nombra la tiza y las notas la muestran ("8 drops, 1 chalk").

**Prueba:** 10 especies de química con este puzzle: en 200 conjuntos de
candidatas aparecen las tres rivales, siempre coherentes con las notas. En el
encuentro, 8 gotas con 1 cucharada dan solo 2 burbujas.

---

## Ciclo 18. Matemáticas: la ilusión de linealidad

**Paper:** Van Dooren, De Bock, Janssens & Verschaffel (2008). *The Linear
Imperative: An Inventory and Conceptual Analysis of Students' Overuse of
Linearity.* Journal for Research in Mathematics Education 39(3). (Leído el
resumen y trabajos del mismo grupo en las actas de PME 28 y 29.)

**Qué dice:** los estudiantes aplican modelos lineales o proporcionales donde
no corresponden: suponen linealidad en situaciones que no lo son, o una
relación proporcional donde es afín ("el doble de días, el doble de piedras").
Es muy persistente; entre las causas, cómo se enseña la proporcionalidad y la
simplicidad intuitiva de lo lineal.

**Análisis:** el puzzle APILAR (sucesiones) tiene patrones lineales y no
lineales, pero las hipótesis rivales salían al azar, no de este error típico.
Lo que hace un matemático ante una sucesión es mirar las **diferencias**: si
la diferencia es constante, es lineal; si crece, no.

**Implementado:**
- `wrongRule` en `src/disciplines/math.js`: una rival **proporcional** (m
  piedras por día) o **lineal** que pasa por las notas. Solo aparece cuando el
  patrón real no es lineal, que es justo la trampa.
- Nuevo gancho general `refuteTip(sp, hyp, obs)` en los puzzles: al refutar,
  el puzzle puede añadir una estrategia de su propio campo (`encounter.js`).
- En APILAR, al refutar una idea lineal: "TIP: put your notes in day order and
  look at how much the tower GROWS each day. If the growth itself grows, the
  pattern is not a straight line (think squares, triangles or doubling)."
- No cambia las reglas verdaderas ni las partidas guardadas.

**Prueba:** 12 especies de matemáticas con APILAR: en las de patrón aritmético
no aparece rival lineal; en las de cuadrados, triangulares, potencias y
Fibonacci sí ("day 5 → 10, day 1 → 2 ⇒ Proportional: 2 stones per day"). En un
encuentro, la idea proporcional se refutó en el día 7 (50 piedras, n² + 1) y
salió el TIP antes del NEXT STEP.

---

## Ciclo 19. Un tipo de puzzle nuevo: varias causas a la vez

**Paper:** Kuhn, D. (2007). *Reasoning about multiple variables: Control of
variables is not the only challenge.* Science Education 91(5). Y Kuhn, Iordanou,
Pease & Wirkala (2008), *Beyond control of variables*.

**Idea:** controlar variables no basta. Aun quienes diseñan experimentos justos
fallan al decir qué factores importan cuando hay varios, y al COMBINAR sus
efectos para predecir. Kuhn propone enseñar un modelo explícito: varios efectos
que se suman.

**Encaje:** todos los puzzles del juego tenían una sola respuesta sí/no, un
número o una banda. Ninguno pedía integrar varias causas. Es un tipo de puzzle
nuevo, central en ciencia. (El PDF del paper no cargó, servidor caído; uso el
resumen y las citas de trabajos que lo describen.)

**Implementación:** `src/disciplines/factors.js`. Cada disciplina tiene 3 o 4
interruptores ON/OFF y un número de resultado. Algunos factores suman, otros no
hacen nada y, en niveles altos, dos factores interactúan (un bono extra). Cada
campo usa un caso clásico y su mito: el péndulo (la carga no cambia el
período), la velocidad de reacción (el color del frasco no importa), el
crecimiento de un polluelo (cantarle no lo hace crecer). Las rivales "erróneas"
hacen que el mito importe. Aparece en especies animales: siempre desde la
generación 1, y en la mitad de las de generación 0 (sorteo aparte, así los
puzzles que ya tenía una especie no cambian).

**Prueba:** las 4 disciplinas generan 16 a 38 reglas distintas. En un encuentro
de física: notas, CONTRASTE automático ("rope matters here"), y la rival "HEAVY
adds 1 tick" (mito) entre los candidatos. Pantalla de prueba con 3 filas.

---

## Ciclo 20. Un tipo de puzzle nuevo: comparar dos lados

**Papers:** Siegler, R. S. (1976). *Three aspects of cognitive development.*
Cognitive Psychology 8. Noelting, G. (1980). La tarea del jugo de naranja
(razonamiento proporcional). Milinski (1979), distribución libre ideal en
espinosos.

**Idea:** frente a una balanza, los niños siguen reglas: Regla I (solo el
peso), Regla II (la distancia solo si los pesos empatan), Regla III (adivinar si
chocan) y Regla IV (peso × distancia). Solo los problemas EN CONFLICTO (más peso
de un lado, más distancia del otro) distinguen las reglas. Con proporciones,
muchos usan la diferencia (jugo menos agua) en vez de la razón.

**Implementación:** `src/disciplines/balance.js`. La criatura mira dos lados y
elige uno o dice "igual". El jugador ajusta 4 valores. La ciencia es la misma
para toda la especie; lo que varía es qué tan fina es la diferencia que nota.
Las rivales son las reglas I y II de Siegler, la aditiva y "solo el segundo
factor". Si refutas una, el TIP propio del campo sugiere un caso en conflicto.

**Prueba:** en 256 casos posibles, la regla verdadera difiere de "solo el peso"
en 92, de la Regla II en 44 y de la aditiva en 20 (por eso la aditiva es la
más difícil de descartar, como en los estudios). En un encuentro: la idea "solo
la distancia" se confirmó en un caso y se refutó en otro (4 pesos a 2 pasos vs 1
a 4), con el TIP de conflicto.

---

## Ciclo 21. Un tipo de puzzle nuevo: la tecla misteriosa

**Paper:** Klahr, D. & Dunbar, K. (1988). *Dual space search during scientific
reasoning.* Cognitive Science 12(1), 1-48.

**Idea:** a adultos se les dio un robot programable con una tecla desconocida,
RPT n. Casi todos empezaron con "repite el programa n veces"; la verdad era
"repite los últimos n pasos". Descubrir exige buscar en dos espacios: el de
HIPÓTESIS (recordar o inventar ideas) y el de EXPERIMENTOS (correr programas y
generalizar). Los "teóricos" y los "experimentadores" llegaban por caminos
distintos.

**Encaje:** ningún puzzle del juego tenía una salida que fuera una SECUENCIA, ni
un "aparato" cuyo mecanismo descubrir. Es un tipo nuevo, cercano al
descubrimiento de mecanismos.

**Implementación:** `src/disciplines/repeat.js`. El jugador elige el largo de la
secuencia (1-4) y el número del REPEAT (1-4). Cuatro reglas posibles; las
especies de generación 0 solo usan las dos más simples. Si se refuta una idea,
el TIP pide probar n menor y mayor que el largo. La nota muestra el resultado
en código compacto ("CTBBBB"); los textos, en palabras ("chirp trill buzz…").

**Prueba:** en un encuentro de biología, la idea "los últimos n pasos" se
refutó con 1 frase y REPEAT 2 (salió "chirp chirp chirp": la verdad era "el
último paso n veces"), con TIP y NEXT STEP. Pantalla de prueba con 2 filas, sin
CONTRASTE engañoso.

---

## Ciclo 22. Física: circuitos vivos

**Papers:** McDermott, L. C. & Shaffer, P. S. (1992). *Research as a guide for
curriculum development: An example from introductory electricity. Part I.* Am.
J. Phys. 60. Shipstone, D. (1984), modelos de corriente de los estudiantes.

**Idea:** la dificultad más persistente en circuitos es pensar la pila como
fuente de CORRIENTE constante; de ahí que dos ampolletas en paralelo "deban"
brillar menos. También el modelo de "reparto": cada ampolleta toma una parte
igual.

**Implementación:** `src/disciplines/circuits.js`, solo en especies de física.
Brillo de una ampolleta = 9·c²·((1+r)/(s+r·p))², escalado a 9 con una ampolleta
y una celda. Con pila ideal (r = 0), las filas en paralelo no se atenúan; con
resistencia interna (r = 1 o 2, especies avanzadas), se atenúan un poco. Las
rivales "corriente fija" (9c²/p²) y "reparto" (9c²/(s·p)) difieren de la verdad
en 12 de 18 montajes.

**Prueba:** en un encuentro, la idea "corriente fija" predijo brillo 1 con 3
filas; la criatura brilló 9: REFUTADA, con el TIP "una pila mantiene su empuje
(voltaje), no su corriente".

---

## Ciclo 23. Biología: cruzas y herencia

**Papers:** Mendel (1866). Lewis, J. & Wood-Robinson, C. (2000). *Genes,
chromosomes, cell division and inheritance: do students see any relationship?*
IJSE 22. Además, estudios con adultos que encuentran la idea de que las crías
"salen a la madre".

**Idea:** muchas personas piensan la herencia como MEZCLA (las crías quedan
entre medio de sus padres) o como parecido directo a un progenitor. La cruza de
dos híbridos (3:1) es lo que Mendel usó para mostrar que las copias no se
mezclan.

**Implementación:** `src/disciplines/genetics.js`, solo en especies de
biología. Tres líneas (AA, Aa, aa) que el jugador no ve como genotipos; 4 crías
por cruza, exactamente los 4 casos del cuadro de Punnett. Tres reglas
verdaderas posibles y dos rivales de estudiantes. El dibujo muestra la LÍNEA
(la mixta, mitad y mitad), no el aspecto, para no regalar la dominancia.

**Prueba:** con notas OSCURA×OSCURA, PÁLIDA×PÁLIDA y OSCURA×MIXTA, en 40 de 40
conjuntos de candidatas aparece una rival de estudiante. Con "domina lo oscuro",
MIXTA×MIXTA da "3 dark, 1 pale"; "salen a la madre" predice 4 iguales.

---

## Ciclo 24. Química: el estanque en equilibrio

**Paper:** Hackling, M. W. & Garnett, P. J. (1985). *Misconceptions of chemical
equilibrium.* European Journal of Science Education 7, 205-214. (Leí resúmenes
de RSC Education y de una réplica en Maldivas, no el texto completo.)

**Idea:** los estudiantes tratan cada sustancia por separado en vez de ver el
balance entre ellas, creen que un cambio acelera la reacción favorecida y frena
la otra, y no ven que la temperatura cambia el balance mismo.

**Implementación:** `src/disciplines/equilibrium.js`, solo en especies de
química. Los empujes se suman: +A adelante, +B atrás, calor hacia el lado que
absorbe calor (distinto según la especie), con un tope de "fuertemente". 12
montajes posibles. Las notas usan flechas (>, >>, <, <<, =).

**Prueba:** la rival "agregar A o B la hace avanzar" predijo "no se desplaza"
al agregar B y enfriar; el estanque se desplazó fuertemente HACIA ATRÁS:
REFUTADA, con el TIP "prueba cada cambio por separado".

---

## Ciclo 25. Matemáticas: contar chances

**Paper:** Lecoutre, M.-P. (1992). *Cognitive models and problem spaces in
"purely random" situations.* Educational Studies in Mathematics 23. Y la
revisión de Gauvrit & Morsanyi (2014) sobre el sesgo de equiprobabilidad.

**Idea:** más de 1000 estudiantes, con o sin formación en probabilidad,
pensaron que los resultados al azar son igual de probables "por naturaleza".
Con dos dados, 11 sale de dos formas (5+6, 6+5) y 12 de una.

**Implementación:** `src/disciplines/chance.js`, solo en especies de
matemáticas. La criatura cuenta todas las formas (con orden). Con un dado se
descubre el número de caras; con dos o tres, si cuenta el orden. 33 preguntas
posibles.

**Prueba:** con dos dados de 6 caras: total 2 → 1, 7 → 6, 11 → 2, 12 → 1. La
rival "una sola forma" predijo 1 para el total 3 con dos dados; la criatura
halló 2: REFUTADA, con el TIP de contar los totales del medio.

---

## Ciclo 26. La ética de la investigación entra al modelo ECD

**Papers:**
- Saunders, K. J. & Rennie, L. J. (2013). *A pedagogical model for ethical
  inquiry into socioscientific issues in science.* Research in Science
  Education 43. Un modelo por etapas para docentes de secundaria; propone el
  pluralismo (perspectivas culturales, religiosas, de género) como marco ético
  adicional.
- Reiss, M. J. (1999). *Teaching ethics in science.* Studies in Science
  Education 34. El debate: la ciencia pregunta cómo es el mundo, la ética cómo
  debería ser; por eso hay que darles marcos a los estudiantes.
- Zeidler, Sadler, Simmons & Howes (2005), *Beyond STS*; Sadler (2004),
  sensibilidad moral en temas sociocientíficos.
- Russell & Burch (1959): las 3R (reemplazar, reducir, refinar) para la
  investigación con animales; el JRC europeo tiene material para llevarlas a la
  secundaria.
- Curso INTEGRITY para secundaria (H2020): 9 módulos de integridad científica
  para los últimos años del colegio. Grinnell et al. (2017, PLOS ONE): en
  ferias de ciencia escolares ya aparecen datos inventados; conviene enseñar
  integridad antes de la universidad.

(Leí resúmenes y registros, no los textos completos.)

**Idea para 12+:** la ética se enseña mejor con DILEMAS en contexto que con
reglas sueltas. Los dilemas deben pedir razones (daños, beneficios,
alternativas, personas afectadas) y respetar distintos puntos de vista. La
progresión va de "reglas que se obedecen" a "por qué existen", "sopesar y
buscar alternativas", "integrar la ética al diseño" y "considerar muchas
perspectivas".

**Implementación:**
- `model.js`: constructo ETH (Research ethics), con 5 observables:
  `eth_integrity` (b −0.6), `eth_credit` (−0.2), `eth_care` (0.2),
  `eth_safety` (0), `eth_society` (0.8). `prop_honest` ahora también pesa en
  ETH (0.6). La prueba de la biblioteca suma `diag_ETH`. No cuenta para los
  títulos de la carrera (que siguen midiendo la indagación).
- `paths.js`: la progresión de 8 niveles; aparece en la página Learning Paths.
- `surprises.js`: 8 dilemas de una sola vez: la nota que no encaja y las 20
  formas de mirar (matemáticas, honestidad); ¿de quién son los datos? (crédito);
  el estudio de estrés (biología, 3R); el sobrante de ácido (química,
  residuos); llevarlas a otro continente (biología, especies invasoras); el
  comprador secreto (física, doble uso); el bosque sagrado (consentimiento y
  pluralismo). Cada respuesta explica su razón.
- `items.js`: 6 dilemas para la prueba, uno por prueba.
- `knowledge.js`, `lessons.js`: el libro "Doing Science Right" y 4 lecciones.
- `validity.js`, `docs/ECD.md`: la refutación del argumento (reconocer una
  buena razón no es actuar éticamente) y la falta de revisión experta.

**Prueba:** el perfil muestra 9 constructos sin salirse de la pantalla. La prueba
de la biblioteca incluye un ítem ETH. El dilema del estudio de estrés salió en
escena y registró `eth_care`. Con 3 evidencias ETH el perfil pasa a "Proficient"
con incertidumbre alta, como corresponde.

---

## Ciclo 27. Ética al publicar: citar y reportar

**Fuentes:** el curso INTEGRITY para secundaria (módulos de plagio, crédito y
reporte honesto) y Grinnell et al. (2017), que encontró datos inventados ya en
ferias de ciencia escolares.

**Idea:** el modelo ECD pide evidencia de DESEMPEÑO, no solo de respuestas a
preguntas. Publicar es donde un científico decide citar a otros y mostrar lo
que no encaja.

**Implementación:** `askReporting` en `menu.js`, entre "¿qué tan seguro estás?"
y la revisión. Una vez por afirmación:
- si alguna nota vino de un paper de la biblioteca: CITE THEM / LEAVE IT OUT
  (`eth_credit`). Si no citas, un revisor reconoce las notas: plagio.
- si alguna nota propia no encaja con la idea (pasa en linajes lejanos con
  variantes): REPORT THEM / LEAVE THEM OUT (`eth_integrity`).

**Prueba:** con una afirmación que usaba notas de "Bello et al. (vol 1)" y una
nota que no encajaba, salieron las dos preguntas. CITAR registró `eth_credit`
bueno; DEJAR FUERA registró `eth_integrity` malo, cada una con su razón.

---

## Ciclo 28. Una pregunta para pensar después de cada dilema

**Paper:** Saunders & Rennie (2013): la indagación ética es una conversación
entre perspectivas, guiada por el docente.

**Implementación:** a los 8 dilemas se les suma una última página "THINK ABOUT
IT" con una pregunta abierta (p. ej. "¿Pueden respetarse a la vez una mirada
sagrada y una científica de la misma criatura? ¿Cómo?"). No se puntúa; queda en
el registro de actividad que el docente puede exportar.

---

## Ciclo 29. Profesiones secretas

**Fuentes:**
- Shaffer (2006), *Epistemic frames for epistemic games*. Una profesión es una
  forma de conocer: habilidades, conocimiento, valores, identidad y una manera
  de justificar decisiones. Por eso cada iniciación pide una práctica, un
  razonamiento y un valor.
- Gee (2004), espacios de afinidad. Los jugadores aprenden compartiendo lo
  que saben en sitios fuera del juego. Por eso las pistas viven en
  `guilds.html`, una libreta de rumores sin enlace desde el juego.
- Contenido de los puzzles: Dolbear (1897), el canto de grillos y la
  temperatura; Dodick & Orion (2003), la comprensión del tiempo geológico y la
  superposición; Snow (1855), el cólera y el pozo; dosis por kg y ventana
  terapéutica; el crecimiento microbiano por duplicación (las clases de
  Vanderbilt muestran que a los estudiantes les sorprende la meseta).

**Diseño.** En la mitad de los pueblos (nunca el primero), una casa común
esconde un negocio de fachada. Solo el letrero del pueblo da una pista
("Known for its old garden shop.").

| Gremio | Fachada | Pista dentro | Prueba en terreno | Habilidad | Rama | Puzzle |
|---|---|---|---|---|---|---|
| Entomología | Garden shop | helecho con escarabajo | mirar en 5 árboles | caminar sobre árboles; insectos en la copa | INSECTS | `chirp`: cantos vs temperatura (lineal con umbral) |
| Geología | Stonemason | concha en una piedra | acertijo + golpear 3 rocas | estudiar toda roca: ígnea o sedimentaria; fósiles | FOSSILS | `strata`: edad vs profundidad, con hueco (discordancia) |
| Biología marina | Boathouse | carta náutica con círculo negro | bucear a +25 casillas de la costa | mar profundo | DEEP SEA LIFE | `glow`: brilla si llega poca luz (profundidad Y noche) |
| Veterinaria | Animal shelter | animal enfermo en canasto | diagnóstico + curar 2 en terreno | SALA: pacientes | PARASITES | `dose`: mg por kg con ventana segura |
| Medicina | Inn | libro de huéspedes | acertijo de John Snow | CLÍNICA: brotes en el pueblo | HUMAN PATHOGENS | `outbreak`: qué comparten los enfermos; hervir el agua |
| Microbiología | Bakery | masa madre que burbujea | muestras de pantano y mar con hisopo | muestras + MICROSCOPIO | MICROBES | `growth`: duplicación vs suma, límite de comida, frío |

Al final de cada iniciación hay un juramento: una pregunta ética del oficio
que registra evidencia ETH. Tras la iniciación, el negocio es la **base del
gremio**: PUBLICAR, CAMINO DEL GREMIO (la progresión de 6 niveles, según los
papers publicados de la rama), el servicio propio y el ÁRBOL DE LA VIDA. Las
notas de una rama oculta solo se publican en su gremio; la estación de campo
las rechaza con una pista ("Whoever taught you must know where to publish
them").

**Pruebas:**
- Los 6 puzzles generan reglas distintas y siempre incluyen un rival.
- Las 6 iniciaciones se completaron de punta a punta. En geología, la
  respuesta equivocada al acertijo no avanza.
- La estación de campo rechazó las notas de insectos y el gremio las aceptó:
  especie nueva descrita, 1 paper en la rama.
- La sala, la clínica y el microscopio abren encuentros con `dose`,
  `outbreak` y `growth`.
- El entomólogo puede caminar sobre árboles fuera de los pueblos.
- Autopiloto: 6 encuentros sin fricciones ni errores nuevos.

---

## Ciclo 30. Granjas temáticas y química real

**Problema (observado por el usuario):** las granjas no eran temáticas. Una
especie de química daba la misma clase de cosa que cualquier otra: una PARTE y
una ESENCIA con propiedades inventadas ("salty", "glowing").

**Cambio:** cada familia da además dos **materiales reales de su campo**,
elegidos por familia, en cada cosecha de granja, jardín o reserva:

| Campo | Materiales |
|---|---|
| Química | elementos: H, O, C, N, Na, Cl, Ca, S, Fe, Cu, K, Mg |
| Física | imán, lente, resorte, cristal de cuarzo, espejo, prisma |
| Matemática | números primos, Fibonacci, razón áurea, simetría, fractal, teselado, duplicación |
| Biología | leche, lana, semillas, grasa, polen |
| Gremios | insectos: miel, seda, cera, quitina. Fósiles (lecho fósil): hematita, calcita, pirita, malaquita, halita, ámbar. Mar profundo: luciferina. Parásitos y patógenos: germen debilitado. Microbios: levadura, bacterias lácticas, penicillium, fijadoras de nitrógeno |

**El BANCO** (nueva opción del BIOTECH LAB) combina materiales:
- **Elementos → compuestos**, con proporciones reales: 2 H + O → H2O;
  N + 3 H → NH3; Cu + S + 4 O → CuSO4...
- **Compuestos → reacciones más avanzadas**: neutralización (HCl + NaOH →
  NaCl + H2O), bicarbonato con ácido, ácido sobre tiza, fotosíntesis (6 CO2 +
  6 H2O → C6H12O6 + 6 O2), fermentación.
- **Minerales de geología → elementos**: fundir hematita con carbono, cobre a
  partir de malaquita, electrólisis de sal.
- **Objetos con sus propiedades reales**: pila de Volta (Cu, Fe y ácido),
  dínamo, telescopio, brújula, espectroscopio (revela las propiedades de las
  esencias), libro de claves con primos, regla de cálculo, jabón (cura la
  irritación), yogur, pan, penicilina (mata bacterias; no sirve contra virus),
  vacuna (previene la fiebre; no cura), fertilizante, sutura de seda, vela.

Las recetas cruzan campos a propósito: la pila necesita cobre (química) y
ácido; el pan necesita un microbio; la vacuna, un germen del gremio médico.

**Balancear:** la primera vez que haces un compuesto, eliges qué átomos
entran ("H + O", "2 H + O", "2 H + 2 O"). Si te equivocas, el juego explica la
conservación de los átomos (Lavoisier, 1789). Es enseñanza: solo se registra,
no se puntúa.

**Pruebas:**
- Un script verificó que las 22 reacciones químicas con fórmula están
  balanceadas.
- Una granja de química dio S y O.
- En el banco, la respuesta equivocada al balancear explica el error y la
  correcta crea H2O.
- Se probaron el telescopio, la vacuna, la dínamo, el fertilizante, el
  espectroscopio, el papel cuadriculado y el pan de abeja.
- Las especies extintas (fósiles) y las del mar profundo solo pueden ir a una
  reserva. Los microbios y gérmenes se cultivan en el laboratorio.

---

## Ciclo 31. Botánica, antropología y los humanos en el árbol de la vida

**Pedido:** dos gremios más, botánica y antropología. El antropólogo
desbloquea una versión del juego en la que la gente empieza a contarte su
historia. Durante el trabajo el usuario agregó dos ideas: "los humanos son
parte del árbol de la vida", y en vez de "criar" humanos, lo que se cultiva es
la comunidad, que puede dar favores, objetos y saber.

**Botánica (fachada: HERBOLARIO).**
- Pista: un libro de plantas prensadas con la última página en blanco.
- Acertijo: dos plantines, uno sin agua y otro sin luz. A cada uno le falta
  una cosa.
- Prueba de campo: mirar de cerca cuatro plantas.
- Juramento: las últimas tres orquídeas, ¿se venden, se arrancan o se dejan y
  se avisa?
- Una vez dentro, buscar en flores, helechos, cactus o matorrales a veces
  revela FLORA RARA, una rama nueva del árbol.
- Puzzle GROW: ley del mínimo de Liebig. La planta crece hasta donde lo
  permite el recurso más escaso. Las alternativas rivales son "los recursos se
  suman" y "solo importa la luz" (o "solo el agua").

**Antropología (fachada: CASA DE TÉ).**
- Pista: cuadernos de historias "leídas de vuelta a quien las contó".
- Acertijo: ¿por qué se lee la historia de vuelta? Para que la persona esté
  de acuerdo (consentimiento).
- Prueba de campo: escuchar a tres personas.
- Juramento: un bosque sagrado con una criatura rara. ¿Se publica dónde está?
  Primero se pregunta.
- **Historias de vida.** Desde el paso 2 de la iniciación, cualquier habitante
  (afuera o en su casa) cuenta su historia: nombre, edad y oficio, de dónde
  viene, un recuerdo, una tradición, una opinión. Cada persona tiene siempre
  la misma historia.
- **Consentimiento.** Al final se elige entre PEDIR PERMISO, ANOTARLA o SOLO
  ESCUCHAR. Anotar sin permiso hace que la persona se queje y la historia no
  se guarda (evidencia `eth_society`).
- **Saber local.** El 60 % de las historias trae saber sobre una criatura
  cercana. Suele ser correcto, y un 30 % viene "de otro lugar". En el campo
  aparece como una hipótesis marcada "[told by Nombre]". Si tu artículo se
  apoya en ese saber, el juego pregunta: ¿le das crédito? (`eth_credit`).
- **HUMANOS en el árbol de la vida.** Homo sapiens es una rama propia: una
  sola especie en todos los pueblos, dibujada como personas distintas. Se
  estudia en la ENCUESTA de la casa de té, con voluntarios. El puzzle MILK es
  sobre la persistencia de la lactasa: todos los niños digieren la leche, y
  los adultos solo si sus antepasados pastorearon animales lecheros durante
  miles de años. Las alternativas rivales son "todos", "solo los niños" y "es
  un hábito de haberla tomado de niño". Las personas nunca dejan "restos"
  y no se pueden criar.
- **Alianzas con comunidades**, el equivalente de una granja: con 2 historias
  guardadas en un pueblo, se puede formar una alianza (máximo 3). Cada 120
  pasos el pueblo comparte algo, en ciclo:
  - un FAVOR: pase de tren, cebo o hisopo;
  - un REGALO de lo que hace: pan, jabón, velas o yogur;
  - SABER: una carta con lo que alguien sabe de una criatura, que se vuelve
    una hipótesis nueva.
  
  Todo depende de la CONFIANZA: +1 por historia guardada con permiso, +2 por
  saber acreditado y −3 por saber usado sin crédito. Con confianza 0 el
  pueblo deja de compartir.

**Pruebas:**
- Iniciación completa de los dos gremios.
- Historias distintas por persona, y "anotar sin permiso" no guarda la
  historia.
- El saber local aparece como hipótesis "[told by Omar]", y la pregunta de
  crédito funciona.
- El encuentro con humanos muestra a un voluntario dibujado como persona.
- La alianza dio favor, regalo y carta en 360 pasos, y la confianza bajó a 0
  al usar saber sin crédito.
- Regresión con el autopiloto (semilla 5252): 6 encuentros, 0 fricción y sin
  errores.

---

## Ciclo 32. Computación: ver el código y escribirlo

**Pedido:** un gremio de computación. Sus miembros pueden leer el código
detrás del juego, como Neo ve la Matrix, y en algún momento de su progresión
escribir código. La iniciación debe parecerse a la de Neo.

**Derechos de autor:** la iniciación es un homenaje con elementos propios. No
usa nombres, diálogos ni escenas de la película. Toma tres ideas: un mensaje
que te habla por tu nombre, un "glitch" cuando el mundo se repite y una
elección sin vuelta atrás.

**Iniciación (fachada: TALLER DE REPARACIONES).**
1. La pista es una computadora vieja en el banco de trabajo. Se enciende sola
   y escribe: "<TU NOMBRE>. Has pasado todo este tiempo descubriendo las reglas
   de este mundo. ¿Te preguntaste quién las ESCRIBIÓ?"
2. Acertijo de programación: un robot ejecuta "REPETIR 3 VECES: avanzar, girar
   a la derecha". Termina un paso a la derecha de donde empezó.
3. Prueba de campo: caminar hasta ver un GLITCH. Una mariposa azul cruza
   delante de ti, y luego la MISMA mariposa cruza igual otra vez.
4. **La elección:** dos pastillas "de azúcar" (el encargado aclara que lo
   que importa es elegir, no la pastilla). La AZUL te manda a casa y todo queda
   como un taller cualquiera (puedes volver). La ROJA te deja ver de qué está
   hecho el mundo, y el taller se vuelve un instante lluvia de números verdes.
   A pedido del usuario se usa este guiño: la elección entre pastilla roja y
   azul es hoy un tropo cultural. No hay personajes ni diálogos de la
   película.
5. Juramento: encuentras una falla que da créditos infinitos. Lo correcto es
   avisar en privado a quien puede arreglarla (divulgación responsable,
   `eth_integrity`).

**Ver el código.**
- **Visión de código (tecla C):** el mapa se vuelve los números de sus
  casillas, con lluvia de código; tú eres "@" y la gente "NPC". Con A lees lo
  que dice el programa de una casilla: `world.tile(x, y)`, si es sólida, el
  bioma y la semilla del mundo.
- **TERMINAL (en la base):** abre los archivos fuente REALES del juego, línea
  por línea: el mundo, las especies, la genética, los puzzles, los encuentros,
  el modelo de evidencia, el azar y el propio visor.
- **LEER SU CÓDIGO (BOLSA, en un encuentro):** muestra la función del puzzle.
  La regla oculta es un dato y no aparece, así que leer el código enseña la
  forma de todas las reglas posibles sin resolver el puzzle.

**Vida digital** (rama nueva del árbol). Con la visión de código encendida
aparecen criaturas que son autómatas celulares; cada una se dibuja con su
propia regla. El puzzle CELL consiste en descubrir qué regla (de 256 posibles)
calcula la fila siguiente a partir de tres celdas. Se puede mantener en una
"granja de servidores".

**Escribir código (nivel 3: 3 artículos sobre vida digital).**
- En la base (SCRIPTS) o en un encuentro (BOLSA > SCRIPT) se abre un editor
  real y se escribe JavaScript con una API pequeña: `cases`, `ideas`
  (`idea.text`, `idea.predict(c)`), `test(c)` y `log(...)`.
- El script de ejemplo prueba solo los casos donde las ideas no coinciden, y
  descarta las que fallan: una búsqueda que enseña a elegir la prueba más
  informativa.
- Cada `test()` cuesta paciencia, igual que a mano, y cada bucle tiene un
  contador para que un bucle infinito se detenga sin congelar el juego.
- No es un sandbox de seguridad: es tu propio código en tu propio navegador.
  Las ejecuciones se registran, nunca se puntúan.

**Pruebas:**
- La iniciación funciona: la pista dice tu nombre, el glitch aparece a los 47
  pasos, con la pastilla azul no te unes y con la roja sí.
- Se probó la visión de código en pantalla y el lector con `src/world.js`.
- En un encuentro con vida digital, el script de ejemplo encontró la regla
  (Rule 150) en 2 pruebas, y `while (true) {}` se detuvo con un mensaje.
- El editor se ve bien.
- El autopiloto corrió sin fricción.



## Ciclo 33. Revisión lógica desde cero

Cuatro revisores independientes leyeron el código entero, cada uno en un área: el ciclo científico,
la economía, el mundo y los gremios, y la evaluación con las partidas guardadas. El informe completo
está en [revision-logica.md](revision-logica.md). En este ciclo se corrigió todo lo que encontraron.

**Lo más importante:**
- **Fallos por individuo.** Una variante es un individuo, no una nota. Antes cada nota contaba como
  un ensayo independiente, y repetir una prueba con el mismo animal variante acumulaba fallos. Ahora
  cuenta cuántos individuos fueron contra la idea, entre los individuos probados. Repetir con el
  mismo individuo no suma, y un individuo típico por ADN que falla refuta.
  - Simulación con la regla verdadera: antes se refutaba el 11–14 % de las veces, ahora el 1–2 %.
  - Las ideas falsas caen más que antes: el 52 % frente al 30 %, con variantes al 20 %.
- **Logros que no puntúan.** Trece observables que solo pueden salir bien (muestrear de nuevo, el
  hábitat, replicar, leer, explorar...) ahora son "logros": se registran, pero no mueven el nivel.
  Antes, 40 muestreos daban "Doctor".
- **El microbiólogo vuelve a nadar.** Frente al agua se elige entre MUESTRA, NADAR o QUEDARSE.
- **Pueblos por lugar.** Las historias, la confianza y las alianzas usan "nombre@coordenadas",
  porque los nombres de pueblo se repiten.
- **Saber local por especie.** El saber de los pueblos se asocia a la especie exacta, no a la familia.
- **Nombres de especie únicos.** Antes había 153 choques en la semilla 12345, ahora 0. Algunas
  especies de partidas antiguas cambian de nombre.

**Pruebas realizadas:**
- Todos los módulos cargan, y las páginas del atlas y de las progresiones no dan errores.
- Pruebas directas de cada arreglo:
  - nado y muestra;
  - variantes de MILK, CELL, genética y equilibrio;
  - los logros no mueven el nivel;
  - mascotas;
  - misión de replicar;
  - fallos repetidos;
  - TEST con pruebas gratis;
  - los scripts no puntúan y avisan de la refutación;
  - historias una vez por persona;
  - ADN de insecto secuenciado solo en su gremio.
- El autopiloto con la semilla 5252 jugó sin fricción.


## Ciclo 34. Amigos y el espíritu del pueblo

Idea del usuario: las comunidades no pueden ser mascotas, pero su espíritu puede acompañarte. Todo
lo que antes se llamaba "mascota" ahora se llama AMIGO (FRIEND). En la partida guardada se sigue
llamando `st.pet`, para que las partidas antiguas funcionen.

**El espíritu del pueblo:**
- **Cómo se consigue.** En COMMUNITIES (la casa de té), un pueblo aliado ofrece WALK WITH SPIRIT.
  Una anciana enciende una lámpara y la llama se vuelve una lucecita del color de ese pueblo.
- **Cuándo se va.**
  - Si la confianza del pueblo llega a cero, el espíritu vuelve a casa y deja un aviso.
  - Si terminas la alianza, también se va.
  - Puedes llamarlo de nuevo cuando quieras.
- **Su menú:** ESCUCHAR (recuerdos y tradiciones del pueblo), ENSEÑAR, ¿CÓMO ESTÁ? y DESPEDIRSE.
  No tiene comida ni juegos.
- **En los encuentros** no hace travesuras: a veces muestra un recuerdo de cómo alguien del pueblo
  observó a la criatura, y eso queda como una nota real.
- **En el mapa** flota, también sobre el agua. Cuando estás quieto se queda junto a tu hombro.

**Los autómatas celulares siguen pudiendo ser amigos** (idea del usuario). No comen cebo y tienen
sus propios textos: aparecen en tu computador de campo y vuelven "al código" al despedirse.

**Pruebas realizadas:**
- El camino completo funciona: casa de té, COMMUNITIES, pueblo, WALK WITH SPIRIT.
- Probé el menú del espíritu (con capturas) y su dibujo en el mapa.
- Probé las notas que deja en un encuentro, y que se va cuando la confianza llega a cero.
- Un amigo autómata funciona sin la opción de comer.


## Ciclo 35. Videos de los gremios y tres arreglos

**La grabadora** (`tools/record.js`, solo para desarrollo, como el autopiloto):
- Acelera el juego al doble y escribe subtítulos en español sobre la imagen.
- Graba el canvas a `.webm`, sin sonido. El servidor local lo guarda en `videos/`, que no se sube a git.
- Hay un recorrido (`R.tour(id)`) por gremio. Cada uno parte de una partida nueva y muestra cómo un jugador
  descubre y activa el gremio: el letrero del pueblo, la pista, el acertijo, la prueba de campo, el
  juramento y el poder nuevo.
- En los viajes el bot sale rápido de los encuentros del camino y prefiere rutas sin pasto alto.

**Tres arreglos, por lo que vio el usuario al jugar:**
- **Edificios de gremio.** Eran casas sin letrero, así que no se encontraban. Ahora muestran el nombre
  de su tienda (REPAIRS, TEAHOUSE, INN…), igual que MARKET o LIBRARY. El gremio sigue siendo secreto:
  el letrero dice solo la tienda.
- **Comportamientos.** Una especie podía tener hasta 8 y en cada encuentro se elegía uno al azar, así
  que algunos casi nunca salían. Ahora hay máximo 3 (2 en los linajes más jóvenes): alimentación más
  dos elegidos de forma fija por especie. En los encuentros, los que no has visto salen primero.
- **Visión de código.** Antes mostraba solo números. Ahora el mundo sigue visible, teñido de verde,
  con los números encima.
- **Mar profundo.** El mar se oscurece al alejarse de la costa, y desde las 25 casillas (donde los
  biólogos marinos buscan vida profunda) se ve claramente más oscuro.

**Videos grabados** (todos desde una partida nueva, a 2x): computación 3:25, antropología 4:03,
entomología 2:07, geología 2:16, botánica 2:33, medicina 1:30, microbiología 2:49, biología marina
3:07 y veterinaria 5:01. Revisé fotogramas de cada uno: subtítulos legibles, cada paso del gremio
cumplido y la criatura del gremio al final (en marina no aparece siempre: es al azar).

## Ciclo 36: cada gremio en su lugar, y los secretos del mapa

El usuario observó que algunos edificios de gremio no tenían sentido (entomología en una tienda de
jardín, medicina en una posada) y pidió lugares reales, más dos sistemas nuevos.

**Edificios.**
- **Hospital** (techo blanco con cruz roja, 5×4). Hay uno en el pueblo de origen, la capital, los
  pueblos de medicina y cerca del 45 % de los demás. Por dentro es grande (16×12) y la cámara se
  desplaza:
  - salas de camas con pacientes;
  - la recepción, donde la enfermera da TRATAMIENTO (10 cr; si no puedes pagar, te atiende igual) y
    la FARMACIA de medicinas para personas;
  - la oficina del médico, con el pizarrón de la sala (la pista del gremio).
  - Iniciarse aquí te hace ESTUDIANTE DE MEDICINA.
- **Museo**, con dos alas:
  - la SALA DE INSECTOS (entomología), con vitrinas y un cajón "ALIVE";
  - la SALA DE ROCAS (geología), con vitrinas nuevas de rocas y fósiles.
  - Cada ala tiene su propio encargado.
- **Cobertizo de botes** (biología marina). Ya no está dentro del pueblo: busca la orilla más cercana
  de la región, mirando al mar o con el mar al lado, fuera del anillo de árboles del pueblo.
  - Si un pueblo no tiene costa en su región, su gremio pasa a botánica.
  - Ejemplo: en la semilla 286, los cobertizos quedan a 22 y 25 casillas de sus pueblos.
- **Jardín** (botánica). Nuevo servicio PREPARAR TÉ: cada hoja (PART) de una planta da el té de su
  disciplina:
  - CALMA (Biología): más paciencia en el próximo encuentro;
  - CONCENTRACIÓN (Matemáticas): pruebas gratis;
  - CALOR (Física): cura el frío;
  - AMARGO (Química): cura el veneno.
- **Microbiología**: ahora está en la estación de campo, que tiene los microscopios. La pista es una
  placa de Petri.
- **Refugio de animales** (veterinaria). Hay uno en los pueblos de veterinaria, la capital y cerca del
  35 % de los demás. La enfermera veterinaria ofrece:
  - FARMACIA ANIMAL (medicinas solo para animales);
  - CURAR A MI AMIGO;
  - VISITA A LA GRANJA.
  - Curar a tu amigo o una granja empieza con un diagnóstico: eliges entre 3 enfermedades (es
    evidencia de `diagnose`). Si te equivocas, te explica qué síntoma no calza.
  - Tu amigo puede enfermar (1 en 1500 pasos) y no juega mientras esté enfermo.
  - Las granjas pueden enfermar (6 % por ciclo) y no producen hasta que las curen.
- El mercado ya no vende medicinas: las de personas están en el hospital y las de animales en el
  refugio.

**Secretos en el suelo** (`gen/secrets.js`, una nueva etapa del generador). Algunas casillas de suelo
común esconden algo y se encuentran mirándolas y apretando A:
- monedas, hisopos, cebo o lentes, en un 25 % de los chunks;
- restos humanos antiguos, en un 6 %.
- La visión de código los muestra parpadeando ("hidden" / "bones"), y leer la casilla dice qué hay.
  Así, el programador puede revelar los secretos del mapa.
- Hay una fuente nueva en la terminal: SECRETS.

**Antropología como arqueología.**
- La rama humana ahora tiene 7 especies antiguas, como *Homo placidus*, con nombres del tipo
  "-anthropus".
- No se toma ADN de personas vivas: los huesos guardan su ADN por miles de años.
- Al escuchar historias (ya iniciado), hay un 40 % de chance de recibir una PISTA: "los antiguos
  están enterrados al noreste de…". Las pistas se ven en STORIES.
- Al encontrar los restos, eliges:
  - PREGUNTAR AL PUEBLO PRIMERO: es evidencia `eth_society` correcta; luego excavas y estudias los
    estratos;
  - EXCAVAR YA: un agricultor te detiene ("¡son las abuelas de nuestras abuelas!");
  - DEJARLOS.
- Quien no es antropólogo los vuelve a cubrir.
- Los restos nunca se pueden criar ni guardar.

**Pruebas** en el navegador y en node:
- El hospital tiene un exterior limpio. Tratamiento y farmacia funcionan.
- En el refugio: el diagnóstico correcto cura a la mascota; el incorrecto explica el síntoma que
  falta.
- El cobertizo queda en la orilla, y el museo tiene sus dos alas.
- Se preparan dos tés.
- Un objeto oculto se ve en la visión de código y se recoge con A.
- Una excavación con permiso abre el encuentro con *Homo placidus* (estratos).
- En 12 tipos de edificio de la semilla 286: puertas despejadas, y todos los NPC y pistas
  alcanzables.
- Arreglé un error que ya existía en `guilds.html`: un apóstrofo sin escapar rompía la página.

## Ciclo 37: la antropología sin vista de especie

El usuario consideró que no es adecuado mostrar a los humanos antiguos como una especie más, con su
pantalla de encuentro. Los antropólogos son una excepción: encuentran objetos y ADN para analizar.

- Se quitaron las 7 especies humanas antiguas. `species.js`, `behaviours.js` y
  `disciplines/guilds.js` volvieron a como estaban antes del ciclo 36. La rama humana vuelve a tener
  solo a *Homo sapiens*.
- **Excavar** (después de PREGUNTAR AL PUEBLO PRIMERO) da tres cosas:
  - un hallazgo hecho por personas (`ancientFind` en `secrets.js`, siempre el mismo para cada sitio);
  - su profundidad (1 a 4 m) y la edad de esa capa (más hondo es más antiguo);
  - una muestra de **ADN antiguo** tomada de un diente.
  - El objeto se queda con el pueblo: el antropólogo solo lo dibuja y lo anota. Los ancianos vuelven
    a cubrir los huesos.
- **ADN ANTIGUO** es un servicio nuevo de la casa de té. La muestra se compara con el ADN que gente
  viva de los 3 pueblos más cercanos dio con consentimiento. Luego hay dos preguntas:
  1. ¿Quiénes son sus descendientes más probables? El pueblo que comparte más marcadores (62–76 %,
     contra 18–44 %). Es evidencia `hyp_consistent`.
  2. ¿A quién se le cuenta primero? Al pueblo, antes de publicar. Es evidencia `eth_society`.
  - Contarle primero sube la confianza con ese pueblo en 2; publicar sin avisar la baja en 1
    (`trustOf`).
- El cuaderno (STORIES) muestra las EXCAVACIONES, cada una con su hallazgo, su edad y si falta
  analizar el ADN.
- **Pruebas en el navegador** (semilla 286):
  - Excavar con permiso dio "a bone needle", a 4 m y de 13 mil años, sin pantalla de encuentro.
  - El análisis mostró tres pueblos; al elegir el equivocado explicó por qué.
  - Contarle primero a Kestrelgate dejó el registro marcado como compartido.

## Ciclo 38: el ADN de personas vivas, solo con un estudio ético

El usuario preguntó en qué contexto un antropólogo tendría ADN de personas vivas. El manejo de ADN
humano es delicado y exige una ética de investigación impecable. Eso también es una oportunidad para
mostrar esa habilidad, siempre que el juego enseñe con claridad lo correcto.

**Qué cambió en ADN ANTIGUO (casa de té):**
- Primero el laboratorio lee lo que la muestra dice por sí sola: que es humana y su edad. Para eso no
  hace falta el ADN de nadie más.
- Saber si son los antepasados de un pueblo exige comparar con ADN de personas que viven hoy. El
  guía lo dice explícito: "nunca tomamos ADN de personas vivas así no más; solo en un ESTUDIO DE
  ADN".
- **Primero hay que tener confianza.** Si el pueblo apenas te conoce (menos de `STORIES_NEEDED`
  historias escuchadas con permiso), no se puede proponer el estudio: "la confianza viene antes que
  cualquier estudio".
- **El estudio** (`dnaStudy`) se propone al consejo y a quien quiera asistir. Son cinco decisiones,
  cada una evidencia `eth_society`:
  1. **Propósito**: solo esta pregunta, no "cualquier estudio después". Es consentimiento específico.
  2. **Decir no**: Mara no quiere participar, y está bien. Nadie presiona, paga para convencer ni
     pregunta por qué.
  3. **Nombres**: las muestras llevan un código, no nombres. El ADN habla de la persona y de toda su
     familia; la lista que une códigos y personas se queda en el pueblo.
  4. **Cambiar de opinión**: cualquiera puede retirarse sin dar razones, y su muestra y sus datos se
     destruyen.
  5. **Los datos**: el pueblo decide quién los usa y lee cualquier artículo antes de publicarlo
     (soberanía de los datos).
- Una respuesta equivocada se corrige ("los ancianos te detienen…"), y el estudio igual se hace de la
  forma correcta.
- Al final, cada persona decide sola: por ejemplo, 21 de 24 aceptan y los demás dicen que no. Una
  enfermera del hospital toma una muestra de la mejilla, sin agujas, y cada tubo lleva un código.
- **La comparación** usa a los voluntarios del pueblo y dos **paneles de referencia**: personas lejanas
  que, al dar su ADN, aceptaron que se usara en comparaciones como esta. Ya no se compara con pueblos
  que no dieron su consentimiento.
- El cuaderno lista los ESTUDIOS DE ADN: el pueblo, cuántos voluntarios, y que van codificados y sin
  nombres.

**Pruebas en el navegador** (semilla 286):
- Con poca confianza, el estudio no se puede proponer.
- Con 2 historias de Kestrelgate se propone. En la primera pregunta la respuesta equivocada se
  corrigió, y las demás quedaron bien.
- 21 de 24 aceptaron. La comparación mostró a los voluntarios de Kestrelgate (69 %) y dos paneles
  (23 % y 30 %).
- Contarle primero al pueblo dejó el registro marcado como compartido.

## Ciclo 39: el tren y el ferry se ven avanzar por el mapa

El usuario pidió que al tomar el tren o un barco uno se vea en un trencito o un barquito avanzando
rápido por el mapa. Para eso hacían falta líneas de tren y rutas de barco reales.

**Vías.**
- Todos los caminos fuera de los pueblos llevan una vía. Se dibuja encima del camino (`drawRail` en
  `render.js`) según los vecinos de cada casilla, así que las rectas, las curvas y los cruces se
  unen solos.
- Los caminos siguen siendo caminables; la vía es solo dibujo, así que no cambia nada del juego.
- El sendero frente a los cobertizos ahora es de tierra, para que no aparezca una vía suelta.

**Tren** (`railRoute` en `scenes/train.js`).
- La ruta es la más corta sobre la grilla de caminos (búsqueda en anchura entre nodos). Usa solo los
  tramos que quedan enteramente en tierra; el resultado se guarda en caché.
- El viaje va de la puerta de la estación a la calle principal y de ahí de nodo en nodo, hasta la
  estación de destino.
- La escena del mapa (`startRide` en `overworld.js`) mueve una locomotora con dos carros y humo, y la
  cámara la sigue. Acelera al salir, frena al llegar, y con B va 3 veces más rápido.
- Ejemplo: de la semilla 286 a la capital son 318 casillas, y el viaje dura unos 9 segundos.

**Puertos y ferry.**
- Cada pueblo a menos de 40 casillas de la costa (`HARBOUR_REACH`) tiene un **puerto** en la orilla:
  el mismo edificio y muelle que el cobertizo marino. En un pueblo marino, el cobertizo es el puerto.
- Dentro hay una oficina con un mapa marítimo y un empleado del ferry (`openFerry`). Ofrece los 3
  puertos más cercanos de la misma costa y los 3 más cercanos de otros continentes.
- La ruta de mar (`seaRoute`) sale del muelle y busca un camino en una grilla gruesa del océano
  (cada 3 casillas), luego se suaviza en líneas rectas que no tocan tierra.
- El barco es un ferry pequeño con cabina y estela. Al llegar aparece el letrero "PUERTO de X".
- En la semilla 286 hay 20 puertos entre 149 pueblos. Calcular las rutas de un puerto toma entre 80
  y 160 ms.
- Se quitaron las frases que decían que a otro continente se llega nadando: lo dice ahora el tren y
  la carta de Darwin.

**Pruebas en el navegador** (semilla 286):
- Tren del pueblo inicial a Meridian (la capital): se vio en el mapa y llegó a su estación.
- Las 5 rutas desde el pueblo inicial no tocan el agua.
- Ferry de Ambercrest a Goldstead y a Mossfield, en otro continente: se vio el barco en el mar y
  llegó a cada puerto.
- No hubo errores nuevos en la consola.
- El piloto automático (`tools/autopilot.js`) ahora espera a que termine el viaje.

## Ciclo 40: ferrocarril propio, andén y muelles

Esto responde al comentario del usuario sobre el ciclo 39. Pidió tres cosas: que las vías vayan
aparte de los caminos por donde uno camina; ver cómo uno sube al tren o al barco (al aire libre, o
con la estación por dentro como un andén); y que los puertos se vean como puertos, en el borde del
mar, porque los barcos parecían aviones que entraban a tierra.

**Vías aparte** (`gen/rails.js`, una pasada nueva entre los caminos y los pueblos).
- Cada nodo tiene un cruce de vías: en un pueblo, 4 casillas más allá de la esquina sureste de su
  anillo de árboles; en los demás nodos, unas casillas al lado del cruce de caminos.
- Cada cruce se une con el del este y el del sur con una línea en L. La forma está elegida para que
  nunca atraviese los dos pueblos que une.
- Una línea que tocaría el mar, cualquier pueblo o un puerto no se construye.
- Donde la vía cruza un camino hay un paso a nivel (CROSSING); sobre un río, un puente de vía
  (RAILBRIDGE). Los durmientes y los rieles se dibujan según las casillas vecinas.
- Cada pueblo tiene un ramal que sale de la pared lateral de la estación, cruza el anillo de árboles
  y llega a su cruce.
- En la semilla 286 se construyen 83 de los 162 tramos alrededor del origen. Las 5 rutas desde el
  pueblo inicial existen.

**La estación es un andén** (`interiors.js` e `interior.js`).
- Por dentro: la vía junto a la pared del fondo, una línea amarilla en el borde del andén, y la
  boletería a la derecha.
- Al comprar el boleto se ve en el andén: entra el tren (locomotora y dos carros vistos de lado), el
  jugador camina hasta la puerta del carro, sube y el tren parte.
- Luego el viaje se ve en el mapa, por las vías. Al llegar, el tren está en el andén del otro pueblo,
  el jugador baja y el tren se va.
- Son escenas cortas con guion (`runScript`, `walkTo`, `trainTo`); durante ellas no hay control del
  jugador.

**Puertos en el borde del mar** (`towns.js`).
- El muelle ahora sale hacia donde esté el mar: hacia abajo desde la puerta, a la izquierda o a la
  derecha por el camino de enfrente, o hacia arriba por el costado del edificio.
- Cruza la orilla, avanza 2 casillas sobre el agua y se ensancha al final. Se prefieren los lugares
  con muelle corto, justo en la orilla.
- Solo es puerto si hay mar abierto más allá del final del muelle. Ahí está el amarre, donde se ve un
  ferry amarrado.
- Se corrigió un error de `shoreSpot`: fuera de su región consideraba todo como mar, y por eso había
  muelles que no llegaban al agua.
- Los muelles que cruzan a la región vecina ahora se dibujan completos.
- En la semilla 286 hay 15 puertos con ferry en las 17×17 regiones alrededor del origen.

**El ferry no entra a tierra** (`seaRoute` en `train.js`).
- La ruta va de amarre a amarre.
- Solo usa agua a más de 1,5 casillas de la costa. La única excepción son las 6 casillas alrededor de
  cada muelle.
- Cada tramo recto se revisa casilla por casilla, también al estirar la ruta.
- El menú del ferry solo ofrece destinos a los que de verdad se puede navegar.

**Cómo se ve el viaje en barco.**
- Al comprar el pasaje, el jugador sale de la oficina y camina por el muelle hasta el ferry; luego el
  barco zarpa.
- El barco se ve de lado: casco de madera con franja roja, cabina blanca, bandera, el jugador en la
  proa y espuma detrás.
- Al llegar, el ferry queda amarrado y el jugador aparece en el muelle mirando hacia la orilla.

**Pruebas en el navegador** (semilla 286):
- Las vías se ven aparte de los caminos, con un puente sobre un lago.
- Tren de Kestrelgate a Pinehaven: llegada al andén, subida, viaje por las vías (168 casillas) y
  bajada en el andén de Pinehaven, con el mensaje de llegada.
- Ferry de Goldstead a Juniperwick, en otro continente: caminata por el muelle, navegación por mar
  abierto y amarre en el muelle de destino.
- No hubo errores nuevos en la consola.
- El piloto automático ahora espera hasta bajar en el andén y luego sale de la estación.


## Ciclo 41: pueblos coherentes con su lugar

Este ciclo aplica 5 de las decisiones del usuario sobre las inconsistencias (ver la sección siguiente).

**El lugar de cada pueblo** (`townLand` en `gen/land.js`).
- Se miran 25 puntos alrededor del pueblo y el centro cuenta triple. El bioma que más aparece es el
  del pueblo.
- También se anota si la costa está a menos de 40 casillas.

**1. Aspecto.** `townTile` usa los materiales del bioma (`TOWN_LOOK`):
- tundra: nieve, pinos y un anillo de pinos;
- desierto: arena y cactus;
- sabana: tierra y palmeras;
- volcán: ceniza y basalto;
- selva: palmeras;
- tierras altas: un anillo de rocas;
- pantano: barro en vez de flores.

No se usan tiles de hábitat (matorral, juncos, pasto seco), para que no aparezcan criaturas salvajes
en las calles.

**2. Nombres** (`names.js`).
- La primera parte viene del bioma (Frost-, Dune-, Cinder-, Vine-, Fen-, Crag-...).
- La segunda viene de la forma del lugar: -port, -haven, -cove o -bay si hay costa cerca; -crest,
  -ridge o -peak en tierras altas y volcanes; -mere o -marsh en lo húmedo; -well o -spring en lo
  seco.
- Ejemplos de la semilla 286: Frostholm, Smokeridge, Saltford, Icehaven y Dustton. La capital sigue
  llamándose Meridian.

**3. Lemas.**
- Ya no son al azar. Un pueblo con gremio usa la pista de su gremio, como antes.
- Los demás eligen entre hechos verdaderos: frases de su bioma, su puerto con ferry, su hospital, su
  refugio, su plaza, y su parque o huerto (solo en biomas verdes: un huerto de cactus no alimenta a
  nadie).
- El pueblo inicial sigue diciendo «Where every expedition begins.»

**8. Gremios** (`guildsFor` en `professions.js`).
- Geólogos: tierras altas, volcanes, desierto y tundra.
- Botánicos: biomas con plantas, no en desierto, tundra ni volcán.
- Entomólogos: praderas, bosque, selva, sabana, pantano y costa.
- Biólogos marinos: solo con la costa cerca.
- Los demás gremios pueden estar en cualquier parte.
- Si el gremio marino no encuentra orilla, el pueblo tiene la casa de té (antropología) en vez de
  botánicos.

**H4. El fondo de ciencia de cada continente** (`gen/fund.js`).
- Cada continente tiene su SCIENCE FUND, la agencia pública que paga la investigación ahí.
- Su oficina está en el pueblo más cercano al centro del continente. En el continente de inicio es
  el pueblo inicial; `nodeSpot` en `nodes.js` decide dónde hay pueblo sin necesitar el mundo.
- La oficina tiene techo de piedra y el letrero SCIENCE FUND.
- Dentro, una funcionaria explica que el fondo paga los premios por artículos y por vínculos de
  parentesco con dinero de la gente de todos los pueblos, y abre la postulación a becas.
- El mensaje de LINEAGE LINK y el consejo de Darwin nombran al fondo del continente, en vez de a la
  Royal Society.

**Pruebas en el navegador** (semilla 286):
- 149 pueblos en 21×21 regiones.
- Los gremios quedan en biomas que tienen sentido; por ejemplo, ningún botánico en tundra.
- Hay 5 sedes del fondo en la zona revisada, y cada una tiene su oficina.
- Frostholm (tundra) se ve de nieve con pinos.
- La oficina del fondo en el pueblo inicial funciona.
- No hubo errores nuevos en la consola.
- Detalle menor que queda: el letrero y el tablón de anuncios del pueblo tienen el pasto verde
  dibujado como fondo.

## Ciclo 42: textos y ética

Este ciclo aplica las decisiones del usuario sobre la historia (ver «Pendientes» más abajo).

**H1 y «más evolucionadas».**
- Ninguna criatura está «más evolucionada» que otra: todas llevan evolucionando el mismo tiempo. Los
  textos ahora hablan de linajes que se separaron antes o después, de parientes más antiguos o más
  nuevos, de primos y no de abuelos.
- Cambiaron el diario («Older relative / Newer relative»), las pistas de ECD, los consejos de
  Darwin, los diálogos de pueblo, viajeros y misiones, y el texto del tren.
- La feria de ciencia ya no premia «tu espécimen más evolucionado». Premia el mejor árbol familiar,
  con cada rama respaldada por ADN: paga según tus vínculos de linaje (máximo 10).

**H3: nombres locales.**
- `localName(sp)` en `species.js` arma el nombre que usa la gente: adjetivo, color y forma de vida
  según el hábitat («striped green swimmer», «little orange scuttler»).
- Granjeros, guardaparques, viajeros y vecinos usan ese nombre y dicen que los científicos le
  pondrán uno propio.
- En el diario, el nombre científico aparece solo cuando la especie está descrita (un paper
  publicado). Antes se ve «locals: ...».

**H6: consecuencias, no pagos.**
- Las 16 decisiones de `surprises.js` ya no dan puntos de disciplina ni dinero cuando eliges bien.
  ECD sigue registrando la evidencia (sin mostrarla como premio).
- La periodista: ya no hay «+40 cr». La nota justa hace que la gente confíe, y un granjero te ofrece
  las notas de su abuela.
- El contrabandista: ya no hay «+30 cr». La guardaparques atrapa a los cazadores furtivos.
- Comprar el frasco falso sigue costando dinero: es el precio del engaño, no un castigo de ECD.

**H7: el veneno.** El té amargo ya no cura veneno. Ahora da 2 observaciones extra en el siguiente
encuentro y su descripción dice que el veneno lo trata un doctor del HOSPITAL. El té calmante no
cambió.

**H8: monedas antiguas.**
- Al desenterrar monedas eliges: REGISTRAR Y LLEVAR AL MUSEO (anotas el lugar y la profundidad; la
  curadora cuenta lo que dicen) o QUEDÁRTELAS (las vendes, y lo que podían contar se pierde).
- Es una señal nueva de ECD, `eth_heritage` (ética), sin pago ni puntos por la opción buena.

**H9: plazos.** Se reescribieron los textos con tiempos largos: «a month later», «next year», «all
summer», «for a week». Los planes de estudio («enjaular 40 durante un mes») quedan, porque son la
propuesta mala del dilema, no tiempo que pasó.

**H10: pronombres** (`gen/pronouns.js`).
- Cada personaje con nombre tiene pronombre (she/her, he/him o they/them, en proporción 2:2:1),
  sacado de su nombre, así que no cambia y las partidas guardadas no necesitan nada.
- Se ve junto al nombre: en la etiqueta de quien habla en la historia, en la presentación («I am
  Nell Quill, they/them»), en los viajeros y en quienes dan misiones. Darwin se presenta «he/him».
- Las manías de la mentora se escriben para cualquier pronombre, con concordancia verbal («They
  collect a spoon...»). Las sagas guardadas antes siguen funcionando.

**Las tres menores.**
- La rival ya no rompe su paper: esa noche envía una RETRACTACIÓN a la revista.
- La persona perdida: la gente del pueblo la busca con faroles y tus notas les dicen dónde mirar.
  Se torció el tobillo, comió bayas y siguió escribiendo.
- Parques nacionales: las criaturas salvajes viven en zonas protegidas. Una RESERVA es una zona del
  parque con su guardaparques con nombre (`rangerOf`), que explica las reglas: sin capturas ni
  jaulas, se reproducen en libertad, y tú solo recibes lo que sueltan. Las granjas solo crían
  animales nacidos en cuidado, nunca sacados de lo salvaje.

**Pruebas (semilla 286).**
- Todos los módulos cargan.
- Monedas: la opción del museo no paga y registra `eth_heritage`.
- Las tres plantillas de historia muestran pronombres, la manía con concordancia, la búsqueda del
  pueblo y la retractación.
- Feria: con 0 vínculos explica cómo participar; con 3 vínculos paga 45 cr.
- Ningún error nuevo en la consola. Se limpió localStorage.

## Ciclo 43: la complejidad la decide el flow

Decisión del usuario (mundo 6): las especies con reglas más difíciles aparecen en cualquier parte
cuando tu habilidad muestra que las fáciles ya no te desafían, y las más fáciles cuando te cuesta.
No hay especies «más evolucionadas».

**Lo que ya existía.** `ecd/flow.js` fija la dificultad del puzzle de cada especie (sus reglas, sus
variantes, lo que pide la revisión de pares) la primera vez que se necesita, en tu zona de flow F
de esa disciplina. F sube cuando resuelves rápido y baja cuando te estancas. La generación (la
distancia) solo decide el linaje y la novedad.

**Lo nuevo: quién aparece** (`flowWeight` en `ecd/flow.js`).
- Cada región sigue teniendo sus familias (la dominante, 40 %). Ahora ese reparto se multiplica por
  lo bien que cada especie encaja con tu F.
- Especie sin dificultad asignada: peso 1 (se construirá en tu F al encontrarla).
- Especie asignada: peso máximo un poco por encima de F (gap ≈ +0,5); cae si está muy por debajo
  (aburre) o muy por encima (frustra). Mínimo 0,12: nada desaparece.
- Especie dominada (descrita y con todas sus conductas resueltas): peso 0,3. Vive ahí, pero sale
  menos.
- Vale en tierra (`overworld.js`) y bajo el mar (`underwater.js`). El FOCUS del diario y los
  señuelos siguen mandando sobre esto.

**Prueba** (semilla 286, 4000 encuentros en una región con dos especies d1 y dos d6):
- F = 1: 85 % d1, 15 % d6.
- F = 3,5: 19 % d1, 81 % d6.
- F = 6: 8 % d1, 92 % d6.

**Otros cambios.**
- Los puntos por secuenciar ADN y por genética de poblaciones usan la dificultad del puzzle, no la
  generación.
- Textos: la pregunta de evolución habla de «un pariente más nuevo», no de «descendientes
  evolucionados». La pregunta sobre refutar ya no dice «cerca del primer pueblo». El viajero
  investigador ya no dice que las variantes están «lejos»: dice que la naturaleza parece saber para
  qué estás listo.

## Ciclo 44: día, noche y estaciones

Decisión del usuario (mundo 10): ciclo de día y noche y estaciones, con cambios en la vegetación y
migraciones.

**El reloj** (`clock.js`).
- Avanza 1 por paso; un viaje en tren o ferry suma lo que dura (0,6 por casilla recorrida). Si no
  te mueves, no pasa el tiempo.
- Un día dura 360 pasos: amanecer (8 %), día (47 %), atardecer (9 %) y noche (36 %).
- Una estación dura 4 días: primavera, verano, otoño, invierno. Las partidas nuevas empiezan una
  mañana de primavera; las guardadas antes arrancan el reloj desde sus pasos.

**Lo que se ve.**
- De noche el mapa se cubre de azul; al amanecer y al atardecer, de violeta cálido. Las ventanas de
  los pueblos se encienden.
- La vegetación templada (pasto, pasto alto, árboles, flores, helechos, juncos) cambia de color con
  la estación: verde fresco con flores rosadas en primavera, como siempre en verano, oro y óxido en
  otoño, escarcha en invierno. La selva, el desierto, la tundra y el volcán no cambian.
  (`seasonTileset` recolorea solo los píxeles verdes de esas tiles y guarda una copia por estación).
- Abajo a la derecha: «AUTUMN 2 · DUSK». Hay un aviso al cambiar de fase y de estación, y una
  explicación la primera noche y el primer cambio de estación.

**Las criaturas.**
- Cada especie animal tiene su horario (`activityOf`): de día (1/2), de noche (1/4) o al amanecer
  y atardecer (1/4). Fuera de su horario aparece mucho menos.
- 1 de cada 5 especies animales es MIGRANTE (`isMigrant`): en invierno casi no aparece (se fue a
  tierras más cálidas) y en primavera vuelve en abundancia.
- Esto se multiplica con el peso de flow del ciclo 43 (`timeWeight × flowWeight`), en tierra y bajo
  el mar.
- La primera vez que encuentras una especie, una nota de campo dice su horario y si migra.

**Descansar.** Al entrar a un edificio al atardecer o de noche, el pueblo te ofrece dónde dormir.
REST TILL DAWN adelanta el reloj al amanecer del día siguiente. El autopiloto acepta.

**Pruebas (semilla 286).**
- Capturas en el bosque en verano, otoño e invierno de noche, y en un pueblo de noche y al
  atardecer. En otoño los árboles se veían a rayas y se cambió a manchas.
- Descansar de noche pasa a DAWN del día 2.
- Un paso suma 1 al reloj.
- De 24 familias: 13 de día, 5 de noche, 6 al amanecer y atardecer; 6 migrantes.
- Sin errores nuevos del juego en la consola (los de `characterSprite` venían de la prueba, que
  abrió un edificio sin paleta de jugador). Se limpió localStorage.

## Ciclo 45: letreros y nombres repetidos

**Letreros.** SIGN y BOARD_Q tenían pasto dibujado de fondo, también en la nieve y el desierto. Ahora
su fondo es transparente y `drawTiles` dibuja antes el suelo de una casilla vecina (abajo,
izquierda, derecha o arriba: pasto, arena, nieve, tierra, ceniza, barro, camino o flores).

**Nombres** (`uniqueTownName` en `gen/names.js`).
- Cada región tiene un casillero (rx mod 7, ry mod 7). Dos pueblos a menos de 7 regiones en ambas
  direcciones tienen casilleros distintos, y cada casillero toma un nombre distinto de la lista de
  su tierra (todas las combinaciones de primera y segunda mitad, barajadas con la semilla). Se
  agrandaron las listas de segundas mitades para que alcancen (49 casilleros).
- Tierras distintas pueden compartir una primera mitad (Willow, Moss...): si un vecino con
  casillero menor tiene el mismo nombre, el pueblo toma su segundo nombre.
- Más lejos el patrón se repite, así que cada bloque de 7×7 regiones, en grupos de 3×3 bloques,
  agrega una palabra: ninguna en el bloque de casa, y New, Old, Upper, Lower, Great, Little, Far o
  Nether en los demás. Un nombre solo puede volver a aparecer a 21 regiones o más.
- `townName` se sigue llamando para gastar los mismos números al azar: el resto del pueblo no
  cambia. Los nombres sí cambian: el pueblo inicial ahora es Ironfall.

**Pruebas (semilla 286).** En 29×29 regiones hay 311 pueblos y 289 nombres distintos; los 20
repetidos están a 21 regiones o más. Captura del letrero y el tablón en Redstead (desierto),
sobre arena.

## Ciclo 46: tiempo y clima (segunda lista, 1-7 y 17-22)

El usuario pidió resolver yo mismo la segunda lista y dejar un registro revisable:
`docs/registro-inconsistencias.md` tiene una fila por inconsistencia con la decisión y los
archivos. En resumen, el reloj del ciclo 44 ahora es **local**: cada continente tiene su
estación (hemisferio sur al revés; tierras tropicales y secas con estación húmeda y seca) y
su clima del día (lluvia, nieve, niebla), y todo lo que duraba «N pasos» dura horas o días
del reloj. Granjas, migrantes, sorpresas, ventanas, encuentros y el mar siguen al reloj.

## Ciclo 47: criaturas y ética (segunda lista, 8-10 y 23-28)

Regla general que ordena las decisiones: **nada se le quita a un ser vivo, y nada que no
sea tuyo se lleva**. Partes y esencias pasan a ser cosas mudadas o dejadas; la mascota solo
observa; las personas son voluntarias; los naufragios se reportan. Las cosechas viajan por
correo en el continente y en paquete por mar. Registro por punto en
`docs/registro-inconsistencias.md`.

## Ciclo 48: linaje y premios (segunda lista, 11-13 y 29-31)

«Generación» sugería abuelos y nietos, aunque desde el ciclo 42 todos son primos vivos. El
número pasa a llamarse **SPLIT**: las veces que la familia se dividió desde el primer
pueblo. El juego explica, una vez, por qué hay más divisiones lejos (poblaciones que se
separan y cambian, como los pinzones de las islas). La feria premia explicar, no vuelve a
pagar lo que pagó el fondo. Registro por punto en `docs/registro-inconsistencias.md`.

## Ciclo 49: qué mundo es este (segunda lista, 14-16, 32-42 y 48)

Había tres ideas del mundo que no encajaban (la Tierra real de los libros, la simulación del
gremio de computación y el creador). Las uní en una sola respuesta que da el creador en el
penthouse: el mundo es un **modelo** construido para hacer ciencia, sus criaturas son
inventadas pero su biología es real, su gente vive ahí hace milenios, la historia de las
bibliotecas es la de la Tierra y Charles es un retrato del Darwin real. Todo lo demás se
ajustó a eso (sin magia: el espíritu es una lámpara con historias; Charles cruza en ferry).
Registro por punto en `docs/registro-inconsistencias.md`.

## Ciclo 50: ciencia, tecnología, instituciones y presentación (segunda lista, 43-47 y 49-52)

Regla que ordena el ciclo: **en un juego que enseña a creer solo con evidencia, nada puede
saber la respuesta por ti.** Por eso la lupa y la tecnología ya no descartan ideas en
secreto: hacen una observación real, que queda en tus notas, y esa observación es la que
descarta. El resto son textos y nombres que ahora concuerdan con el mundo del ciclo 49.
Con esto la segunda lista queda completa (registro en `docs/registro-inconsistencias.md`).

## Ciclo 51: culturas por continente (2026-12-18)

Pedido: expresar la cultura de cada continente en la arquitectura de las casas y en la ropa de la gente, con un motor que genere culturas propias, inspiradas en culturas humanas, mezcladas o nuevas.

**El motor (`src/gen/culture.js`).** Una cultura parte de una *tradición* y la mezcla con otra:

- Hay 12 tradiciones. Una es la de casa (el aspecto de siempre). Nueve se inspiran en tradiciones reales:
  - entramado de madera (Europa central);
  - casas encaladas con cúpulas (islas del Egeo);
  - muros de tierra con vigas (Sahel y suroeste norteamericano);
  - aleros curvos y ventanas de celosía (Asia oriental);
  - palafitos de paja (Sudeste asiático y Pacífico);
  - techos de pasto vivo (el norte lejano);
  - muros pintados con geometría (sur de África);
  - casas redondas de fieltro (estepa de Asia central);
  - ladrillo y arcadas (Asia del Sur y Mesoamérica).
- Dos son inventadas:
  - bóvedas de vidrio y cobre llenas de plantas;
  - casas escalonadas de piedra de arrecife.
- La tradición se elige según el clima del continente: una que le calza es diez veces más probable.
- Un *socio comercial* al otro lado del mar presta ventanas, puertas, adornos y ropa (35 % por rasgo). Nunca presta el techo ni los muros, porque esos los dicta el clima.
- Los colores derivan un poco, así que dos continentes con la misma tradición no se ven iguales.
- Cada pueblo se describe en una frase («The Zanandians build turf-roofed houses of stone…»), que aparece al desembarcar en un continente nuevo.

**Arquitectura (`src/architecture.js`).**
- Pinta cada edificio de 4×3 sobre sus tiles. Las colisiones y las puertas no cambian.
- Elementos:
  - techos: a dos aguas, a cuatro aguas, alero curvo, pasto, paja, plano con almenas, cúpula, bóveda y escalonado;
  - muros: 9 tipos;
  - ventanas: cuadrada, con postigos, en arco, redonda y de celosía;
  - puertas: cuadrada, en arco, cortina y redonda;
  - base: zócalo o palafitos con escalera;
  - adornos: chimenea, jardineras, faroles, banderines, estandarte, tallas, macetas, vigas, cántaros y conchas.
- Los edificios de servicio mantienen su color (estación verde azulado, mercado naranja…) con la forma local. En techos de pasto o paja, el color va en una tabla del alero.
- En invierno, la nieve se acumula sobre los techos.
- La casa no cambia. Hospitales, torre, museos, invernaderos y embarcaderos tampoco.

**Ropa (`sprites.js`).**
- Prendas nuevas: túnica con cinturón, abrigo largo y falda envuelta (sarong), sumadas a las que ya había.
- Sombreros: ala ancha, cono de paja, gorro tejido, turbante, cintillo y gorra.
- Tramas: rayas, cuadros, puntos, zigzag y guarda.
- Visten a la manera local la gente de los pueblos, los visitantes y residentes de los interiores, y los caminantes. El personal con uniforme conserva su ropa.
- **La cultura es lo que la gente hace y viste, nunca cómo es:** piel y pelo siguen tan variados como en casa.

**Verificación (semilla 286).**
- Pueblos de fieltro, pasto, ladrillo y aleros visitados con capturas.
- Galería de las 12 tradiciones (casa y estación) con 8 personas cada una.
- Nieve sobre pasto en un continente helado.
- Los NPC de interiores visten la ropa local.
- Sin errores de consola.

## Ciclo 52: los NPC no bloquean caminos ni entradas (2026-12-18)

Pedido: a veces los NPC se paraban en caminos o frente a las puertas y bloqueaban el paso.

- **Regla única (`src/clearway.js`).** Nadie se queda quieto en:
  - caminos, puentes, rieles, cruces, muelles, andenes, puertas y felpudos;
  - la casilla frente a una puerta, un letrero o un tablón de anuncios.
- **Ubicación inicial.**
  - Los habitantes de los pueblos (`towns.js`) y los caminantes (`wanderers.js`) nunca aparecen en esas casillas.
  - Los viajeros y guardaparques, que antes se paraban en el camino, ahora se ponen al lado.
  - Dentro de los edificios (`interiors.js`), el felpudo y las casillas que lo rodean quedan libres.
- **Movimiento (`overworld.js`, `interior.js`).**
  - Al pasear, un NPC nunca entra a esas casillas, ni a una casilla junto al jugador, así que siempre se puede pasar.
  - En los interiores tampoco se acerca al felpudo ni se para frente al mostrador.
- **Abrir paso.**
  - Si caminas contra alguien, tras 0,35 s se corre a una casilla libre.
  - Si quedó lejos de casa, vuelve por el camino más corto (búsqueda en anchura dentro del pueblo).
  - Puede cruzar un camino, pero nunca se detiene en él.

**Verificación (semilla 286).**
- 49 pueblos y 412 caminantes: ningún NPC aparece en una casilla libre de paso.
- 4 pueblos simulados unos 10 minutos de paseo cada uno:
  - nadie se detiene en un camino salvo el fotograma entre dos pasos;
  - los empujados al otro lado de la calle vuelven a casa en 0,7 a 6,9 s.
- 24 interiores simulados: nadie se detiene en la entrada ni frente al mostrador.

## Ciclo 53: educación en general, HCI y estudios de juegos (2026-12-18)

Pedido: una última ronda de mejoras con papers, que busque también fuera de la didáctica de las ciencias (educación en general, interacción humano-computador y estudios de juegos) y prefiera ideas respaldadas por más de un paper. Elegí cuatro ideas; cada una tiene al menos dos fuentes independientes.

**1. Intercalar en vez de agrupar.**
- Fuentes:
  - Kornell & Bjork 2008, *Psychological Science*: intercalar ejemplos de categorías distintas mejora la inducción, aunque los aprendices crean que agrupar les sirvió más.
  - Brunmair & Richter 2019, *Psychological Bulletin*: metaanálisis de 59 estudios, g ≈ 0,42, con un efecto mayor cuando las categorías se parecen.
  - Firth et al. 2021: revisión sistemática.
- **Cambio:** al elegir qué criatura aparece, una disciplina que acabas de encontrar dos veces pesa 0,4, y una vez pesa 0,7 (`overworld.js`, `st.recentDisc`). Los tipos de puzzle se alternan, pero la proporción de cada disciplina se mantiene.
- Simulación de 2000 encuentros: las rachas de 3 o más encuentros de la misma disciplina bajan de 100 a 46; los totales por disciplina casi no cambian.

**2. Preguntas abiertas: la curiosidad como un vacío de información.**
- Fuentes:
  - Loewenstein 1994, llevado al diseño de juegos por To, Ali, Kaufman & Hammer 2016 (DiGRA/FDG): el vacío debe notarse y parecer resoluble.
  - Kang et al. 2009, *Psychological Science*: la curiosidad mejora el recuerdo.
  - Gruber, Gelman & Ranganath 2014, *Neuron*: también mejora el recuerdo de lo aprendido mientras uno tiene curiosidad.
- **Cambio:** la opción **QUESTIONS** del menú muestra tus preguntas abiertas, primero las que tienen más evidencia (las más cerca de cerrarse):
  - «tu idea resiste: ¿lo aceptarán otros investigadores?»;
  - «tienes una idea: ¿qué test podría probar que está MAL?»;
  - «N notas, sin idea: ¿qué tienen en común los casos donde ocurre?»;
  - «la has visto, pero ¿qué hace?».
- Archivos: `debrief.js` (`openQuestions`) y `menu.js`.

**3. Debrief del día de campo.**
- Fuentes:
  - Garris, Ahlers & Driskell 2002, *Simulation & Gaming*: el debriefing lleva lo aprendido en el juego al mundo real.
  - Crookall 2010 y 2014: el debriefing es donde ocurre buena parte del aprendizaje.
  - Roungas et al. 2018: errores frecuentes al hacer debriefing.
- **Cambio:** al atardecer, después de un día con trabajo de campo, aparece:
  - «FIELD DAY n: … Today you met 3 creatures, took 7 notes and settled 1 rule»;
  - «LOOKING BACK», una de 7 preguntas de reflexión (qué test te dijo más, qué te enseñó equivocarte, dónde verías algo así cerca de tu casa…), con «Nothing to answer here: think it over, or talk it over with someone»;
  - «STILL OPEN», la pregunta abierta más cercana a resolverse.
- No se puntúa. Queda en el registro para el docente o la familia.
- Archivos: `debrief.js` (con una foto de los contadores al empezar el día) y `overworld.js` (`clockNews`).

**4. Opciones de accesibilidad.**
- Fuentes:
  - Yuan, Folmer & Harris 2011, *Universal Access in the Information Society*: revisión de las barreras y las pautas de accesibilidad en juegos.
  - Porter & Kientz 2013, ASSETS: encuesta a 55 jugadores con discapacidad. Muchas barreras son pequeñas y evitables.
- **Cambio:** la opción **OPTIONS** del menú se guarda en el dispositivo, no en la partida (`prefs.js`):
  - TEXT: SLOW, NORMAL, FAST o INSTANT;
  - WEATHER FX: ON u OFF (lluvia, nieve y niebla);
  - RUN: mantener SHIFT, o tocarlo una vez para alternar (no obliga a mantener dos teclas a la vez).

Descartado: más «jugosidad» en los momentos de descubrimiento (Kao 2020; Hicks et al. 2019). Kao 2020 encontró que una cantidad extrema empeora la experiencia, y el juego ya da una respuesta moderada.

**Verificación (semilla 311).**
- Partida con autopiloto: el debrief del día 1 salió al atardecer con sus tres partes.
- El menú cabe en pantalla (12 opciones, alto 130 px).
- Las opciones cambian y se guardan.
- El modo de correr alterna con un toque.
- Sin lluvia cuando WEATHER FX está apagado.
- Sin errores nuevos en la consola.

## Ciclo 54: señalización de palabras clave (2026-12-18)

- **Fuentes:**
  - el principio de señalización de Mayer (2009): destacar lo esencial guía la atención y baja la carga extraña;
  - metaanálisis de Richter, Scheiter & Eitel (2016);
  - metaanálisis de Alpizar, Adesope & Wong (2020), *ETR&D*: 29 estudios, d ≈ 0,38.
- **Cambio:** el juego ya escribía en MAYÚSCULAS los términos clave (FOCUS, TEST, JOURNAL, PEER REVIEW…). Ahora el cuadro de diálogo los dibuja en azul (`ui.textMarked`).
- **Señalar poco:** si más del 30 % de las palabras de una página están en mayúsculas (un título, un letrero), la página se dibuja sin resaltar, porque si todo se destaca nada se destaca.
- **Verificación:** captura del cuadro con «FOCUS» en azul; sin errores.

## Ciclo 55: comparar casos de distintas disciplinas (2026-12-18)

- **Fuentes:**
  - Gentner, Loewenstein & Thompson 2003, *J. Educ. Psych.*: comparar dos ejemplos lado a lado («codificación analógica») ayuda a abstraer la idea general y a transferirla;
  - Alfieri, Nokes-Malach & Schunn 2013, *Educational Psychologist*: metaanálisis de 57 experimentos; comparar casos supera a la enseñanza tradicional (d ≈ 0,50).
- **Cambio:** los tipos de puzzle de los ciclos 19 a 21 existen en las cuatro disciplinas, pero el juego nunca los conectaba:
  - «varias causas a la vez» (factors);
  - «comparar dos lados» (balance);
  - REPEAT.

  Ahora, cuando la revisión por pares acepta una regla de uno de esos tipos y ya publicaste otra del mismo tipo en una disciplina distinta, el veredicto agrega, por ejemplo: «SAME SHAPE! The Oritopus tasting juice (Math) follows the same pattern as the Tinbitith neutralising chalk (Chemistry): two sides, and each side only counts once you COMBINE two amounts… Where else might it hide?».
- Sale una vez por par de disciplinas y tipo (`once`), y queda en el registro.
- **Cuidado de contenido:** el texto de «comparar dos lados» dice «combinar dos cantidades (una POR la otra, o una proporción)», porque los estanques y el jugo comparan proporciones, no productos.
- **Verificación:** los tres tipos dan su mensaje con especies reales de la semilla 311; la segunda vez no se repite.

## Ciclo 56: nunca solo el color (2026-12-18)

- **Fuentes:**
  - Okabe & Ito 2002: paleta que se distingue con los tipos comunes de daltonismo;
  - WCAG 2.x, criterio 1.4.1: el color no puede ser el único medio para transmitir información;
  - Yuan, Folmer & Harris 2011: pautas de accesibilidad en juegos.
  - Cerca del 8 % de los hombres tiene alguna deficiencia de visión de los colores.
- **Auditoría:** se generaron los textos de resultado de 32 combinaciones de disciplina y puzzle. Todas dicen el resultado con palabras (EATS/NO, FLOATS/SINKS, CHASES/IGNORES, números…), así que el verde y el rojo eran redundantes. La única excepción era el cortejo: el pretendiente elegido se marcaba solo en verde.
- **Cambios:**
  - el verde (#2e9a46) y el rojo (#d04040) pasan a verde azulado (#00805a) y bermellón (#c84e00) en encuentros, evaluación y diario;
  - el pretendiente elegido lleva además un ▲ bajo su etiqueta.
- **Verificación:** captura de un encuentro de cortejo con el ▲; sin errores.

## Ciclo 57: los pueblos reconocen tu investigación (2026-12-18)

- **Fuentes:**
  - Ryan, Rigby & Przybylski 2006, *Motivation and Emotion*: en cuatro estudios, las necesidades de autonomía, competencia y RELACIÓN con otros predicen por separado el disfrute y las ganas de seguir jugando;
  - Przybylski, Rigby & Ryan 2010, *Review of General Psychology*: el modelo motivacional del compromiso con los videojuegos.
- El juego cubría bien la competencia y la autonomía, pero los habitantes no reaccionaban a lo que hacías.
- **Cambio:** cuando la revisión por pares acepta una regla, queda una noticia (`st.news`: qué, dónde, cuándo):
  - los pueblos a menos de 150 casillas de la estación la saben de inmediato; el resto, dos días de juego después;
  - al hablar con un habitante (afuera o en un interior), hay 60 % de probabilidad de que la comente, una vez por habitante y por noticia, con el nombre del jugador. Ejemplo: «Are you Ada? You are the one who worked out the rule behind the Wasanut's courtship!».
- Las cuatro variantes muestran también lo que la ciencia contagia: alguien que empezó a TESTEAR por su cuenta, o una niña que anota lo que ve ANTES de adivinar por qué.
- **Verificación:**
  - el pueblo cercano comenta la noticia y no la repite;
  - un pueblo lejano no la sabe al principio y sí dos días después.

## Ciclo 58: de vuelta al mundo real (2026-12-18)

- **Fuentes:**
  - Bennett, Lubben & Hogarth 2007, *Science Education*: síntesis de 17 experimentos de 8 países. Enseñar ciencia desde contextos reales mejora la actitud hacia la ciencia y achica la brecha de género en esa actitud, sin perder comprensión.
  - Hulleman & Harackiewicz 2009, *Science*: ensayo aleatorio en clases de secundaria. Escribir sobre para qué le sirve a uno un tema subió el interés y las notas, sobre todo en quienes dudaban de sí mismos, y funciona mejor cuando el alumno encuentra la utilidad POR SÍ MISMO.
- **Cambio:** nuevo `gen/athome.js` con 18 actividades, una por combinación de tipo de puzzle y disciplina. La primera vez que la revisión por pares acepta una regla de esa combinación, el veredicto agrega:
  - **TRY IT AT HOME (ask an adult first):** la versión de cocina del mismo experimento (péndulo con llaves, azúcar en agua fría y tibia, regla con monedas, dados, cochinillas en una bandeja…);
  - **WHERE ELSE?:** «piensa en un lugar de tu vida donde esto importe», y recién después un ejemplo. Así el jugador genera su propia respuesta antes de leer una.
- **Seguridad:**
  - solo cosas de cocina, siempre con un adulto;
  - nada caliente, cortante ni enchufado a la pared;
  - a los animales solo se los observa, y se devuelven donde estaban.
- **Verificación:** la actividad sale una sola vez; las combinaciones sin actividad no muestran nada; captura del diálogo.

## Ciclo 59: ayudar a parar (2026-12-18)

- **Fuentes:**
  - ICO 2020, *Age Appropriate Design Code* del Reino Unido, estándar 13 («técnicas de empujón»): los servicios para menores no deben empujar a usar más, y deben ofrecer herramientas como pausar y guardar.
  - Przybylski & Weinstein 2017, *Psychological Science* (hipótesis «Ricitos de Oro»): el uso moderado de pantallas no se asocia a menor bienestar; las sesiones muy largas sí, levemente.
  - Regla 20-20-20 para la vista (American Optometric Association): cada 20 minutos, mirar algo a 6 metros durante 20 segundos.
- **Cambio:** nuevo `breaks.js`.
  - `game.sessionPlay` cuenta solo el juego de esta sesión. No se guarda, y con la pestaña oculta no avanza.
  - A los 45 minutos, en el siguiente paso por el mapa y sin nada abierto encima, el juego se guarda y lo dice («The game is SAVED»).
  - Luego sugiere un descanso. Hay tres variantes: estirarse, tomar agua y mirar lejos 20 segundos; «las ideas suelen llegar caminando»; o probar un TRY IT AT HOME o contarle a alguien lo que encontraste hoy.
  - Se repite cada 45 minutos.
- **Lo que NO hace:** no hay rachas, no premia quedarse y no castiga irse.
- **Opción:** BREAK REMINDERS ON/OFF en OPTIONS (activado por defecto).
- **Verificación:**
  - a los 45 minutos sale una vez, y no se repite en el paso siguiente;
  - apagado en OPTIONS, no sale.

## Ciclo 60: visuales tranquilos (2026-12-18)

- **Fuentes:**
  - WCAG 2.x, criterio 2.3.1: no más de tres destellos por segundo;
  - WCAG 2.x, criterio 2.3.3: poder desactivar la animación;
  - Game Accessibility Guidelines: evitar imágenes que parpadean y permitir reducir el movimiento;
  - la preferencia del sistema `prefers-reduced-motion` (Media Queries 5), que el juego toma como valor inicial.
- **Auditoría:**
  - el relámpago de las tormentas (en las historias) cubría toda la pantalla de blanco al 60 %. Pasa el límite de tres por segundo, pero es un destello grande.
  - Los tesoros ocultos de la visión de código parpadean a 1,5 Hz.
  - La lluvia y la nieve ya se podían apagar (WEATHER FX, ciclo 53).
- **Cambio:** CALM VISUALS ON/OFF en OPTIONS. Con la opción activada:
  - el relámpago solo oscurece el cielo un poco, sin blanco;
  - los resaltados de la visión de código quedan fijos.
  - Viene activada si el sistema operativo del jugador pide menos movimiento.
- **Verificación:** el menú de opciones muestra las seis filas y cabe en pantalla. Sin errores nuevos: los de la consola eran de una prueba anterior que forzó un tipo de puzzle a mano.

## Ciclo 61: texto grande (2026-12-18)

- **Fuentes:**
  - Rello, Pielot & Marcos 2016, «Make it big! The effect of font size and line spacing on online readability», CHI: con dislexia, el tamaño de letra es lo que más mejora la lectura (desde 18 pt);
  - Rello & Baeza-Yates 2013, «Good fonts for dyslexia», ASSETS: las fuentes sin serifa y monoespaciadas leen mejor; la del juego es monoespaciada;
  - las Game Accessibility Guidelines, que ponen el tamaño de texto entre lo básico.
- **Cambio:** LARGE TEXT ON/OFF en OPTIONS. Con la opción activada, el cuadro de diálogo usa letra de 10 px (antes 8), 16 px entre líneas y dos líneas por página. `paginate` recibe filas y tamaño.
- **Mejora para todos:**
  - antes, si una oración no cabía en una página, la anterior quedaba sola (por ejemplo, «SAME SHAPE!» en una página aparte);
  - ahora la oración larga sigue justo después, y su última parte queda abierta para la siguiente oración.
  - Prueba: no se pierde texto y ninguna página pasa del máximo de filas.
- Con CALM VISUALS activado, la flecha de «sigue» ya no parpadea.
- **Verificación:** captura con letra grande; pruebas de paginación en ambos tamaños.

## Ciclo 62: el primer rechazo (2026-12-18)

- **Fuentes:**
  - Wilson & Linville 1982, *JPSP*: a estudiantes de primer año se les dijo que las dificultades del comienzo son comunes y pasajeras, y mejoraron sus notas y se retiraron menos;
  - Perry et al. 1993 y Hamm et al. 2014: el «reentrenamiento atribucional» funciona sobre todo con quienes atribuyen el fracaso a algo fijo de sí mismos;
  - el dato real: en Siler, Lee & Bero 2015 (*PNAS*), con 1.008 manuscritos enviados a *Annals of Internal Medicine*, *BMJ* y *The Lancet*, los 14 artículos más citados habían sido rechazados por esas revistas (12 sin ir siquiera a revisión).
- **Cambio:** la retroalimentación del rechazo ya era sobre el proceso (dónde ibas, cómo fue, qué sigue). Ahora el PRIMER rechazo agrega una línea, una sola vez: es normal, les pasa a todos, incluso a los mejores trabajos, y no es un veredicto sobre la persona sino información sobre qué idea dejar y qué probar.
- **Verificación:** se forzó una afirmación incorrecta y se llevó a revisión. Aparece «REJECTED… HOW IT WENT…» seguido de la línea nueva.

## Ciclo 63: se ve que el juego está guardado (2026-12-18)

- **Fuentes:**
  - la primera heurística de usabilidad de Nielsen (1994): visibilidad del estado del sistema;
  - las ocho reglas de oro de Shneiderman: retroalimentación informativa para cada acción importante.
  - Encaja con el ciclo 59: un niño que sabe que su avance está a salvo puede dejar de jugar sin miedo a perderlo.
- **Cambio:**
  - `saveGame` anota la hora del último guardado (`savedAt`);
  - el mapa muestra «SAVED ✓» en verde azulado a la izquierda de la fecha durante 2 segundos, como mucho una vez por minuto (el autoguardado cada 40 pasos haría ruido si saliera siempre).
- **Verificación:** captura de «SAVED ✓» junto a «SPRING 1 · DAY».

## Ciclo 64: que un doble clic no borre horas de trabajo (2026-12-18)

- **Fuentes:**
  - Shneiderman: permitir revertir acciones con facilidad y prevenir errores;
  - Norman 2013, *The Design of Everyday Things*: los «deslices» de quien sabe lo que quiere pero aprieta dos veces;
  - Nielsen 1994, heurística 5: prevenir errores.
- **Auditoría:** se buscaron todas las acciones que no se pueden deshacer.
  - Empezar un mundo nuevo con partida guardada pide confirmación, con KEEP MY SAVE primero.
  - Abandonar un encargo pide confirmación, con KEEP primero.
  - SELL ALL va primero, pero ahí ya entraste a vender.
  - Soltar una granja o reserva pedía confirmación, pero con RELEASE primero: un doble toque de A soltaba la especie.
- **Cambio:** en la confirmación de soltar, KEEP pasa a ser la primera opción y la que tiene el cursor, igual que en los demás diálogos.
- **Verificación:** revisión de los demás diálogos de confirmación; `node --check`.

## Ciclo 65: hacer ciencia, no ser científico (2026-12-18)

- **Fuentes:**
  - Rhodes, Leslie, Yee & Saunders 2019, *Psychological Science* 30(3): presentar la ciencia como algo que se HACE («vamos a hacer ciencia») y no como una identidad («ser científicos») hizo que las niñas siguieran jugando un juego de ciencia tras equivocarse; en un estudio, abandonaron un 56 % menos. En los niños el efecto fue más variable. Los estudios fueron con niños pequeños; a los 12 o más años la evidencia es menor, pero el cambio no cuesta nada.
  - Lei et al. 2019 (misma línea).
  - Mueller & Dweck 1998: elogiar la capacidad («eres listo») baja la persistencia tras un fracaso; elogiar el proceso la sube (base del ciclo 1).
- **Auditoría:** se buscó en todo el texto «be a scientist», «a natural», «genius», «talented» y similares. Hubo dos casos:
  - una frase del ciclo 57: «My daughter wants to be a scientist now» pasa a «My daughter has started doing experiments of her own…»;
  - el elogio de Darwin «You have a naturalist's eye» pasa a «You looked closely before you answered: that is how naturalists work».
- **Verificación:** la búsqueda no encuentra más casos; `node --check`.

## Ciclo 66: quién hace ciencia en los libros (2026-12-18)

- **Fuentes:**
  - Miller, Nolla, Eagly & Uttal 2018, *Child Development*: metaanálisis de 78 estudios «dibuja a un científico» de cinco décadas. Los niños dibujan cada vez más científicas, siguiendo lo que ven en los medios, y el estereotipo masculino se fortalece con la edad.
  - Dasgupta & Asgari 2004: ver modelos femeninos contraestereotípicos reduce el estereotipo automático.
- **Auditoría:** las bibliotecas nombraban a unos 17 científicos reales. Solo 2 eran mujeres (Rosalind Franklin y Marie-Anne Paulze Lavoisier) y casi todos eran europeos.
- **Cambio:** cinco libros nuevos. Cada uno enseña un paso del método del juego, no solo una biografía:
  - **Física:** *Is the Mirror Fair?*, Chien-Shiung Wu. En 1957 su experimento con cobalto rompió una «ley» que todos daban por cierta; Lee y Yang ganaron el Nobel y ella no. Lección: hasta lo que todos creen es una hipótesis.
  - **Física:** *The Dark Room*, Ibn al-Haytham. En El Cairo, hace mil años, decidió con experimentos de luz en un cuarto oscuro cómo vemos. Lección: diseñar una prueba que solo una idea puede pasar.
  - **Biología:** *Genes That Jump*, Barbara McClintock. Descubrió los transposones en el maíz, fue incomprendida en 1951 y recibió el Nobel en 1983. Lección: la VARIACIÓN revela mecanismos; ser rechazado no es estar equivocado (enlaza con el ciclo 62).
  - **Matemática:** *The Rose Diagram*, Florence Nightingale. Registros de muertes en Crimea y el diagrama de área polar; primera mujer elegida en la Royal Statistical Society (1858). Lección: un gráfico honesto cambia decisiones.
  - **Matemática:** *Check the Machine*, Katherine Johnson. Calculista de la NASA, en un grupo segregado al principio. En 1962 John Glenn pidió que ella verificara a mano los números de la computadora. Lección: la verificación independiente es REPLICACIÓN.
- Van en los estantes de su disciplina y no en el de historia, porque con ocho libros la lista de historia se salía de la pantalla.
- **Exactitud:** fechas y hechos verificados. Se evitan citas textuales y las leyendas dudosas (por ejemplo, la locura fingida de al-Haytham).
- **Verificación:** captura del estante de matemática (6 libros, cabe) y del libro de Wu en el lector.

## Ciclo 67: el plan de mañana (2026-12-18)

- **Fuentes:**
  - Gollwitzer & Sheeran 2006, metaanálisis de 94 estudios: un plan con la forma «cuando pase X, haré Y» (intención de implementación) mejora claramente el cumplimiento de metas (d ≈ 0,65), porque la situación misma dispara la acción;
  - Zimmerman 2002: el ciclo de autorregulación del aprendizaje empieza con la planificación, antes de actuar y de reflexionar. El resumen del ciclo 53 ya cubría la reflexión; faltaba el plan.
- **Cambio:**
  - **Al atardecer,** después del resumen del día, aparece «A PLAN FOR TOMORROW?» con las tres preguntas abiertas más avanzadas (especie y comportamiento) y NO PLAN.
  - El «entonces» depende de en qué punto estás: si ya tienes una idea, probarla donde discrepa de una rival; si tienes notas, buscar qué tienen en común; si no, juntar notas cambiando UNA cosa a la vez.
  - **Al amanecer,** una sola vez: «TODAY'S PLAN: WHEN you meet a Pavar, THEN test it where your idea and a rival idea DISAGREE (its feeding).»
  - **Al encontrar la especie del plan,** aparece el aviso «Your plan: a Pavar!» (una vez por día). Si la regla ya quedó resuelta, el plan se borra solo.
  - Todo va al registro, sin puntaje.
- **Verificación:**
  - captura del menú;
  - al elegir, el plan se guarda y se confirma;
  - al día siguiente, el recordatorio sale una vez;
  - el encuentro con la especie se marca una vez.

## Ciclo 68: más de una forma de jugar (2026-12-18)

- **Fuentes:**
  - las Game Accessibility Guidelines («admitir más de un dispositivo de entrada», «permitir jugar con una mano»);
  - las Xbox Accessibility Guidelines (entrada);
  - Yuan, Folmer & Harris 2011, la revisión de accesibilidad en juegos que ya usamos en el ciclo 53.
- **Auditoría:** el teclado ya tenía dos juegos de teclas (flechas o WASD, Z/ESPACIO/J para A, X/ESC/K para B), pero:
  - B y START quedaban lejos de la mano izquierda;
  - no había mando.
- **Cambio:**
  - Q = B y E = START. Con la mano izquierda sola: WASD + ESPACIO + Q + E + SHIFT. Con la derecha sola: flechas + J + K + ENTER.
  - **Mando estándar (Gamepad API):**
    - la cruceta o la palanca izquierda mueven;
    - los botones de abajo y de la izquierda hacen A, y los de la derecha y de arriba hacen B;
    - START abre el menú, SELECT el mapa y los gatillos superiores corren (respetan RUN como interruptor);
    - se lee una vez por cuadro (`input.poll` desde `main.js`).
- **Verificación con un mando simulado:**
  - la palanca mueve 2 casillas y al soltarla se detiene;
  - START abre el menú y B lo cierra.

## Ciclo 69: todos los controles a la vista (2026-12-18)

- **Fuentes:**
  - la sexta heurística de Nielsen (1994): reconocer en lugar de recordar;
  - las Game Accessibility Guidelines, que piden «dar el detalle de todos los controles».
  - Con el ciclo 68 hay muchas formas de jugar, y no sirven si nadie sabe que existen.
- **Cambio:** CONTROLS en OPTIONS abre una tarjeta de una sola pantalla con:
  - mover y correr;
  - A y B, el menú, el mapa y el sonido;
  - las dos variantes a una mano;
  - el mando.

  Las palabras clave van resaltadas con la señalización del ciclo 54. Se cierra con A o B y vuelve a OPTIONS.
  - El primer intento fue un diálogo: con texto grande daba 10 páginas, por eso se hizo una tarjeta.
- **Verificación:** captura de la tarjeta completa.

## Ciclo 70: quién habla (2026-12-18)

- **Fuentes:** las Game Accessibility Guidelines y las guías de subtítulos de la BBC piden indicar quién habla. Sin eso, quien lee despacio o usa texto grande no sabe si una línea es de un habitante, de Darwin o del propio juego.
- **Cambio:**
  - `game.say(pages, cb, speaker)` y `DialogScene` aceptan un hablante, que se dibuja en una pestaña sobre el cuadro.
  - **Habitantes:** un nombre inventado, siempre el mismo para la misma persona, seguido del nombre del pueblo.
  - **Viajeros:** el nombre que ya tenían y su oficio.
  - **Residentes de los interiores:** un nombre.
  - Los mensajes del juego no llevan pestaña, así se distinguen de las personas.
- **Nombres:** nuevo `gen/people.js` con `personName`. Arma 2 o 3 sílabas neutras a partir de la semilla de la persona y no imita ninguna cultura real (ejemplos: Domo, Peza, Jolon, Midin).
- **Error corregido en el camino:** el archivo se creó primero como `gen/names.js` y pisó el generador de nombres de lugares que ya existía. Se restauró desde git antes de hacer commit y la función nueva pasó a `people.js`.
- **Verificación:** captura de la pestaña «Raler · Nether Suncross» sobre el diálogo.
- **Darwin:** sus diálogos llevan «Charles Darwin». En el primer encuentro dice «???», porque todavía no se presentó.

## Ciclo 71: hablarlo en casa (2026-12-18)

- **Fuentes:**
  - Jant, Haden, Uttal & Babcock 2014, *Child Development*: en un museo, a las familias se les asignó al azar usar tarjetas con preguntas que invitan a elaborar. Lo aprendido llegó a las conversaciones en casa.
  - Pagano, Haden, Uttal & Cohen 2019, *Science Education*: recordar en familia lo que se hizo extiende el aprendizaje.
  - Fiorella & Mayer 2013 y 2014: explicarle a otro (aprender enseñando) mejora la comprensión. Es el efecto protegido del ciclo 5, ahora con personas reales.
- **Cambio:**
  - `countEncounter(st, sp)` recuerda la última criatura del día.
  - El resumen del atardecer agrega una de tres variantes, por ejemplo: «TALK ABOUT IT: tonight, describe the Shiveling to someone at home and ask them to guess its rule. Then tell them how you would TEST their guess.»
  - Las otras dos variantes: preguntar qué probaría la otra persona primero, y explicar algo que notaste y algo que aún no sabes.
  - No se pide nada a cambio y no tiene puntaje.
- **Verificación:** el resumen de un día con un encuentro incluye la línea con el nombre de la criatura.

## Ciclo 72: tus propias marcas en el mapa (2026-12-18)

- **Fuentes:**
  - Darken & Sibert 1996, «Wayfinding strategies and behaviors in large virtual worlds» (CHI): en mundos grandes la gente se pierde, y la ayudan el mapa, los puntos de referencia y la posibilidad de dejar sus propias marcas;
  - Chen & Stanney 1999: modelo de ayudas para orientarse.
  - Además, la ciencia de campo es anotar DÓNDE: lo dice uno de los investigadores errantes del juego.
- **Cambio:**
  - En el mapa, START abre un menú para marcar el punto donde estás con una de cuatro etiquetas de color: NEST (bermellón), CAMP (azul), RARE ONE (violeta) o COME BACK (verde azulado). También permite quitar la marca más cercana, indicando a qué distancia está.
  - Hay un máximo de 12 marcas: al pasar el límite se va la más vieja. Se guardan en la partida (`st.pins`).
  - Las marcas fuera de la vista se dibujan como una flecha de su color en el borde, apuntando hacia ellas.
  - La barra inferior ahora dice «A:zoom START:pins B:close». La semilla pasó a una etiqueta pequeña, «WORLD n», arriba a la izquierda: es el único lugar donde se ve, y sirve para compartir mundos.
  - Las etiquetas de las marcas llevan fondo claro, como las de los pueblos.
  - Con CALM VISUALS, el marcador del jugador queda fijo (ciclo 60).
- **Verificación:** captura con una marca cercana con etiqueta, una flecha ▶ hacia una marca lejana al este y una ▲ hacia otra al norte; el menú ofrece quitar la más cercana.

## Ciclo 73: primero la idea, después la palabra (2026-12-18)

- **Fuentes:**
  - Brown & Ryoo 2008, «Teaching science as a language: a "content-first" approach to science teaching», *Journal of Research in Science Teaching*: los alumnos que aprendieron las ideas primero con lenguaje cotidiano y después los términos científicos entendieron mejor que quienes recibieron todo junto;
  - Brown & Spang 2008, «Double talk»: el vocabulario técnico es una barrera aparte de la idea.
- **Cambio:** un libro nuevo en el estante de método, *Words Scientists Use* («The idea first, then its name»). Tiene 17 términos que el juego usa, en cuatro capítulos, y cada entrada tiene la forma «idea con palabras de siempre: TÉRMINO»:
  - **IDEAS:** hipótesis, predicción, rival, ley;
  - **TESTS:** variable, controlar, prueba arriesgada, contraejemplo;
  - **DATA:** observación, muestra y n, variante, correlación;
  - **CHECKS:** revisión por pares, replicación, calibración, crédito y citas.

  Cierra con IN THE FIELD: decir la idea con tus palabras antes que el término.
- **Lector:** el texto de los libros ahora resalta en azul las palabras en MAYÚSCULAS (la señalización del ciclo 54). Así el término nombrado salta a la vista en todos los libros.
- **Verificación:** el estante de método tiene 7 libros y cabe en pantalla; captura del capítulo IDEAS con los términos en azul.

## Ciclo 74: privacidad de lo que se envía (2026-12-18)

- **Fuentes:**
  - el *Age Appropriate Design Code* del ICO (2020), estándar 8: recoger y guardar solo lo mínimo necesario;
  - COPPA (EE. UU., 16 CFR 312): el correo y el teléfono de un menor cuentan como datos personales;
  - los términos de GitHub exigen tener 13 años o más.
- **Auditoría:**
  - el formulario ya avisaba «Please do not write personal data» y solo enviaba el texto, la versión y el lugar del juego, sin nombre del jugador ni partida;
  - pero los niños escriben su correo igual;
  - y la opción de GitHub publica en abierto.
- **Cambios:**
  - `scrub()` reemplaza los correos por [email removed], los números de 7 o más dígitos por [number removed] y los enlaces por [link removed]. Se aplica antes de enviar y también en la copia local.
  - Los números de juego no se tocan (por ejemplo «12 creatures» o «43,48»), y tampoco la semilla escrita después de «world» o «seed», que sirve para reportar errores.
  - Si se borró algo, el mensaje de confirmación lo dice.
  - El pie del formulario separa las dos vías: el envío privado, y «Ctrl+G: PUBLIC post on GitHub (needs an account, age 13+)».
- **Verificación:** seis casos de prueba (correo, dos teléfonos, enlaces, semillas con «WORLD» y «seed», y números del juego), todos correctos; captura del pie del formulario.

## Ciclo 75: ayuda justo a tiempo (2026-12-18)

- **Fuentes:**
  - Andersen, O'Rourke, Liu, Snider, Lowdermilk, Truong, Cooper & Popović 2012, CHI: en un experimento a gran escala, los tutoriales largos al principio casi no sirvieron; la ayuda en contexto, cuando se usa algo por primera vez, sí ayudó en juegos complejos;
  - el principio de preentrenamiento de Mayer: conocer las piezas antes de usarlas.
- **Problema:** el menú tiene 12 opciones y algunas se confunden. JOURNAL es tu diario, mientras que JOURNALS son revistas con papers de otros.
- **Cambio:** `MENU_HELP` tiene una línea para JOURNAL, QUESTIONS, JOURNALS, QUESTS, CAREER y FARMS.
  - La primera vez que eliges una de ellas sale esa línea y luego se abre la pantalla.
  - Las veces siguientes se abre directo (`once`).
  - El cuerpo del menú pasó a `openMenuItem`.
- **Verificación:**
  - JOURNALS muestra la ayuda y al cerrarla abre la biblioteca;
  - la segunda vez se abre directo;
  - MAP, que no tiene ayuda, se abre directo.

## Ciclo 76: nunca solo sonido (2026-12-18)

- **Fuentes:**
  - las Game Accessibility Guidelines: ninguna información esencial debe transmitirse solo con sonido, porque hay jugadores sordos o con hipoacusia y gente que juega sin volumen en clase;
  - WCAG 1.3.3: no depender de un solo sentido.
  - Es la contracara del ciclo 56 (nunca solo color).
- **Auditoría:** el juego usa 85 efectos de sonido: item 32, blip 29, fanfare 12, confirm 8 y no 4. Se revisaron los cuatro «no».
  - El del microscopio, el de las becas y el de las hipótesis contradichas ya iban con texto.
  - Al crear el personaje con el nombre vacío, en cambio, solo sonaba un pitido y no pasaba nada más.
- **Cambio:**
  - con el nombre vacío ahora aparece en bermellón «Type at least one letter first.»;
  - la misma pantalla dice «A nickname is fine!» (minimización de datos, ciclo 74): no hace falta escribir el nombre real.
- **Verificación:** captura con el aviso tras enviar un nombre vacío.

## Ciclo 77: volver al error del que estabas seguro (2026-12-18)

- **Fuentes:**
  - Butterfield & Metcalfe 2001: los errores cometidos con mucha confianza se corrigen MEJOR que los dudosos, si después hay retroalimentación (efecto de hipercorrección);
  - Metcalfe 2017, «Learning from errors» (*Annual Review of Psychology*): equivocarse y corregirse ayuda a aprender, siempre que el error se vuelva a ver.
  - El ciclo 11 ya comparaba la confianza con el resultado; faltaba volver al caso.
- **Cambio:**
  - **En el rechazo:** si la confianza declarada era FAIRLY o VERY SURE, se guarda `rec.retest`: el caso, lo que pasó y lo que decía la idea vieja.
  - **En el próximo encuentro** con esa especie en ese puzzle, la introducción agrega en una página «REMEMBER? Last time you were sure, but a reviewer found this case: green berry 1. What did the Pavar do? (Think first, then press A.)». En la página siguiente: «It was: EATS. Your old idea said: NO.»
  - Sale una sola vez, sin puntaje, y queda en el registro.
- **Verificación:** con una afirmación equivocada marcada VERY SURE, la revisión guarda el caso. En el siguiente encuentro con el Pavar (alimentación), pregunta y respuesta quedan en páginas separadas y después el caso se borra.

## Ciclo 78: afirmación, evidencia, razonamiento (2026-12-18)

- **Fuentes:**
  - McNeill, Lizotte, Krajcik & Marx 2006, *Journal of the Learning Sciences*: enseñar la estructura de una explicación científica (afirmación, evidencia, razonamiento) mejoró las explicaciones escritas de los estudiantes, sobre todo cuando el andamio se retiraba poco a poco;
  - McNeill & Krajcik 2008;
  - el desvanecimiento de los ejemplos resueltos del ciclo 7 (Renkl & Atkinson 2003).
- **Cambio:** en los tres primeros papers aceptados, después de ACCEPTED se agrega «YOUR PAPER, IN THREE PARTS» con datos reales del jugador:
  - **CLAIM:** la regla;
  - **EVIDENCE:** cuántas notas, sobre cuántos individuos y cuántas fueron pruebas arriesgadas;
  - **REASONING:** si hubo pruebas arriesgadas, «encajó en todos los casos, incluso donde las ideas rivales predecían otra cosa». Si no las hubo, lo dice con honestidad y sugiere hacerlas.
  - Desde el cuarto paper el andamio ya no aparece.
- **Prueba de regresión** (después de los ciclos 54 a 77): el piloto automático jugó unos 80 segundos (seis encuentros y una afirmación lista para revisión) sin ningún error en la consola.
- **Verificación:** con una afirmación correcta de 7 notas, 3 individuos y 3 pruebas arriesgadas, aparece «YOUR PAPER, IN THREE PARTS. CLAIM: Eats leaves and fruit. EVIDENCE: 7 notes on 3 individuals, 3 of them risky tests…».

## Ciclo 79: contraste suficiente (2026-12-18)

- **Fuentes:**
  - WCAG 2.x, criterio 1.4.3: el texto necesita un contraste de al menos 4,5:1 con su fondo;
  - las Game Accessibility Guidelines («usar contraste suficiente»).
  - En un juego de píxeles con letra chica esto importa aún más: baja visión, pantallas con brillo bajo, proyectores en clase.
- **Medición** (contraste contra el papel #f8f4e8, fórmula de luminancia relativa de WCAG):
  - INK 13,4 y ACCENT 5,9: bien;
  - MUTED #9a9488, el gris de todas las pistas: **2,74**;
  - azul #3d7fd6: 3,67; verdes #3a8a3a y #2e8a4a: 3,9; gris verdoso #6a7a70: 4,1; ocre #a06a10: 4,2; bermellón #c84e00: 4,2.
- **Cambio:** cada color se oscureció manteniendo el tono y la saturación (HLS) hasta llegar al menos a 4,6:1:
  - MUTED pasa a #736e62;
  - #3d7fd6 a #2a6dc6, #3a8a3a a #357d35, #2e8a4a a #2a7d43, #6a7a70 a #637268, #a06a10 a #97640f y #c84e00 a #bb4900.
  - Se cambió en `ui.js` y en las escenas, incluidas tres copias locales de MUTED.
  - NO se tocaron los colores del dibujo de sprites ni los rellenos de los puzzles, porque no son texto.
- **Verificación:** todos los archivos pasan `node --check`; captura de la biblioteca con el gris nuevo, legible.

## Ciclo 80: errores que ayudan (2026-12-18)

- **Fuentes:**
  - la heurística 9 de Nielsen (1994): los mensajes de error deben decir en lenguaje simple qué pasó y sugerir una solución;
  - Shneiderman: el sistema debe ofrecer un manejo de errores sencillo.
- **Auditoría:** se revisaron todos los mensajes de fallo del juego.
  - Casi todos ya explicaban y sugerían; por ejemplo, «You can't afford that. Publish papers or apply for a grant!».
  - Fallaba el más importante: «Saving failed!», sin causa ni salida.
  - Peor: si el AUTOguardado fallaba, solo quedaba un aviso en la consola. El jugador creía que su avance estaba a salvo, aunque la marca SAVED ✓ del ciclo 63 no aparecía.
- **Cambio:** nuevo `SAVE_FAILED` en `save.js`, en dos páginas:
  - qué pasó: «SAVING DID NOT WORK»;
  - una causa probable: ventana privada o almacenamiento lleno;
  - qué hacer: el avance sigue mientras la pestaña esté abierta; jugar en una ventana normal o liberar espacio y volver a guardar.

  Lo usa SAVE del menú, y también el autoguardado, una vez por sesión.
- **Verificación:** con `localStorage.setItem` bloqueado a propósito, el autoguardado muestra el aviso una vez y no lo repite (el otro diálogo que apareció era el aviso de lluvia).

## Ciclo 81: frases de una idea (2026-12-18)

- **Fuentes:**
  - el principio de segmentación de Mayer (2009, 2021): presentar la información en partes que el aprendiz pueda manejar;
  - las guías de lenguaje claro (*plain language*): una idea por frase;
  - la fórmula Flesch-Kincaid, usada solo como medida gruesa.
- **Medición:** un script extrajo los textos en prosa del código (cadenas de 40 caracteres o más, sin código):
  - 3.333 frases con 4 palabras o más;
  - 10,1 palabras por frase y 1,42 sílabas por palabra, lo que da un **grado 5,1**, cómodo para el público de 12 años o más;
  - 28 frases pasaban de 25 palabras y 9 de 30.
- **Cambio:** las seis frases más largas que ve el jugador, de 31 a 38 palabras, se partieron en dos o tres frases, sin cambiar el contenido:
  - la meta para establecer una regla;
  - el favor de los pueblos asociados;
  - el panel de referencia del estudio de ADN;
  - las especiaciones en el libro de las familias;
  - el ADN humano solo con estudio consentido;
  - qué son PARTES y ESENCIAS.
- **Verificación:** `node --check` pasa en los archivos tocados.

## Ciclo 82: ¿dónde estaba? (2026-12-18)

- **Fuentes:**
  - Altmann & Trafton 2002 («Memory for goals»): las metas que dejamos abiertas decaen en la memoria, y retomar una tarea interrumpida es más rápido y con menos errores si hay una pista de la meta;
  - Iqbal & Horvitz 2007 (CHI): después de una interrupción la gente tarda mucho en volver, y las pistas para retomar ayudan;
  - Game Accessibility Guidelines: ofrecer un recordatorio del objetivo actual, sobre todo para jugadores que juegan en sesiones cortas o con dificultades de memoria.
  - Con los recordatorios de descanso del ciclo 59, que invitan a parar, hace falta también ayudar a volver.
- **Cambio:** nueva función `welcomeBack(st)` en `flow.js`, que se llama al CONTINUAR. Arma una página con:
  - las ideas en prueba (hasta dos);
  - las afirmaciones listas para una FIELD STATION;
  - el plan del ciclo 67, si sigue pendiente.

  Termina con «(Your JOURNAL has the details.)». Si no hay nada abierto, no dice nada.
- **Verificación:** con una idea abierta, una afirmación y un plan, al continuar aparece «WELCOME BACK. Last time you were testing an idea about the Pavar feeding; your claim on the Wasanut feeding is ready for a FIELD STATION; your plan was to look for a Pavar.» En una partida sin nada abierto no aparece.

## Ciclo 83: dos maneras de ver la misma evidencia (2026-12-18)

- **Fuentes:**
  - Ainsworth 2006 (marco DeFT): una segunda representación ayuda cuando muestra algo que la primera oculta;
  - Lehrer & Schauble 2004 y Tabak & Reiser 2008: cuando los estudiantes organizan sus datos (agrupar, contar), los patrones y las excepciones se ven mejor que en una lista cronológica.
- **Problema:** la pantalla de hipótesis mostraba solo las 10 últimas notas. Con 20 notas, la mitad de la evidencia quedaba fuera de vista, y un caso repetido o contradictorio no se distinguía.
- **Cambio:** en esa pantalla, ◀▶ alterna entre la LISTA de siempre y una TABLA:
  - agrupa todas las notas por caso, sin contar las variantes marcadas;
  - cuenta cada resultado («EATS x2»);
  - pone primero los casos con resultados que chocan («EATS NO»), y en la cabecera dice cuántos casos hay y cuántos se ven.
  - La pista «<>: table» aparece arriba a la derecha.
  - Si el nombre del caso choca con los resultados, se escribe con letra más chica.
- **Verificación:** captura con 20 notas, 16 casos y un caso contradictorio arriba; los resultados no se tapan.

## Ciclo 84: leer en voz alta (2026-12-18)

- **Fuentes:**
  - Wood, Moxley, Tighe & Wagner 2018: metaanálisis de 22 estudios. El texto a voz mejora la comprensión lectora de estudiantes con dificultades de lectura (d ≈ 0,35);
  - las Game Accessibility Guidelines piden ofrecer salida de voz para el texto en pantalla.
  - El juego es casi todo texto, así que la lectura era la barrera más grande que quedaba. El texto grande del ciclo 61 ayuda, pero no basta.
- **Cambio:**
  - **`prefs.js`:** pref `speak` (apagada por defecto) y las funciones `canSpeak()`, `speak(text)` y `hush()`, que usan la Web Speech API del navegador, local, sin enviar nada.
    - Las palabras de 4 letras o más en MAYÚSCULAS (el énfasis del ciclo 54) se pasan a minúsculas para que la voz no las deletree. Las siglas cortas como DNA se mantienen.
    - Se quitan los símbolos ▲▼◀▶✓.
    - El ritmo sigue la velocidad de texto (0,85 a 1,3).
  - **`dialog.js`:** lee cada página una vez al aparecer y calla al cerrar el diálogo.
  - **OPTIONS:** nueva fila READ ALOUD. Si el navegador no tiene voz, lo explica y sugiere el lector de pantalla del dispositivo. El menú sube 6 px para que entren las 9 filas.
- **Verificación:** con `speechSynthesis.speak` interceptado, la página se dice una sola vez como «Take your notes to a field station. The DNA swab is ready.». Captura de OPTIONS con las 9 filas dentro del recuadro.

## Ciclo 85: prueba de regresión (2026-12-18)

- **Por qué:** desde el ciclo 54 se tocaron casi todas las escenas: colores, diálogo, menú, encuentros, guardado y pantalla de inicio. Los ciclos se probaron uno por uno, pero no juntos en una partida real.
- **Cómo:** el piloto automático de `tools/autopilot.js` jugó una partida nueva con el mundo 2027 y la velocidad de texto en INSTANT. Antes se interceptaron `console.error`, `window.onerror` y las promesas rechazadas.
- **Resultado:**
  - unos 2,5 minutos de juego, 109 pasos y 10 encuentros (alimentación y hábitat);
  - una afirmación revisada y aceptada en la estación de campo (paper 1);
  - visitas al mercado, al laboratorio de biotecnología y a la estación de pruebas;
  - **0 errores.**
  - Junto con la partida del ciclo 78 (semilla 4242, unos 80 s, 0 errores), cubre el camino principal del juego.

## Ciclo 86: pistas que crecen solo si las pides (2026-12-18)

- **Fuentes:**
  - Wood & Wood 1999: la tutoría contingente funciona mejor. Se da poca ayuda primero y más solo si el aprendiz sigue atascado; después se vuelve a retirar;
  - Aleven et al. 2003: los entornos de aprendizaje ayudan más cuando la ayuda es fácil de pedir y está graduada, de la pista general a la concreta.
  - El juego guiaba mucho la primera vez (ciclos 4 y 7), pero quien se atascaba más tarde no tenía a quién preguntar.
- **Cambio:** en la pantalla de hipótesis, START pide una pista. Cada pedido dice un poco más:
  1. «4 ideas still fit all your notes. Which test would make them DISAGREE?»
  2. «Compare these two: "Eats leaves; size 3 max" and "Eats leaves and fruit".»
  3. «Try green berry 1. The first idea says NO, the second says EATS. Whatever happens, one of them falls.» El caso se busca entre todas las entradas del puzzle.
  - Hay casos especiales para cuando queda una sola idea («pruébala donde las tachadas decían otra cosa») o ninguna («¿hay VARIANTES?»).
  - La línea de ayuda de la pantalla dice «START: hint».
  - Las pistas NO se registran como evidencia ni bajan nada: pedir ayuda es parte de investigar.
- **Verificación:** los tres pasos, con el Pavar y 4 ideas en pie.

## Ciclo 87: la tarjeta de controles al día (2026-12-18)

- **Fuentes:** Nielsen 1994, heurísticas 6 (reconocer antes que recordar) y 10 (ayuda y documentación); Game Accessibility Guidelines («dar el detalle de todos los controles»).
- **Problema:** los ciclos 72 (marcas en el mapa), 83 (tabla de notas) y 86 (pistas) agregaron teclas que solo se anunciaban en su propia pantalla. La tarjeta CONTROLS del ciclo 69, que promete «todo en un lugar», ya no estaba completa.
- **Cambio:** nueva línea «ON SOME SCREENS: START gives a HINT (hypotheses) or places PINS (map). LEFT/RIGHT shows your notes as a TABLE.». El espacio entre bloques baja de 3 a 2 px para que la tarjeta siga cabiendo en una sola pantalla.
- **Verificación:** captura de la tarjeta con las seis secciones; «A or B: close» no se tapa.

## Ciclo 88: mirar atrás antes de parar (2026-12-18)

- **Fuentes:**
  - Zimmerman 2002: el aprendizaje autorregulado tiene tres fases (planificar, actuar y reflexionar), y la reflexión alimenta el plan siguiente;
  - Bannert & Reimann 2012: las indicaciones breves de reflexión mejoran el aprendizaje en entornos abiertos;
  - Di Stefano, Gino, Pisano & Staats 2016: unos minutos de reflexión después de practicar mejoraron el rendimiento más que practicar ese mismo tiempo.
  - El plan del ciclo 67 cubre el «planificar» y el regreso del ciclo 82 el «retomar»; faltaba cerrar la sesión.
- **Cambio:**
  - **`save.js`:** `sittingStart(game)` toma una foto (especies, notas, papers) la primera vez que se crea el mapa en esta sesión. `sittingSummary(game)` compara con ella.
  - **SAVE del menú:** después de «Your journey has been saved.» agrega, por ejemplo, «THIS SITTING: 1 new species, 3 new notes, 1 paper accepted. Before you stop, think: what would you test first next time?».
  - Si no hubo avance, no dice nada. El guardado automático no la muestra.
- **Verificación:** sin avance devuelve [], y con una especie, 3 notas y un paper, el texto de arriba.

## Ciclo 89: la voz también en la biblioteca (2026-12-18)

- **Fuentes:** las del ciclo 84. Si la voz cubre solo los diálogos, el jugador que la necesita queda fuera de los libros, que son justamente donde está el contenido más largo: biografías, glosario, explicaciones.
- **Cambio:** `ReaderScene`, que muestra los libros de la biblioteca y los documentos del creador, llama a `speak()` una vez por sección cuando se abre. Lee el nombre de la sección y las líneas sin las marcas de estilo (#, +, !). Al cerrar, `hush()` detiene la voz.
- **Verificación:** con la voz interceptada, el libro de Wu leyó «A LAW. Left and right. For a long time physicists took it for granted…». Al pasar a la segunda sección leyó «THE test. Cold cobalt. Chien-Shiung Wu…». Al cerrar con B se llamó a `cancel()` una vez.

## Ciclo 90: la voz también en la prueba (2026-12-18)

- **Fuentes:**
  - Buzick & Stone 2014 y Li 2014: dos metaanálisis sobre leer en voz alta como acomodación en pruebas. Ayuda sobre todo a estudiantes con dificultades de lectura, porque así la prueba mide lo que saben y no cuánto les cuesta leer.
  - Es justo el caso del autodiagnóstico: sus respuestas son evidencia para el perfil ECD, y una barrera de lectura la sesgaría.
- **Revisión previa:** la prueba ya daba retroalimentación elaborada (respuesta correcta y explicación de cada ítem), así que no faltaba eso. Faltaba la voz, porque `TestScene` dibuja su propia pantalla y no usa el diálogo.
- **Cambio:** `voice()` en `TestScene` habla una vez por estado:
  - la pregunta, con «Option 1… Option 2…»;
  - la respuesta: «Correct!», o «Not quite. The answer is: …», y luego la explicación;
  - el resultado final.
  - `hush()` al salir.
- **Verificación:** con la voz interceptada, la pregunta se leyó con sus 4 opciones («Question 1. How do you collect DNA? Option 1: Read a book. …») y, tras una respuesta equivocada, «Not quite. The answer is: Choose sample in an encounter… Swab during an encounter, then sequence at a field station.».

## Ciclo 91: la voz donde más se lee (2026-12-18)

- **Fuentes:** las del ciclo 84, más una auditoría de cobertura. Una opción de accesibilidad que funciona en unas pantallas y en otras no es casi peor que no tenerla: el jugador confía en ella y se queda sin ayuda justo en el momento clave.
- **Auditoría:** se buscaron las escenas que paginan texto por su cuenta en lugar de usar `DialogScene`.
  - `encounter.js` (`say` / `nextMsg`): observaciones, notas de campo, predicciones y veredictos, el centro del juego;
  - `code.js`: visor de código fuente, no es prosa, así que queda fuera;
  - ya cubiertos en los ciclos 84, 89 y 90: diálogos, libros y documentos, y la prueba.
- **Cambio:** `nextMsg()` llama a `speak(this.msg)` en cada página nueva. Cada página nueva interrumpe la anterior, igual que en el diálogo.
- **Verificación:** con la voz interceptada y un Pavar, se leyeron «Field note: the Pavar is active by day.» y la página siguiente, una vez cada una.

## Ciclo 92: menús que se escuchan (2026-12-18)

- **Fuentes:**
  - Game Accessibility Guidelines: si hay salida de voz, los menús también deben poder usarse con ella;
  - WCAG 4.1.2: cada control debe exponer su nombre y su estado.
  - Con los ciclos 84 y 89 a 91 se oía todo el texto, pero no las opciones. Quien depende de la voz podía oír una pregunta y no saber qué podía elegir.
- **Cambio:** `ChoiceScene`, que usan todos los menús del juego, llama a `speak()` cuando cambia la opción bajo el cursor. La primera vez agrega cuántas opciones hay («12 choices. journal»). Con READ ALOUD apagado no cambia nada.
- **Verificación:** con la voz interceptada, al abrir el menú se oyó «12 choices. journal», y al bajar una opción, «questions».

## Ciclo 93: el encuentro, navegable de oído (2026-12-18)

- **Fuentes:** las del ciclo 92. La misma auditoría del ciclo 91, aplicada ahora a los menús: el encuentro tiene dos listas propias que `ChoiceScene` no cubre.
- **Cambio:**
  - **Menú de acciones:** al cambiar la acción marcada dice su nombre («sample»). La primera vez agrega la paciencia que queda («Patience 6. observe»), porque en pantalla es una barra que no se oye.
  - **Lista de hipótesis:** dice la idea marcada; si ya fue descartada, empieza con «Crossed out:», ya que en pantalla se ve tachada.
  - Ambas vuelven a hablar al regresar a esa pantalla.
- **Verificación:** con la voz interceptada se oyó «Patience 6. observe», luego «sample» (el menú es de dos columnas: abajo salta dos) y luego «Eats leaves and fruit» en la lista de hipótesis.

## Ciclo 94: diseñar una prueba de oído (2026-12-18)

- **Fuentes:** las del ciclo 92. WCAG 4.1.2 pide exponer no solo el nombre de un control, sino también su valor.
- **Cambio:** en la pantalla TEST, cada vez que cambia la fila marcada o su valor, se dice «etiqueta: valor». La primera vez empieza con «Design your test.». Al probar o salir se reinicia.
- **Resultado:** con los ciclos 84 y 89 a 94, READ ALOUD cubre diálogos, libros, prueba, mensajes del encuentro, menús, acciones, hipótesis y diseño de pruebas. Todo el ciclo de indagación se puede seguir con la voz.
- **Verificación:** con la voz interceptada se oyó «Design your test. food: berry», luego «food: seed» (derecha) y luego «colour: green» (abajo).

## Ciclo 95: quién habla, también de oído (2026-12-18)

- **Fuentes:**
  - WCAG 1.3.1: la información que la pantalla da con la forma o la posición, como una pestaña con un nombre, debe estar disponible también para quien no la ve;
  - Game Accessibility Guidelines: los subtítulos deben indicar quién habla.
- **Cambio:** cuando el diálogo tiene hablante, la voz antepone el nombre en la primera página. El separador «·» de la pestaña se lee como una coma: «Raler, Nether Suncross: Good morning!». Los carteles y textos sin hablante se leen igual que antes.
- **Verificación:** con la voz interceptada se oyó «Raler, Nether Suncross: Good morning! The tide is low today.» y, sin hablante, «A sign: field station ahead.».

## Ciclo 96: los avisos que se van solos (2026-12-18)

- **Fuentes:**
  - WCAG 2.2.1: el contenido que desaparece por tiempo puede perderse si uno lee lento;
  - WCAG 4.1.3: los mensajes de estado deben llegar a quien usa tecnología de apoyo, aunque no tengan el foco;
  - Game Accessibility Guidelines.
- **Cambio:** `showBanner()` del mapa, que se usa para el nombre del pueblo al entrar, el amanecer y el atardecer, la estación nueva, el plan del ciclo 67, «Back on land» y los avisos de tecnología, granjas y comunidad, llama ahora a `speak()`. Con READ ALOUD apagado no cambia nada.
- **Verificación:** con la voz apagada, un cartel no dijo nada; con la voz prendida, «Dawnbrook» se dijo una vez.

## Ciclo 97: prueba de regresión con la voz prendida (2026-12-18)

- **Por qué:** los ciclos 84 y 89 a 96 metieron llamadas a `speak()` en el diálogo, los menús, los libros, la prueba, los encuentros y los carteles. Cada una se probó sola; faltaba ver que juntas no rompieran una partida, sobre todo con muchas páginas seguidas y el texto en INSTANT.
- **Cómo:** se interceptó `speechSynthesis.speak` para contar las frases sin reproducir audio. Luego se prendió READ ALOUD y el piloto automático jugó el mundo 7777.
- **Resultado:**
  - unos 90 s de juego, 43 pasos y 6 encuentros: alimentación, y el puzzle de la tecla misteriosa REPEAT, que no había salido en las pruebas anteriores;
  - 191 frases enviadas a la voz;
  - **0 errores** en la consola.

## Ciclo 98: texto grande donde más se lee (2026-12-18)

- **Fuentes:**
  - las del ciclo 61: Rello, Pielot & Marcos 2016, la letra más grande mejora la lectura con dislexia;
  - WCAG 1.4.4: el texto debe poder agrandarse.
  - La misma lección del ciclo 91: el encuentro tiene su propio recuadro de mensajes y por eso quedaba fuera de la opción.
- **Cambio:**
  - `dialog.js` exporta `LOOK()`.
  - `encounter.js` pagina sus mensajes con el tamaño y los renglones de `LOOK()` y los dibuja con su tamaño, interlineado y altura.
  - Con LARGE TEXT apagado, todo queda igual que antes: letra 8, 3 renglones de 12 px.
- **Verificación:** con LARGE TEXT prendido, el encuentro con el Pavar usó letra 10 en 2 renglones y ninguna página pasó de 2 renglones. En la captura, «A wild Pavar! It is raising chicks...» se ve grande y dentro del recuadro.

## Ciclo 99: libros que se pueden agrandar (2026-12-18)

- **Fuentes:** las de los ciclos 61 y 98. Los libros de la biblioteca son el texto más largo del juego (biografías, glosario y lecciones), así que es donde más pesa una letra chica.
- **Cambio:** en `reader.js`, un factor `K()`: 1,3 con LARGE TEXT y 1 sin ella.
  - Multiplica el tamaño de cada estilo de línea; el ajuste de renglones usa ese tamaño.
  - El interlineado pasa de 7 a 9 px y las líneas por pantalla se calculan con el alto disponible (105 px): 15 líneas normales, 11 grandes.
  - Con la opción apagada no cambia nada.
- **Verificación:** captura del libro de Wu con LARGE TEXT: el texto entra a lo ancho y queda dentro del recuadro, con la indicación «v more» para seguir.

## Ciclo 100: lo que todavía no cubren la voz y la letra grande (2026-12-18)

- **Por qué:** los ciclos 84 y 89 a 99 llevaron READ ALOUD y LARGE TEXT a los diálogos, los menús, los libros, la prueba, los encuentros y los carteles. Una opción de accesibilidad promete algo, así que conviene escribir con honestidad dónde todavía no llega.
- **Cómo:** se buscaron las escenas con `drawUI` propio que no usan `speak()`, `ChoiceScene` ni `game.say()` para su texto principal.
- **Ya cubierto:** diálogos y carteles (con quién habla), todos los menús de opciones, libros y documentos, el autodiagnóstico, los mensajes, acciones, hipótesis y diseño de pruebas del encuentro, y los avisos del mapa.
- **Pendiente** (pantallas con texto propio):
  - `journal.js`: fichas de especies y ADN;
  - `map.js`: etiquetas y barra inferior;
  - `tree.js`: árbol de familias;
  - `create.js`: creación de personaje;
  - `feedback.js`: formulario de opinión;
  - `challenge.js`: desafíos de Darwin;
  - `stage.js`: escenario de las historias;
  - `code.js`: visor de código, que no es prosa y puede quedar así.

  Lo más útil sería empezar por el diario, la pantalla de referencia del jugador: una función que arme una descripción hablada de cada ficha, más una versión de letra grande con menos datos por pantalla.

## Ciclo 101: el diario, en palabras (2026-12-18)

- **Fuentes:** las del ciclo 84. Es el primer punto de la lista pendiente del ciclo 100: el diario es la pantalla de referencia del jugador, donde están sus ideas y su avance.
- **Cambio:** `voice()` en `JournalScene` habla una vez por vista (lista, ficha o genoma, y especie).
  - **Lista:** «Pavar. Seen 3 times.», y «Focus.» si está marcada.
  - **Ficha:** cada comportamiento con su estado en palabras: «feeding: your hypothesis, Eats leaves and fruit», «established, …», «awaiting peer review», o «N observations, no hypothesis yet».
  - **Genoma:** cuántas muestras de ADN hay analizadas.
  - El dibujo del cariotipo no se describe; queda para después.
- **Pendiente actualizado:** del ciclo 100 quedan el mapa, el árbol, la creación de personaje, el formulario de opinión, los desafíos de Darwin y el escenario.
- **Verificación:** con la voz interceptada se oyó «Pavar. Seen 3 times.», luego «Pavar. feeding: your hypothesis, Eats leaves and fruit. one behaviour not observed yet.» y luego «Pavar, genome. 0 DNA samples analysed.».

## Ciclo 102: el mapa, en palabras (2026-12-18)

- **Fuentes:**
  - las del ciclo 84;
  - Darken & Sibert 1996, ya usado en el ciclo 72: la gente se orienta con puntos de referencia y direcciones, no con píxeles.
  - Es el segundo punto pendiente del ciclo 100. Un mapa es lo menos accesible para quien no ve bien la pantalla, así que la voz da lo esencial: dónde estás y hacia dónde queda lo más cercano.
- **Cambio:**
  - `map.js` guarda las coordenadas reales de los pueblos visibles.
  - `voice()` habla al abrir el mapa y en cada cambio de zoom. Dice el zoom y el pueblo más cercano a la vista, con la distancia en pasos (sumando lo horizontal y lo vertical) y una dirección de 8 rumbos, o «You are in …» si estás a 3 pasos o menos.
  - Sin pueblos a la vista, dice «No town in view.».
- **Pendiente actualizado:** quedan el árbol, la creación de personaje, el formulario de opinión, los desafíos de Darwin y el escenario.
- **Verificación:** se oyó «Map, zoom 2. You are in Heronford.». Tras mover al jugador 40 pasos al este y 30 al norte: «Map, zoom 2. Nearest town: Heronford, about 69 steps south-west.»

## Ciclo 103: crear el personaje de oído (2026-12-18)

- **Fuentes:** las de los ciclos 84 y 92, sobre todo WCAG 4.1.2, que pide exponer el nombre y el valor de cada control. Es el tercer punto pendiente del ciclo 100.
- **Cambio:** `CreateScene.update` dice «FILA: valor» cada vez que cambia la fila o su valor. Las filas sin valor solo dicen su nombre («SURPRISE ME», «START!»).
  - El paso del nombre ya es un `<input>` real del navegador, que los lectores de pantalla del sistema anuncian; no hizo falta tocarlo.
- **Límite conocido:** READ ALOUD se prende desde OPTIONS, dentro del juego, así que durante la primera creación de personaje todavía está apagado; sirve al crear otro personaje después. Una mejora futura es ofrecer la voz en la pantalla de título.
- **Pendiente actualizado:** quedan el árbol, el formulario de opinión, los desafíos de Darwin y el escenario.
- **Verificación:** se oyó «pronouns: she/her», luego «pronouns: he/him» (derecha) y luego «skin tone: 2 / 8» (abajo).

## Ciclo 104: la voz antes de empezar (2026-12-18)

- **Fuentes:** Game Accessibility Guidelines: las opciones de accesibilidad deben poder elegirse antes de empezar, no solo dentro del juego. Esto resuelve el límite anotado en el ciclo 103.
- **Cambio:**
  - el título agrega «READ ALOUD: OFF/ON», solo si el navegador tiene voz. Al prenderla dice «Read aloud is on.»;
  - el menú del título dice la opción marcada (con la voz prendida);
  - la preferencia es la misma de OPTIONS, así que la elección se mantiene en la partida.
- **Verificación:** captura del título con las cuatro opciones dentro del recuadro. Al elegir la opción, la voz se prende, dice «Read aloud is on.», la etiqueta pasa a ON, y al elegirla otra vez vuelve a OFF.

## Ciclo 105: el árbol, de oído (2026-12-18)

- **Fuentes:** las del ciclo 84. Es el siguiente punto pendiente del ciclo 100. El árbol es un dibujo de casillas y líneas, así que la voz dice en palabras lo que la casilla marcada representa.
- **Cambio:** `TreeScene.update` habla cada vez que cambian la fila o la especiación marcadas. Dice la disciplina de la familia y el número de especiación, y luego el nombre de la especie (con «DNA sequenced» si corresponde) o «not found yet».
- **Pendiente actualizado:** quedan el formulario de opinión (su campo de texto ya es un elemento real del navegador), los desafíos de Darwin y el escenario.
- **Verificación:** se oyó «Math family, split 1: Wasanut.» y, a la derecha, «Math family, split 2: not found yet.».

## Ciclo 106: cerrar la lista del ciclo 100 (2026-12-18)

- **Pedido del usuario:** «finish cycle 100». Faltaban tres pantallas sin voz: los desafíos de Darwin, el escenario de historias y el formulario de opinión.
- **Cambio:**
  - **`challenge.js` (`NotebookScene`):**
    - cuando aparece una pregunta, dice el título, la página del cuaderno en palabras (secciones, notas con su resultado, ideas, «crossed out» si están tachadas) y la pregunta;
    - al mover el cursor dice la opción, y si es una letra, la idea que representa («A: Eats leaves»).
  - **`stage.js`:** cada línea del guion con quién la dice («Ines: A race? Let us see.»; «You:» para el jugador; el narrador sin nombre), y en las elecciones, la pregunta y la opción marcada. Se calla al terminar.
  - **`feedback.js`:**
    - al abrir dice las instrucciones completas, incluida la de no escribir datos personales;
    - después avisa el tema al cambiarlo y el resultado del envío;
    - el `<textarea>` recibe un `aria-label` para los lectores de pantalla del sistema.
- **Resultado:** con esto, todas las pantallas con texto tienen voz, salvo el visor de código, que no es prosa.
- **Verificación:** con la voz interceptada se oyó:
  - «pavar: feeding. NEW ideas. A Eats leaves. B Eats fruit, crossed out. Which idea fits all notes? A: Eats leaves»;
  - «Ines: A race? Let us see.» y «What do you say? Bring it on!»;
  - las instrucciones del formulario y luego «Topic: Bug».

  Sin errores en la consola.

## Ciclo 107: edad, consentimiento y aviso de jugador nuevo (2026-12-18)

- **Pedido del usuario:** preguntar al empezar si los registros pueden compartirse para investigación, y recibir un correo cada vez que alguien empieza. Decisiones del usuario: preguntar la edad y pedir los registros **solo a mayores de 18**; usar formularios de Google nuevos, como el de opiniones, para que su correo no aparezca en el código.
- **Cambio:**
  - **`create.js`:**
    - el primer paso es «How old are you?» (UNDER 13 / 13 TO 17 / 18 OR OLDER). Debajo, en claro, dice que al empezar el creador recibe una nota sin nombre;
    - solo con 18 o más aparece «HELP SCIENCE? (OPTIONAL)», con un texto simple: qué se comparte, para qué, que lleva un código al azar y no el nombre, que es voluntario, que el juego no cambia y cómo dejar de compartir. NO está marcado de entrada;
    - el código al azar sale de `crypto.getRandomValues`.
  - **`research.js` (nuevo):**
    - `notifyNewPlayer` envía «new player» con el idioma, la versión, la franja de edad, si es un mundo de clase y la hora. Se llama solo desde la creación en la pantalla de título, nunca desde el piloto automático;
    - `sendLogs` envía, en cada guardado, los eventos nuevos del registro de evidencia (en tandas de 100) con el código al azar, y solo si el perfil es adulto y aceptó.
  - **`ecd/model.js`:** cada evento del registro guarda la hora (`at`), para enviar solo lo nuevo.
  - **OPTIONS:** para adultos agrega «RESEARCH LOGS: ON/OFF».
    - Al apagarlo no se envía nada más.
    - Al prenderlo se vuelve a mostrar la explicación, y solo se envía lo que ocurra desde ese momento. Lo registrado mientras estaba apagado nunca sale.
  - **`config.js`:** `RESEARCH_FORM` y `NEW_PLAYER_FORM` quedan en `null`. Así el juego no envía nada hasta que el creador pegue los enlaces de sus formularios.
- **Verificación** (con formularios falsos y `fetch` interceptado):
  - un adulto que acepta recibe un código y pasa al nombre; al empezar se envió un solo aviso «new player» sin nombre;
  - los guardados envían una sola vez cada evento nuevo;
  - no se envía nada al rechazar, al apagar ni con 13 a 17;
  - un evento registrado con la opción apagada no se envió al prenderla.

  Hay capturas de las dos pantallas. Después se restauró `config.js` con los valores en `null`.
- **Pendiente del creador:**
  - crear los dos formularios y activar en el de jugadores nuevos «Recibir notificaciones por correo de nuevas respuestas»;
  - antes de usar los registros en un estudio, conseguir la aprobación de un comité de ética y publicar una hoja de información para participantes.

## Ciclo 108: motor de idiomas (EN / ES / 中文), etapa 1 (2026-12-18)

- **Pedido del usuario:** versiones en inglés, español y chino. Decisión del usuario: hacerlo **por etapas**, y que lo que aún no esté traducido quede en inglés.
- **Diseño:** el texto sigue escrito en inglés en el código. `i18n.js` traduce justo donde el texto llega a la pantalla o a la voz:
  - `ui.text`, `ui.wrap`, `ui.measure`, `ui.textMarked`;
  - `paginate`, que usan `game.say` y los encuentros;
  - `speak`.

  Así no hace falta tocar cada escena, y una frase sin traducir aparece en inglés en vez de fallar.
  - Las claves pueden llevar `{0}`, `{1}` para las partes que cambian; esas partes también se traducen, incluso si son listas («1 new species, 3 new notes»).
  - Los diccionarios se escriben en `tools/lang/*.txt` (inglés ||| español ||| chino) y `tools/lang/build.py` genera `src/lang/es.js` y `src/lang/zh.js`.
- **Chino:**
  - `ui.wrap` corta entre cualquier par de caracteres, salvo antes de la puntuación de cierre;
  - `paginate` separa las oraciones en 。！？;
  - la fuente añade Microsoft YaHei / PingFang SC / Noto Sans CJK SC.
- **Voz:** la lectura en voz alta usa `es-ES` o `zh-CN` según el idioma.
- **Elección del idioma:**
  - por defecto se toma el idioma del navegador;
  - LANGUAGE en la pantalla de título y en OPTIONS (fila 0) va rotando entre ENGLISH, ESPAÑOL y 中文.
- **`ChoiceScene`:** una opción más larga que su caja se dibuja un poco más pequeña. En español se acortó «COMPARTIR REGISTROS».
- **Español neutro en género:** «TE DAMOS LA BIENVENIDA», «POCA / BASTANTE / MUCHA SEGURIDAD», «HOLA DE NUEVO». El juego deja elegir pronombres, así que el texto no supone el género de quien juega.
- **Verificación:**
  - capturas del título en chino, del consentimiento en chino, de un diálogo en español y de OPTIONS en español;
  - plantillas con partes que cambian y listas, revisadas en ambos idiomas;
  - el texto no traducido aparece en inglés;
  - recorrido automático de 80 s en chino (semilla 2027, 6 encuentros) con 0 errores.
- **Siguiente etapa:** encuentros, encargos y diálogos de los pueblos; después libros, cuentos y desafíos.

## Ciclo 109: desbordes de texto (2026-12-18)

- **Comentario del usuario** (con captura): en el menú del título, «LANGUAGE: ENGLISH» se salía de la caja. La caja medía siempre 80 px, y la opción nueva del ciclo 108 no cabía.
- **Cambio:**
  - **Título:** la caja toma el ancho de su opción más larga (entre 80 y 172 px) y se centra; el cursor la acompaña.
  - **Mapa:** si el nombre de un pueblo no cabe a la derecha, se pone a la izquierda. Los pueblos que quedan fuera de la vista no llevan etiqueta.
  - **Detector `tools/overflow.js`** (solo para desarrollo):
    - registra cada texto que se dibuja y la última caja de ese cuadro que contiene su punto de inicio;
    - avisa si el texto pasa el borde interior de esa caja, o el de la pantalla si no está en ninguna caja.
    - Se comprobó con un desborde hecho a propósito.
- **Verificación con el detector, en inglés, español y chino:**
  - pantalla de título y de aula;
  - creación de personaje (edad, consentimiento, aspecto);
  - todos los menús de inicio, OPCIONES y CONTROLES;
  - el mapa en tres niveles de zoom;
  - 70 s de juego automático por idioma, con encuentros, hipótesis, pruebas y diálogos.

  Resultado: sin desbordes. Además se tomaron capturas del título en inglés y en español.
- **Sin revisar todavía:** libros, cuentos, desafíos y el árbol. Se revisarán con el detector cuando se traduzcan, en la etapa 2.

## Ciclo 110: formularios de investigación y de jugadores nuevos (2026-12-18)

- **Pedido del usuario:** «¿puedes crear esos Google Forms por mí?».
- **Hecho**, en el navegador integrado, con la sesión de Google del creador:
  - **«Infinity Darwin - Research logs»:** preguntas `code` (respuesta corta) y `events` (párrafo). Las respuestas van a la hoja «Infinity Darwin - Research logs (responses)».
  - **«Infinity Darwin - New players»:** preguntas `kind` y `details`, con «Recibir por correo electrónico notificaciones de respuestas nuevas» activado.
  - Ambos están publicados para «cualquier persona con el enlace», que es lo que permite enviarlos sin cuenta. Sin validación ni preguntas obligatorias.
  - En `config.js` solo van las URL de envío y los IDs de las preguntas; ningún correo.
- **Prueba de punta a punta** (con `?sendtest`): llegó una respuesta de prueba a cada formulario, marcada como TEST.
- **Al desarrollar en localhost no se envía nada**, salvo con `?sendtest`. Así las pruebas no llenan las hojas ni la bandeja de entrada.
- **Ética:**
  - al apagar los registros, el juego muestra el código de investigación y explica cómo pedir que se borre lo ya compartido (por OPINIONES);
  - `code.js` ya no registra el mensaje de error de los scripts del jugador, porque podía citar texto escrito por él. La página de privacidad promete que el texto libre nunca se comparte.

## Ciclo 111: barrido de desbordes en todas las pantallas (2026-12-18)

- **Hallazgo sobre el método:** con el panel del navegador oculto, el navegador no da cuadros de animación. El juego no dibujaba nada y un barrido salía «limpio» sin haber visto nada. Se detectó con un desborde hecho a propósito que no aparecía.
- **Arreglo del método:**
  - `tools/overflow.js` olvida las cajas al empezar cada `render()`, en vez de usar `requestAnimationFrame`;
  - `tools/screens.js` llama a `game.render()` a mano;
  - el detector revisa además el borde inferior de la caja o de la pantalla.
- **`tools/screens.js` recorre, en cada idioma:**
  - diario, árbol de la vida, encargos, carrera, perfil de habilidades y prueba;
  - opiniones, mapa, mercado, farmacia, hospital, refugio, granjas, laboratorio de biotecnología, financiamiento, el ático del creador y el microscopio;
  - profesor, bibliotecario y pizarra;
  - los 6 estantes y los 36 libros, página por página;
  - los 4 desafíos de Darwin en sus 3 niveles;
  - una entrevista con cada financista, el fondo del mar, el visor de código y el menú de inicio.
- **Desbordes encontrados y corregidos:**
  - «Open rating: … (Expert ~1.5, Doctor ~3.5, no upper limit)» en el perfil: ahora se ajusta en varias líneas;
  - la descripción de la GUÍA DE CAMPO en el mercado se pasaba 33 px: ahora la descripción ocupa hasta 3 líneas y «You have» baja.
  - en la conducta REPETIR, una canción de 16 notas («A B C D A B C D…») se salía de la pantalla: si no cabe, se escribe sin espacios (y más pequeña si hace falta). La encontró una pasada con juego automático en chino y español, con los cuadros movidos por un temporizador para que el panel oculto no pause el juego.
- **Resultado:** sin desbordes en inglés, español ni chino. Antes de los arreglos, la pasada con el panel visible y juego automático ya había cubierto los encuentros.

## Ciclo 112: páginas para el lanzamiento público (2026-12-18)

- **Catálogos** (se generan con los datos del propio juego, así que siempre coinciden con él):
  - ya existían: Especies (`atlas.html`), Tecnologías (`techs.html`), Gremios (`guilds.html`), Habilidades (`paths.html`);
  - **`items.html` (nuevo):** equipo de campo con precios, todas las mezclas (medicinas, tés, objetos de campo, mercancías, mejoras) y los materiales;
  - **`library.html` (nuevo):** los 36 libros, que se pueden leer en la página, las revistas, los desafíos de Darwin y los experimentos para hacer en casa (`AT_HOME` ahora se exporta).
- **Páginas de información:**
  - **`guide.html`:** cómo empezar, controles (teclado, una mano, mando), el ciclo de investigación, lugares, idiomas y accesibilidad, preguntas frecuentes y créditos;
  - **`teachers.html`:** qué enseña, mundos de clase, una primera clase de 45 min, evaluación formativa, datos y acceso;
  - **`privacy.html`**, en inglés, español y chino: qué queda en el dispositivo, qué se envía y cuándo, y los registros de investigación (solo 18+, voluntarios, código al azar, cómo dejar de compartir y pedir el borrado, y aprobación ética antes de publicar).
- **`src/site.js`:** una barra común (▶ PLAY, Guide, Species, Techs, Items, Library, Guilds, Skills, Teachers, Privacy) en las 9 páginas. Ninguna página tiene errores ni enlaces rotos.
- **Correcciones encontradas al verificar:**
  - el README decía «Nothing is ever sent anywhere», y eso ya no es cierto;
  - el README mencionaba una «Testing Station» que ya no existe: el perfil y EXPORTAR MIS DATOS están en el terminal SKILLS de la Biblioteca.
- **Para el público:**
  - `GAME_VERSION` pasa a «v4 · DECEMBER 2026», traducida;
  - `<title>` pasa a «Infinity Darwin»;
  - metadatos Open Graph, `aria-label` en el canvas y `<noscript>` con un enlace a la guía.

## Ciclo 113: traducción de encuentros y diálogos (2026-12-18)

- **Motor (`src/i18n.js`):**
  - los mensajes de varias oraciones se traducen oración por oración, si ninguna entrada los cubre enteros (en chino, sin espacios entre oraciones);
  - un patrón de una sola oración ya no se aplica a un mensaje de varias: antes, una entrada genérica como `{0}: {1}` podía tragarse un párrafo y dejarlo a medio traducir (esa entrada se quitó);
  - una clave cuya oración siguiente empieza con un hueco (`GOOD PROCESS: {0}. {1}`) ahora cuenta como de varias oraciones;
  - `ui.text(..., { raw: true })`: el diálogo pagina el texto ya traducido y no lo vuelve a traducir;
  - `globalThis.__i18nMiss` (solo para desarrollo) junta lo que quedó sin traducir, para encontrarlo jugando.
- **Diccionarios nuevos** (`tools/lang/`, inglés ||| español ||| chino):
  - `2-encounter`: menú, estado, ejemplo resuelto, pistas, evidencia, reloj, informe y metas;
  - `3-plants`, `4-biology`, `5-chemistry`, `6-physics`, `7-math`, `8-puzzles`: todas las conductas y rompecabezas, con entradas aparte para singular y plural;
  - `9-town`: edificios, ventanas, descanso, estación de campo y fondo científico, estaciones del año, clima;
  - `10-people`: vecinos, caminantes y colaboraciones;
  - `11-skills`: qué es cada habilidad, y las fortalezas, «a mejorar» y consejos del informe y de la carrera.
  - `tools/lang/extract.py` lista los textos de un archivo que todavía no están en los diccionarios.
- **Cambios en el código para que se pueda traducir:**
  - **nombres locales** («spotted green hopper»): se arman con palabras de cada idioma y su orden («saltón verde moteado», «斑点绿跳虫»), con plural propio;
  - las notas de los rompecabezas de repetición (grave, medio, agudo, aro) se traducen una por una;
  - `factors.js` traduce cada parte de su regla, porque la frase completa quedaba fuera del alcance del diccionario;
  - el resultado «BACK» del equilibrio pasa a llamarse «BACKWARD», para no chocar con «BACK» (VOLVER) del menú;
  - los letreros de los edificios crecen un poco con letras chinas, que son más altas.
- **Español neutro en cuanto al género:** «¡Hola, colega!», «quien investiga», «Cátedra» y «Eminencia» como títulos, y oficios como campo («agricultura», «investigación de campo»).
- **Verificación:**
  - piloto automático en español (semillas 2027 y 77) y en chino (501 y 9): 0 errores de JavaScript;
  - en chino, el único texto que quedó en inglés fue la regla de «varios factores», ya corregida;
  - en español, todo lo que quedó sin traducir eran oraciones ya en español que volvían a pasar por el traductor, algo inofensivo;
  - el detector de desbordes encontró tres letreros en chino 1 a 2 px más altos que su recuadro, ya corregidos.
- **Pendiente para la etapa 3:** los textos de cultura y tradiciones (`gen/culture.js`), las cartas de las colaboraciones, los gremios y las profesiones.

## Ciclo 114: traducción de cultura, historias, gremios y profesiones (2026-12-18)

- **Diccionarios nuevos** (`tools/lang/`):
  - `12-culture`: la oración que describe cada cultura (casas, techos, ropa y tocado, en sus cuatro formas), las doce tradiciones y su inspiración, y las cartas de las comunidades;
  - `13-stories`: las páginas de las historias de vida (nombre, edad, oficio, origen, recuerdo, tradición, mirada, saber popular), generadas por un script a partir de las listas de `stories.js`;
  - `14-professions`: títulos, lugares, quien atiende cada lugar, exámenes de entrada, habilidades, los seis niveles de cada camino, los dilemas éticos y los rumores del pueblo;
  - `15-guild-puzzles`: los nueve rompecabezas de gremio (cantos, capas de roca, brillo en las profundidades, dosis, brote, colonias, crecimiento de plantas, leche, celdas), con cada combinación de sus reglas escrita entera;
  - `16-guild-scenes`: unirse a un gremio, las tareas del campo, objetos enterrados, monedas antiguas, restos humanos, ADN antiguo y el estudio de ADN, decisión por decisión.
  - Las líneas que solo van al registro de investigación quedan en inglés a propósito: son datos, no texto del juego.
- **Español neutro en cuanto al género:**
  - las profesiones se nombran por su campo («ENTOMOLOGÍA», «MAESTRÍA EN GEOLOGÍA») y los niveles por su actividad («INICIACIÓN», «DATACIÓN», «DEPURACIÓN»);
  - «colega de la entomología», «quien cuida la sala», «las personas mayores», «el voluntariado», «su descendencia»;
  - en los rompecabezas, «ENFERMÓ / no enfermó» y «SANÓ / sin curarse» en lugar de adjetivos con género.
- **Cambios en el código para que se pueda traducir:**
  - las cartas y las páginas de saber popular ya no pasan la regla a minúsculas, así coincide con el diccionario;
  - las escenas del gremio muestran el nombre local de cada criatura en el idioma elegido (`localName`), también en el cuaderno;
  - los elementos de las listas del cuaderno (pistas, excavaciones, estudios de ADN, marcadores genéticos) se traducen uno por uno;
  - la descripción de una roca y su comentario van en páginas separadas;
  - en inglés decía «You kneel by the a cactus»: ahora «the cacti», como las demás plantas.
- **Error encontrado y corregido:** las entradas de unidades pegadas a un número (`{0}h`, `{0}m`, `{0}kg`, `{0}mg`, `{0}C`) también atrapaban palabras comunes que terminaban en esas letras (el nombre «Shipith» salía como «Shipit 小时»). Se quitaron: «3h» o «200m» se leen bien en los tres idiomas.
- **Verificación:**
  - pruebas directas del traductor con los mensajes compuestos (pistas, listas, reglas de colonias, brote, dosis, leche, rocas, monedas) en español y chino;
  - historias de vida generadas en dos pueblos, en español y chino: sin restos en inglés;
  - piloto automático en español (semilla 3031, 8 encuentros) y en chino (semilla 612, 16 encuentros): 0 errores de JavaScript;
  - en chino no quedó texto en inglés; en español lo que quedó es de la tecnología, el mercado y el laboratorio biotecnológico, que corresponde a la etapa siguiente;
  - una página larga del gremio en chino entra completa en el cuadro de diálogo.
- **Pendiente (etapa 4):** tecnología, mercados, laboratorio biotecnológico, granjas y catálogo.

## Ciclo 115: jugar en español y en chino, y quitar el inglés que quedaba (2026-12-18)

- **Cómo se encontró el inglés:**
  - partidas automáticas completas (`tools/autopilot.js`) en español y en chino, guardando cada texto que el traductor no reconocía;
  - además, todas las frases fijas de cada archivo del juego pasaron por el traductor real: así se ve qué falta de verdad (el extractor solo cuenta frases sueltas y exagera).
- **Diccionarios nuevos** (`tools/lang/17` a `28`): menú y bolsa; interiores de casas, biblioteca, hospital, refugio y museo; sorpresas del camino y sus preguntas éticas; las historias (con una línea por pronombre en inglés: el español no lo necesita); la amistad animal (jugar, alimentar, enseñar, despedirse); mercado, farmacia, hospital y refugio; tren y ferri; laboratorio biotecnológico; hábitats por nombre; fin del día de campo; preguntas del desafío; mapa, árbol familiar y buceo; tablón de anuncios.
- **Tres reglas nuevas en el motor de traducción** (`src/i18n.js`):
  - una clave casi sin palabras fijas («{0} of {1}», «{0} and {1}») solo vale si lo que envuelve es un nombre, un número o algo que también se tradujo. Antes convertía «Mix essences and see» en «Mix essences y see»: cambiaba una palabra y dejaba el resto en inglés;
  - tampoco puede tragarse una lista entera («+27 XP …, +32 XP …»): la lista se traduce elemento por elemento;
  - una etiqueta con dos puntos («STILL OPEN: {0}», «LOOKING BACK: {0} (…)») puede envolver un texto de varias oraciones; antes esas líneas quedaban mitad en inglés.
- **Arreglos en el código:**
  - los menús que cortan texto a un largo fijo ahora traducen primero y cortan después (opciones del encuentro, enseñar a tu amistad animal, recompensa y remitente en el tablón);
  - una línea de la historia del rival usaba comillas simples y mostraba `${P(s.cast.rival).pos}` tal cual;
  - las recompensas del tablón usan etiquetas fijas (`DNA SWABS`, `BAIT`, `LENS`, `TRAIN PASS`) en vez de palabras sueltas que el traductor podría confundir;
  - `build.py` agrega la forma en minúsculas de cada etiqueta de conducta en mayúsculas («ABSORBING» → «absorbing»), que aparece dentro de las oraciones.
- **Pinos sin nieve:** el pino nevado se dibujaba siempre sobre blanco. Ahora hay dos baldosas con el mismo dibujo: `PINE` sobre nieve y `PINE_G` sobre pasto. Al generar cada trozo de mapa, un pino cuyas casillas vecinas (que no son pinos) no son mayormente nieve pasa a `PINE_G`. Los pueblos de tierras altas plantan `PINE_G`; los de la tundra siguen con pinos nevados.
- **`sw.js`:** al activarse, el service worker borra las cachés viejas de otras versiones. Una caché vieja había mezclado módulos de dos versiones durante la prueba.
- **Español neutro:** «Tienes buena salud» (no «Te ves sano»), «guardaparques», «guardafaros», «artista ambulante», «docente de escuela», «quien investiga», «el elenco».
- **Lo que falta:** los catálogos largos siguen en inglés: libros de la biblioteca (`knowledge.js`, unas 290 frases), lecciones de la biblioteca (`lessons.js`, unas 390), tecnologías (`techdata.js`, unas 500) y materiales (`materials.js`, unas 140). Van en los próximos ciclos.

## Ciclo 116: lecciones, libros, tecnologías y materiales en español y en chino (2026-12-18)

- **Diccionarios nuevos** (`tools/lang/`):
  - `29-lessons`: las lecciones de la biblioteca (ética, hipótesis, experimentos, evidencia, muestreo, variantes y los temas de cada disciplina), con sus preguntas, opciones y explicaciones, y las frases de la docente alrededor de cada título («Tu suposición: …», «Si quieres saber más, lee … en el estante de …»);
  - `30-books`: los 36 libros de la biblioteca, sección por sección. El lector quita la marca de cada línea (`#`, `+`, `!`, `?`) antes de traducir, así que las claves van sin ella;
  - `31-tech`: las líneas de tecnología animal y vegetal (nombre, resto, esencia, producto y sus tres objetos), las medicinas, los objetos del laboratorio y del banco, las enfermedades de quien investiga y los rangos médicos;
  - `32-materials`: elementos, compuestos, minerales, materiales biológicos y reacciones. Las fórmulas puras (`HCl + NaOH -> NaCl + H2O`) no necesitan clave.
- **Arreglos en el código:**
  - `fxText` (efectos de cada tecnología) traduce cada efecto por separado y después los une con «;». Una lista entera nunca coincide con una clave;
  - la biblioteca traduce el título antes de cortarlo o de pasarlo a mayúsculas (lista de artículos, lector, lección), y el menú de libros traduce el título antes de agregar la marca `*`;
  - el laboratorio biotecnológico hace lo mismo con el nombre de cada línea, cada esencia y cada receta del banco;
  - el cuadro de hipótesis del encuentro acorta las reglas largas quitando lo que va entre paréntesis. Antes cortaba la frase en inglés y la frase corta ya no coincidía con ninguna clave («Absorbe only green to violet light»); ahora traduce primero y corta después, con paréntesis normales o de ancho completo (chino).
- **También:** indicaciones de controles que faltaban (lector, revistas, mapa), etiquetas de los rompecabezas de equilibrio («PESAS IZQ.», «TAZAS DER.»…).
- **Consistencia:** «hierba alta» y «lupa», como en el resto del juego; «colega», «quien hace sombreros», «un docente de ciencias», «personal médico» para no marcar género.
- **Cómo se midió:** todas las frases fijas de `lessons.js`, `knowledge.js`, `techdata.js` y `materials.js` pasaron por el traductor real en los dos idiomas; las únicas que no cambian son nombres con fechas («Gregor Mendel, 1822-1884»), fórmulas y palabras que se escriben igual («FRACTAL», «IDEAS»).

## Ciclo 117: los catálogos chicos y los acertijos de Darwin en español y en chino (2026-12-18)

**Pedido.** «keep traslating», justo después de actualizar `main` con el ciclo 116.

**Qué faltaba.** Medí lo que quedaba en inglés archivo por archivo. El escáner del ciclo 116 buscaba textos entre comillas con expresiones regulares y se saltaba bastante: cadenas con apóstrofos, plantillas con `${...}` y líneas dentro de listas. Escribí uno nuevo, un tokenizador de JavaScript sencillo que recorre cada archivo de `src/`, saca cada texto (las plantillas quedan como claves con `{0}`) y lo pasa por el propio `T()` del juego en español. Así aparecieron unas 480 líneas reales, entre ellas **los cuatro acertijos del cuaderno de Darwin, que estaban enteros en inglés** (las lombrices y el piano, los ocho años con percebes, las semillas en agua salada, el diagnóstico).

**Qué se tradujo (unas 570 líneas por idioma).**
- `33-officer-paths`: los tres oficiales de becas (Valcarcel, Hale, Okoro), sus preguntas y su rúbrica; la escena de becas; los niveles de las trayectorias de aprendizaje; los dos argumentos de validez (la evaluación según Kane y el artefacto sociotécnico según Kroes).
- `34-library-darwin`: la biblioteca y la docente Amara, las revistas, la tarjeta de lectura; las visitas de Charles y sus consejos; los cuatro acertijos de su cuaderno.
- `35-misc`: avatares y vestimentas, el formulario de comentarios, las historias de vida de la gente, la pantalla de evaluación, el diario, las actividades para hacer en casa.
- `36-scope-farms`: el microscopio, las granjas y reservas, el ADN antiguo del gremio, la obra de teatro del festival, la torre del creador, los puntos cardinales del tren y las tareas del tablón.

**Inconsistencias resueltas.**
- *El traductor tomaba una plantilla suelta dentro de otra.* En «Pero esta mañana vi algo nuevo. {0}», la parte {0} traía dos oraciones («It finds a seed marked 12. It eats it!») y la clave suelta «{0} eats it!» se tragaba todo: salía «¡It se lo come!». Ahora una parte de varias oraciones también se traduce oración por oración (`i18n.js`, `depth <= 1`).
- *Textos armados que ninguna clave puede cubrir.* El microscopio (tipo de célula + de dónde viene), la tabla de enfermedades (nombre + lista de síntomas), las etiquetas de los factores («hot+stir+blue»), los títulos del cuaderno, las tareas del tablón («TASK: …», «[taken]») y los puntos cardinales del tren ahora se traducen por piezas en el código. Para el tren usé claves «compass NE», porque una clave «N» o «S» suelta se confundiría con otros textos.
- *«Tiene PARÁSITOS, causada por gusanos».* El género de la enfermedad cambia, así que la frase quedó «Tiene PARÁSITOS; la causa: gusanos.»; «scratching» pasó de «rascarse» a «picazón», para que funcione después de «tiene».
- *Lenguaje inclusivo.* «Me gusta que busque casos en que podría estar equivocado» pasó a «…en que su idea podría fallar»; «quien atiende la biblioteca», «personal docente», «otras personas de ciencia».

**Pruebas.** Partidas automáticas en español (semillas 7373 y 2828) y en chino (4646): sin errores, y las únicas faltas registradas eran fragmentos de texto ya traducido que se medían otra vez. Los cuatro acertijos de Darwin, jugados con un jugador automático que anota cada línea, en español (155 líneas) y en chino (156): ninguna oración en inglés.

**Pendiente.** Las páginas web aparte (atlas, catálogo de tecnologías, trayectorias, biblioteca en la web) siguen en inglés: no son parte del juego en sí.

## Ciclo 118: las páginas en tres idiomas, y cuatro arreglos del juego en español

**Pedido.** El usuario notó que las páginas web (wiki, versiones, guía, docentes, privacidad, gremios, atlas, objetos, biblioteca, trayectorias, tecnologías) estaban solo en inglés. Mientras se trabajaba, reportó jugando en español: las palabras azules se cortan en la letra con tilde; los diálogos aparecen en inglés mientras se escriben y cambian al español al terminar; los mensajes de las granjas se salen del ancho («si enuncias más de una cosa, escríbelas hacia abajo»); y en el mercado los objetos aparecen en inglés.

**Páginas.** `src/pagelang.js` recorre la página y traduce cada bloque de texto (párrafos con enlaces y negritas incluidos: la clave es el bloque sin atributos, y los enlaces originales se devuelven en orden), los atributos `title`, `aria-label`, `placeholder` y `alt`, y lo que las páginas dibujan después (un observador). La barra superior tiene un selector EN / ES / 中文 que guarda el idioma igual que el juego. Privacidad ya tenía sus secciones en español y chino: se muestra solo la del idioma elegido. Las páginas generadas (atlas, objetos, biblioteca, trayectorias, tecnologías) pasan sus datos por el diccionario al escribirlos. De paso aparecieron textos del juego sin traducción (reglas de las plantas «Leaves = …», reglas compuestas «Likes … AND 3 or fewer», noticias de granjas): ahora están.

**Inconsistencia resuelta.** Cuando un bloque no tiene entrada completa, al principio se traducía pieza por pieza con los patrones, lo que dejaba frases mitad inglés mitad español («guilds y grants»). Se decidió que las piezas sueltas solo usan entradas exactas (`Tx` en `i18n.js`): mejor una frase entera en inglés, que se nota y se agrega, que una mezcla.

**Arreglos del juego.**
- Azul en mayúsculas con tilde: el resaltado usaba `[A-Z]` y `\b`, que solo conocen letras sin tilde. Ahora usa clases Unicode (`\p{Lu}`): HIPÓTESIS, ESTACIÓN y ÑANDÚ quedan enteras en azul.
- Diálogos que cambian de idioma: las escenas (`stage.js`) cortaban el texto inglés letra por letra y solo la frase completa estaba en el diccionario. Ahora se traduce primero y se escribe ya traducido, con las líneas fijas desde el inicio.
- Avisos con varias cosas (granjas, tecnología, comunidad): si no caben en una línea, va una cosa por línea, con letra más chica si la lista es larga, y el aviso dura un poco más.
- Mercado: el nombre se traducía después de rellenarlo con espacios y el precio, así que nunca coincidía. Ahora se traduce antes. Lo mismo en la tabla de niveles de habilidades y en las notas de las becas. En el mercado, JOURNAL es una revista científica (no el diario propio).

## Pendientes: inconsistencias elegidas por el usuario (2026-12-17)

Decisiones del usuario, una por una, sobre las dos listas de inconsistencias.

**Mundo**
- Por arreglar:
  - **1. Bioma del pueblo:** el suelo, los árboles y la decoración siguen el bioma (nieve y pinos en
    la tundra, arena y cactus en el desierto, etc.).
  - **2. Nombres:** se arman con partes que calzan con el lugar (costa, tundra, desierto, volcán...).
  - **3. Lemas:** describen algo real del pueblo (bioma, puerto, gremio, especie común, capital).
  - **6. Complejidad de las especies:** la decide el modelo de flow (`ecd/flow.js`), no la distancia
    al origen. Cuando las reglas fáciles ya no desafían al jugador, aparecen especies con reglas más
    difíciles en cualquier parte; si le cuesta, aparecen más fáciles. Se quita la idea de «más
    evolucionadas».
  - **8. Gremios:** cada gremio se instala donde tiene sentido según el paisaje; si no hay lugar
    adecuado, el pueblo tiene otro gremio.
  - **10. Tiempo:** ciclo de día y noche, y estaciones del año que cambian la vegetación y las
    migraciones.
- Se dejan así: 5 (todos los pueblos con todas las instituciones), 7 (granjas solo en el menú) y 9
  (edificios más grandes por dentro).
- La 4 (solo nadando se cruza el mar) quedó resuelta con los ferries (ciclos 39 y 40).

**Historias**
- Por arreglar:
  - **H1. Parientes, no ancestros:** hablar de parientes y de linajes que se separaron hace más o
    menos tiempo. La feria de ciencias premia el mejor árbol de parentesco respaldado con ADN.
  - **H3. Nombres locales:** la gente usa nombres locales y tiene su propio saber. El nombre
    científico aparece cuando el jugador describe la especie.
  - **H4. Financiamiento:** se sigue pagando por publicar, pero «Royal Society» se cambia por algo
    menos británico. Además, cada continente tiene un edificio que representa a la entidad que
    financia la investigación.
  - **H6. Ética sin pago:** se quitan el dinero y los puntos de las decisiones éticas. Tienen
    consecuencias de historia y de confianza. El modelo ECD sigue registrando la evidencia, sin
    mostrarla como premio.
  - **H7. Té y veneno:** el té ya no cura el veneno (eso se trata en el hospital); el té de calma
    queda igual.
  - **H8. Monedas antiguas:** el jugador elige entre quedárselas o tratarlas como objeto de estudio
    (registrar el lugar y llevarlas al museo). La elección es una señal de ética de investigación
    para el modelo ECD, sin pago ni puntos a la vista.
  - **H9. Plazos:** se reescriben los textos con plazos largos («un mes», «todo el verano») para que
    no los mencionen.
  - **H10. Pronombres:** cada personaje recibe su pronombre junto con su nombre (she, he o they).
  - **Menor, retracción:** el rival publica una retracción en vez de «romper su artículo».
  - **Menor, persona perdida:** el pueblo la busca y el reencuentro es creíble.
  - **Menor, especies criadas:** las especies salvajes viven en zonas protegidas o parques
    nacionales. Donde se cría una especie salvaje hay un guardabosques, y la crianza sigue las reglas
    de esa zona.
- Se dejan así: H2 (Darwin conoce el ADN) y H5 (revisión por pares instantánea).

## Resuelto: segunda lista de inconsistencias (2026-12-18; ciclos 46 a 50)

Lista pedida por el usuario: inconsistencias narrativas en sentido amplio, incluidas las mecánicas y
cómo se relacionan con la historia. Todavía no se decide nada. ⚠️ = salió de un cambio de los
ciclos 41 a 45.

**Primera tanda (1 a 16)**
1. ⚠️ Con calendario, muchas duraciones siguen en pasos (vacuna 1000, humo 120, granjas, enfermedades).
2. ⚠️ «Esta temporada» del mercado y la farmacia cambia cada 500 pasos (la estación dura 1440); el
   ferry dice «no sale esta temporada» sin relación con las estaciones.
3. ⚠️ Granjas y jardines producen igual en invierno; las reservas de migrantes envían lo que sueltan
   aunque la especie se haya ido.
4. ⚠️ «Migrante» (reloj) y «migra, no se puede criar» (granjas) se deciden por separado y no
   coinciden.
5. ⚠️ Mismas estaciones en todo el mundo: escarcha en continentes tropicales, sin hemisferios ni
   temporada seca.
6. ⚠️ Los encuentros siempre se ven de día, también los nocturnos; bajo el mar no oscurece.
7. ⚠️ La noche no cambia tiendas, trenes ni vecinos; nadar en invierno enfría igual; el capítulo
   «esperas hasta el amanecer» no mueve el reloj.
8. La mascota: una criatura salvaje (incluso venenosa o «solo salvaje») te acompaña, contra «sin
   capturas»; y el juego dice que esa especie no se puede tener porque entra en pánico tras las cercas.
9. Granjas y reservas te envían cosas a cualquier lugar, también a otro continente.
10. Partes y esencias de criaturas salvajes como materiales, sin explicar si se las quitas o las
    sueltan solas.
11. ⚠️ Vocabulario de generaciones tras «primos, no abuelos»: «GEN 3», «parent generation», «parent
    or child generation» (árbol), «tres generaciones seguidas», «across N generations».
12. Nadie explica por qué los linajes cambian con la distancia al primer pueblo.
13. ⚠️ El fondo y la feria pagan dos veces por los mismos vínculos de linaje.
14. ⚠️ Las monedas van «al museo del pueblo», pero solo hay museo en pueblos con gremio de
    entomología o geología.
15. ⚠️ La curadora dice siempre «acuñadas lejos, comercio al otro lado del mar»; la opción dice
    «quedártelas» y el texto dice que las vendes.
16. El espíritu del pueblo brilla, zumba y recuerda: no queda claro si es real o un símbolo, en un
    juego que enseña a creer solo con evidencia.

**Tiempo y clima**
17. ⚠️ El eclipse «a mediodía» puede salir de noche; la gran migración puede pasar en invierno; ambos
    duran minutos reales.
18. Tormenta, niebla y río crecido existen solo en las escenas de historia: el mapa nunca tiene clima.
19. En los encuentros con plantas «se pone el sol: no más pruebas hoy» a cualquier hora, y los
    encuentros no gastan tiempo del reloj.
20. ⚠️ Night Compass, Moon Chart, Tide Clock y Star Chart: no hay luna, mareas ni cielo; el Night
    Compass funciona igual de día; el Star Chart «lee el cielo» para saber quién vive ahí (suena a
    astrología).
21. Las ventanas de las casas muestran «hierba alta meciéndose» en pueblos de desierto o nieve, y de
    día aunque sea de noche.
22. Los teletransportes (baliza, Astrolabe, Dune Glider) chocan con los viajes visibles en tren y
    ferry, y no avanzan el reloj.

**Criaturas y ética**
23. A los voluntarios humanos se les «tira cebo» («You toss some bait. Humans settles down») y
    «no se quedan quietos» como un animal: las mecánicas de criaturas aplicadas a personas.
24. La mascota interviene en los experimentos (deja comida, espanta presas, salpica agua): variables
    sin control y molestias al animal estudiado.
25. Los naufragios se saquean («salvage 30 cr»), mientras que las monedas antiguas se tratan como
    patrimonio.
26. Las plantas raras silvestres se recolectan para jardines o herbarios sin permiso ni
    guardaparques, aunque los animales salvajes están protegidos.
27. El señuelo saca a una especie de su hábitat, en contra de la idea de zonas protegidas.
28. El fondo del parque te paga por los conteos que hace el guardaparques.

**Linaje y premios**
29. ⚠️ El consejo de Darwin dice que las variantes están «lejos de aquí» y se activa por distancia;
    ahora dependen de la dificultad (flow).
30. ⚠️ La estación de campo dice que «especies nuevas, con papers y premios más grandes, viven cerca
    de otros pueblos»; con flow aparecen en cualquier parte.
31. El premio por vínculo lo paga el fondo del continente donde estás parado, no el de donde vive la
    especie.

**Qué mundo es este**
32. Libros de historia real (el Beagle, Londres, Viena, Eratóstenes y «la Tierra redonda») en un
    mundo infinito donde «nadie encontró el borde».
33. Animales reales conocidos (cabras, vacas, gallinas, abejas, mariquitas, pavo real) conviven con
    criaturas salvajes que son todas nuevas.
34. Biología inventada (ADN de triple hélice, conchas de cristal) mientras se enseña biología real.
35. Museos con 200 años de insectos y herbarios con nombres en latín, pero ninguna especie está
    descrita.
36. Otros investigadores publican papers sobre especies que solo tú «describes» y nombras.
37. Lenguaje de colonia («primer puesto», «expedición», «Frontier Society») junto a pueblos que
    viven ahí hace miles de años y conocen a las criaturas.
38. El origen se llama «first outpost», «first town», «home» y también tiene nombre propio
    (Ironfall).
39. Tres ideas del mundo que no encajan: el mundo real (Darwin, John Snow), la simulación (glitch,
    números verdes, píldoras) y el creador en el penthouse («yo hice este mundo»).
40. La Darwin Tower lleva el nombre de un Darwin que está vivo y pasea por el campo.
41. Darwin aparece a tu lado aunque cruces el mar, y aun así escribe una carta diciendo que «cruzó
    el mar».
42. El continente de casa no tiene nombre; todos los continentes tienen la misma cultura (nombres en
    inglés, las mismas instituciones) aunque «todo es nuevo» al llegar.

**Ciencia y tecnología**
43. Objetos que descartan hipótesis sin evidencia: la lupa («rule out one wrong hypothesis»),
    Predator Eye, Fibonacci Engine, Tally Feather. Colony Brain hace experimentos por ti.
44. Tecnología sobrehumana o seudomédica: «te vuelves pez», un suero da inmunidad para siempre, un
    espejo evita la fiebre (la fiebre es un germen).
45. Aparatos que venden solos mientras viajas (molino, alambique, espejo solar, baterías): ¿a quién?
46. Las especies y plantas son «de Matemática» o «de Física» («té de una planta de MATEMÁTICA»): la
    categoría escolar se cuela en la historia.
47. Los gremios guardan «secretos del oficio» y los revisores no revisan temas de otro gremio,
    mientras que los dilemas enseñan ciencia abierta.
48. El espíritu te «muestra un recuerdo» que cuenta como observación: un dato de fuente sobrenatural.

**Instituciones y presentación**
49. Fondos paralelos: «National Science Fund» (no hay naciones), Helix Trust y Frontier Society por
    videollamada desde la biblioteca, además de las oficinas del fondo de cada continente.
50. Si falla la conexión, la oficina de becas habla de «Claude API credentials» y del README: se rompe
    la ficción.
51. Los textos dicen A y B, pero las teclas son Z y X.
52. Los consejos de Darwin y la intro listan 4 hábitats; hay 9 (nieve, juncos, selva, pasto seco,
    kelp...).
