# Registro de decisiones: segunda lista de inconsistencias

El usuario pidió (2026-12-18) que resolviera yo cada una de las 52 inconsistencias de la
«segunda lista» (`docs/v4-papers.md`) y dejara registro para revisarlo después. Cada fila
dice qué decidí, por qué y dónde quedó. Los números son los de la lista.

## Ciclo 46: tiempo y clima

| # | Decisión | Dónde |
|---|----------|-------|
| 1 | Vacuna, humo, bengala, señuelos e enfermedades se miden en **tiempo del reloj** (ticks), no en pasos, y los textos dicen «about 8 hours», «about 3 days». Las esperas que siguen contándose en pasos (granjas, gremios, becas, alianzas, guía de regreso) se muestran también en horas/días. | `clock.js` (`span`), `menu.js`, `medicine.js`, `gadgets.js`, `techdata.js`, `farms.js`, `guild.js`, `grants.js` |
| 2 | La oferta del mercado y de la farmacia cambia con cada **estación del calendario** (`seasonCount`). El ferry ya no dice «esta temporada»: «el mar abierto es demasiado ancho para nuestros barcos». | `market.js`, `gadgets.js`, `train.js` |
| 3 | En la **estación magra** (invierno, o estación seca en tierras cálidas) granjas y jardines descansan; las reservas de especies migrantes no envían nada. Cultivos de laboratorio y servidores siguen. Cada granja guarda dónde se creó (las antiguas: el continente de casa). | `farming.js` |
| 4 | «Migrante» se decide en un solo lugar (`clock.isMigrant`): una especie migrante no se puede criar y la razón lo dice; la razón «migra» ya no sale al azar (reemplazada por «es demasiado tímida»). | `farming.js` |
| 5 | **Estaciones locales**: los continentes al sur de la fila de casa tienen las estaciones al revés; los tropicales y secos tienen ESTACIÓN HÚMEDA y SECA (la hierba se seca a color paja, sin escarcha). Los helados tienen escarcha casi todo el año. Al cruzar a otro hemisferio o clima, un cartel y una explicación (una vez). | `clock.js` (`localSeason`), `overworld.js` |
| 6 | El encuentro se oscurece un poco al atardecer y de noche; bajo el mar también oscurece y desaparecen los rayos de luz. Nadar bajo el agua avanza el reloj. | `encounter.js`, `underwater.js` |
| 7 | De noche: mercados, estaciones y hospitales tienen **turno de noche** (lo dice la explicación de la primera noche). En invierno (o tierras heladas) el agua enfría antes y casi seguro. El capítulo «esperas hasta el amanecer» ahora adelanta el reloj al amanecer. Los vecinos siguen paseando (decisión: los pueblos están iluminados). | `overworld.js`, `story.js` |
| 17 | El eclipse solo ocurre de día; la gran migración no ocurre en la estación magra y se llama «seasonal migration»; ambos duran tiempo del reloj (≈1 h y ≈8 h), no minutos reales. | `surprises.js` |
| 18 | El mapa tiene **clima**: lluvia, nieve y niebla al amanecer, según el día y el clima del continente (más lluvia en continentes lluviosos, casi nada en los secos, lluvias en la estación húmeda). Con lluvia hay menos encuentros. La tormenta de las sorpresas trae lluvia al mapa. | `clock.js` (`weatherOf`), `overworld.js`, `surprises.js` |
| 19 | Las plantas ya no dicen «se pone el sol»: dicen que ya las manipulaste bastante y podrías dañarlas. Cada prueba u observación en un encuentro avanza el reloj (~12 minutos). | `encounter.js` |
| 20 | Objetos sin base en el mundo, renombrados: Star Chart → Track Chart (lee huellas), Night Compass → Owl Ear, Moon Chart → Rhythm Chart (ritmo diario de las criaturas), Tide Clock → Beach Comb. | `techdata.js` |
| 21 | Las ventanas muestran el paisaje real del pueblo (dunas, selva, nieve...), la hora (amanecer, tarde, noche con faroles), el clima y la estación. | `interior.js` (`windowView`), `towns.js` (`town.biome`) |
| 22 | No hay teletransporte: la baliza, el Astrolabe, el Dune Glider y la brújula **encuentran el camino** de vuelta y el viaje gasta el tiempo que toma (según la distancia). | `menu.js`, `techdata.js` |

Verificado en el navegador (semilla 286): un año completo de estaciones y lluvias en casa;
un continente tropical del sur en ESTACIÓN SECA mientras en casa es primavera; otoño dorado
con lluvia en el mapa; encuentro nocturno oscurecido; textos de duración; sin errores de
consola.

## Ciclo 47: criaturas y ética

