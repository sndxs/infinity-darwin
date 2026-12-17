# v4: self-improvement via papers

Rama `v4-papers`. Ciclo: leer un paper de aprendizaje basado en juegos o de
didáctica de las ciencias → extraer ideas → analizar si mejoran el juego (y si
respetan las reglas del diseño: títulos solo por ECD, enseñar ≠ evaluar) →
implementar → probar → anotar aquí.

Las partidas de v4 usan su propia clave; la primera vez copian la partida de
v3 (sin tocarla).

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