| # | Decisión | Dónde |
|---|----------|-------|
| 8 | Solo una especie **que puede vivir con personas** (una que podrías criar) llega a ser tu amiga. Las salvajes, tímidas, venenosas o migrantes se quedan en el campo. Las mascotas que ya existen en partidas guardadas se mantienen (no se quita una amiga). | `pet.js` (`petCandidate`) |
| 9 | Las cosechas llegan **por correo** a cualquier punto del continente de la granja. Si estás al otro lado del mar, esperan como paquete y cualquier ESTACIÓN DE CAMPO te las reenvía al entrar. La lista de granjas muestra los paquetes en espera. | `farming.js` (`collectHeld`), `menu.js`, `farms.js` |
| 10 | Nada se le quita a una criatura viva: las PARTES son cosas que **mudan o dejan** (vaina de garra, colmillo mudado, escama, pelaje de invierno, pétalo caído) y las ESENCIAS salen de eso, de marcas de olor o del néctar. 24 nombres de partes renombrados (adiós «ojo reflectante», «grasa de joroba», «saco de tinta»...). Se explica una vez al encontrar la primera. | `techdata.js`, `remnants.js` |
| 23 | A los voluntarios humanos no se les tira cebo: se les ofrece té y comida, y al final «tienen que volver a casa» en vez de «no se quedan quietos». | `encounter.js` |
| 24 | La mascota ya **no interviene** en los experimentos (no deja comida, no espanta presas, no salpica): solo nota cosas que pasan solas, y esa observación natural sigue contando. | `pet.js` (`NUDGE`) |
| 25 | Los naufragios son patrimonio, como las monedas: los dejas como están y **los reportas**; el puerto paga una recompensa por el aviso. Lo que te llevas son cajas selladas de un bote de suministros perdido. El botón dice «look closer», no «salvage». | `underwater.js` |
| 26 | Los jardines se hacen **con pocas semillas** de plantas distintas; las plantas silvestres se quedan donde están. La misión del herbario pide notas para una guía de campo y deja las plantas creciendo. | `farming.js`, `quests.js` |
| 27 | Sin cambio de mecánica: el señuelo ya funcionaba solo en el hábitat propio de la especie. Ahora el texto lo dice («las acerca donde ya viven, nunca las saca de su hogar»). | `gadgets.js` |
| 28 | El guardaparques cuenta; tú **escribes el informe** del parque con sus conteos, con los dos nombres, y el fondo del parque paga por el informe. | `farms.js` |

Verificado (semilla 286): granja en casa entrega; al otro continente deja paquete y la
estación lo entrega; una especie migrante no se puede criar; la mascota sale de una especie
domesticable; el primer resto explica de dónde viene.

## Ciclo 48: linaje y premios

| # | Decisión | Dónde |
|---|----------|-------|
| 11 | El número de nivel de un linaje ya no se llama «GEN» ni «generación» (que sugería abuelos y nietos). Ahora es **SPLIT n**: cuántas veces se dividió la familia desde el primer pueblo hasta aquí. «Parent/child generation» → «pariente mayor/menor»; «tres generaciones seguidas» → «tres parientes seguidos». Cambiado en encuentro, diario, árbol, tren, becas, biblioteca, biotecnología, investigadores, misiones, ECD y páginas de atlas/catálogo. | `encounter.js`, `journal.js`, `tree.js`, `train.js`, `grants.js`, `library.js`, `biotech.js`, `menu.js`, `wanderers.js`, `quests.js`, `gadgets.js`, `officer.js`, `interiors.js`, `ecd/model.js`, `atlas.js`, `catalogue.js` |
| 12 | Se explica **por qué cambian con la distancia**: los grupos que se expanden a tierras nuevas dejan de encontrarse con los de casa, cambian a su manera y el linaje se divide; cuanto más lejos, más divisiones (como los pinzones de Darwin en las islas). Lo dice el primer encuentro con una especie SPLIT ≥ 1, el libro (antes «Generations far away», ahora «Why species change with distance») y el investigador del camino. | `encounter.js`, `knowledge.js`, `wanderers.js` |
| 13 | Solo el fondo paga por los vínculos de linaje. La feria ya no paga por vínculo: premia **explicar** el árbol a la gente, con una cinta azul y un premio fijo de 20 cr. | `surprises.js` |
| 29 | El consejo de Darwin sobre variantes ya no dice «lejos de aquí» ni depende de la distancia: aparece cuando ya viste una especie con variantes y todavía no descubriste ninguna. | `darwin.js` |
| 30 | La estación de campo ya no promete premios mayores «cerca de otros pueblos»: «aparecen especies nuevas a medida que crecen tus habilidades, y otros hábitats y pueblos tienen las suyas». | `menu.js` |
| 31 | Sin cambio de mecánica: lo paga el fondo de la estación donde publicas, como en la ciencia real (paga quien financia la institución). El texto ahora lo dice. | `menu.js` |

También: dos consejos de Darwin quedaban de antes y contradecían el ciclo 47 («te lo envían mientras caminas», «el señuelo lo saca de su hábitat»); corregidos.

Verificado (semilla 286): encuentro a 300 casillas al este (SPLIT 2) muestra la explicación;
sin errores de consola.
