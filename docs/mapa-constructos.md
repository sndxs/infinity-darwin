# Mapa de constructos de Infinity Darwin

**Qué es este documento.** Un mapa de desarrollo (*construct map*, en el sentido de Wilson, 2005) de las
competencias que el juego exige y ejercita: cómo crece una persona que parte sin saber nada hasta
desempeñarse como experta, qué conducta del juego muestra cada nivel, y con qué estándares
internacionales se relaciona. Complementa el modelo ECD ([ECD.md](ECD.md)) y el argumento de validez
([whitepaper-assessment.md](whitepaper-assessment.md)).

**Estado.** Mapa construido a partir del código actual (commit `b0389d9`). Distingue entre lo que el
juego **ya mide** (observables en `src/ecd/model.js`), lo que **ejercita pero no mide**, y lo que **falta**.

---

## 1. Cómo leer el mapa

### 1.1 Niveles

Todos los constructos usan la misma escala de cinco niveles. El nivel 0 describe a quien no sabe nada
de nada: es el punto de partida que el juego tiene que poder recibir.

| Nivel | Nombre | Idea general | Nivel ECD actual del juego |
|---|---|---|---|
| N0 | Ingenuo | Actúa sin conectar acciones con datos; la respuesta "es así porque sí". | Novice (no se distingue de N1) |
| N1 | Inicial | Usa una herramienta o regla cuando se la sugieren; razona con un caso a la vez. | Novice |
| N2 | En desarrollo | Coordina varios casos; aplica estrategias de forma inconsistente. | Developing |
| N3 | Competente | Aplica estrategias de manera sistemática y las justifica. | Proficient |
| N4 | Experto | Elige estrategias por su valor informativo, anticipa objeciones, evalúa el trabajo de otros. | Expert |

> El modelo ECD del juego tiene 4 niveles (Novice–Expert). Este mapa agrega N0 para describir la
> entrada; en la escala del juego N0 y N1 caen juntos en *Novice*.

### 1.2 Arquitectura

```
                 ┌──────────────── PRÁCTICAS DE INDAGACIÓN (núcleo) ────────────────┐
                 │ OBS observar y registrar → HYP hipótesis → EXP experimentar →    │
                 │ EVI evidencia y argumento → REV revisión → SAMP muestreo/replicación │
                 │ COM comunicar y evaluar información                               │
                 └───────────────────────────────────────────────────────────────────┘
   APLICACIONES:  DIAG razonamiento diagnóstico (medicina) · DIS diseño bioinspirado (biotecnología)
   RAZONAMIENTO MATEMÁTICO (estructura de los puzles): MAT-L lógica y clasificación · MAT-N número ·
                  MAT-F funciones · MAT-I intervalos · MAT-C comparación multiatributo · MAT-S estadística
   CONOCIMIENTO DISCIPLINAR (contexto): BIO conducta, ecología, genética, evolución, salud ·
                  FIS ondas, luz, energía · QUI materia, propiedades, reacciones
   CONTROL:       GAME comprensión del juego (varianza irrelevante al constructo)
```

| Constructo del mapa | ¿Medido hoy? | ID en el juego |
|---|---|---|
| OBS Observar y registrar | Parcial (dentro de HYP/GAME) | `hyp_timing`, `encounter_use` |
| HYP Formular hipótesis | Sí | HYP |
| EXP Diseñar experimentos | Sí | EXP |
| EVI Evidencia y argumentación | Sí | EVI |
| SAMP Muestreo y replicación | Sí | SAMP |
| REV Revisión de creencias | Sí | REV |
| COM Comunicar y evaluar información | Parcial (repartido) | `prop_*`, `lit_*` |
| DIAG Razonamiento diagnóstico | Parcial | `diagnose` |
| DIS Diseño bioinspirado | Parcial | `tech_build`, `mix_plan` |
| EVO Evolución y genética | Sí | EVO |
| MAT Razonamiento matemático | No (implícito en el éxito de los puzles) | — |
| FIS / QUI contenidos | No (sobre todo narrativo) | — |
| GAME | Sí | GAME |

### 1.3 La dificultad que ya trae el juego

El mundo genera especies más difíciles a medida que el jugador se aleja del primer pueblo (una
generación o *tier* cada 140 casillas). Esto ya es una progresión de tareas alineada con el mapa:

| Tier | Conductas por especie | Alimentación (MAT-L) | Caza/respuesta (MAT-F) | Hábitat (MAT-I) | Cortejo (MAT-C) |
|---|---|---|---|---|---|
| 0 | 2 (alimentación + 1) | Un atributo (color, forma o cantidad) | `n + b` o mitad redondeada | Intervalo ancho (4–6) | Máximo o mínimo de un rasgo |
| 1 | 3 | 25 % reglas compuestas Y/O | `a·n + b`, resto (módulo), reflejo `s − n`, tope, cuadrado, triangulares | Intervalo angosto (2–5) | 30 % "el más cercano a v" |
| 2 | 3 | 50 % compuestas | ídem | 30 % intervalo invertido (complemento) | 55 % desempate por un segundo rasgo |
| 3+ | 4 | hasta 75 % compuestas | ídem | ídem | ídem |

Química recibe +10 % de reglas compuestas; cada disciplina pondera distinto los atributos (ver §4).

---

## 2. Prácticas de indagación (núcleo)

### OBS · Observar y registrar

*Recoger datos sin sesgo antes de concluir, registrar dónde y en qué condiciones, y distinguir
observación de interpretación.*

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | Mira sin registrar; no sabe qué es un dato. Confunde "lo vi" con "así es". | Sale de encuentros sin OBSERVE; no abre el JOURNAL. | Darwin: "escribe todo, y sobre todo DÓNDE". El journal registra solo. |
| N1 | Observa cuando se le pide; registra un caso aislado. | Un OBSERVE y propone de inmediato. | Tip de `hyp_timing`: "un caso no hace una teoría". |
| N2 | Junta varios casos antes de interpretar; nota el contexto (hábitat). | 3+ observaciones antes de proponer; vuelve al hábitat registrado (`habitat_known`). | Guía de campo; especies que solo aparecen en su hábitat. |
| N3 | Observa de forma sistemática, separa dato de inferencia, usa el registro para planificar. | Revisa notas antes de proponer; usa el journal para localizar especies y relativos. | Especies con varias conductas: hay que organizar qué se sabe de cada una. |
| N4 | Decide qué observar según lo que falta saber; anticipa sesgos del muestreo natural. | Sabe que la búsqueda natural muestra más "sí" que "no" (al menos 60 % de lo que se observa al buscar comida son casos positivos) y pasa a TEST para ver los "no". | — |

**Estándares.** NGSS SEP 3 (planificar y llevar a cabo investigaciones) y SEP 4 (analizar e interpretar
datos); Bases Curriculares de Chile, Ciencias Naturales: *Observar y plantear preguntas*; PISA 2025:
conocimiento procedimental. **Investigación:** Lehrer & Schauble (2004) sobre el paso de "casos" a
"datos" como distribución.

### HYP · Formular hipótesis

*Proponer explicaciones que den cuenta de TODOS los datos, en el momento adecuado, y comprometerse con ellas
de forma provisional.*

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | No distingue hipótesis de hecho; adivina o "le gusta porque sí". | No usa HYPOTHESIS, o elige al azar. | El menú de hipótesis muestra que hay explicaciones rivales. |
| N1 | Propone una idea a partir de un solo caso o del caso más llamativo. | Propone tras 1–2 observaciones (`hyp_timing` negativo); hipótesis contradichas por sus propias notas (`hyp_consistent` negativo). | El juego marca la contradicción con la nota que la refuta. |
| N2 | Comprueba que la idea encaje con todos los casos vistos, pero a menudo se queda en reglas de un atributo. | Hipótesis consistentes en especies tier 0; dificultad con reglas Y/O. | Especies tier 1+ con reglas compuestas. |
| N3 | Genera hipótesis compuestas (Y/O, excepciones, intervalos) consistentes con todo y se compromete a probarlas. | `hyp_consistent` y `hyp_commit` positivos también en tier 2+; formula preguntas explícitas en las propuestas (`prop_question`). | Propuestas de financiamiento: escribir la hipótesis "probaré si X ocurre cuando Y". |
| N4 | Mantiene varias hipótesis activas, sabe qué datos las separarían y formula predicciones arriesgadas. | Usa la LENTE solo cuando quedan muchas rivales (`lens_use`); predice mezclas antes de hacerlas (`mix_plan`). | — |

**Límite del juego.** En los encuentros la hipótesis se **elige** entre 4 candidatas consistentes con lo
conocido (`buildCandidates`); generarla desde cero solo ocurre en las propuestas de financiamiento. Eso
techa la evidencia de N3–N4 (ver §6).

**Estándares.** NGSS SEP 1 (hacer preguntas) y SEP 6 (construir explicaciones); NGSS Apéndice H,
"el conocimiento científico se basa en evidencia empírica"; PISA 2025, *explicar fenómenos
científicamente*; Chile, *Observar y plantear preguntas*. **Investigación:** Klahr & Dunbar (1988),
búsqueda en el espacio de hipótesis; Bruner, Goodnow & Austin (1956), adquisición de conceptos;
Lawson (1978), razonamiento hipotético-deductivo.

### EXP · Diseñar experimentos

*Elegir pruebas informativas: casos nuevos, una variable a la vez, y pruebas donde las hipótesis
rivales predicen cosas distintas.*

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | Prueba al azar o repite lo mismo; no ve el experimento como pregunta. | Repite la misma prueba con el mismo ejemplar (`test_novel` negativo). | Paciencia limitada: cada prueba cuesta. |
| N1 | Prueba casos nuevos, pero cambia varias cosas a la vez. | `test_cov` negativo: cambia cantidad, color y forma juntos. | Tip de control de variables. |
| N2 | Controla variables (cambia una cosa por vez) aunque no siempre elige la variable útil. | `test_cov` positivo; aún pruebas donde todas las rivales coinciden. | Ver las rivales en HYPOTHESIS antes de probar. |
| N3 | Diseña pruebas discriminantes: donde las rivales difieren. | `test_discrim` positivo; usa señuelos con un solo rasgo cambiado en cortejo. | Reglas con desempate y "el más cercano a v". |
| N4 | Planifica secuencias óptimas (máxima información por prueba) y considera el costo. | Pocas pruebas por conducta establecida; planifica método y muestra en propuestas (`prop_method`, `prop_sample`); usa señuelos y hábitats a propósito (`lure_use`). | — |

**Estándares.** NGSS SEP 3; NGSS CCC 2 (causa y efecto); PISA 2025, *construir y evaluar diseños de
investigación científica*; Chile, *Planificar y conducir una investigación*. **Investigación:** Chen &
Klahr (1999), estrategia de control de variables; Zimmerman (2007), revisión del desarrollo del
pensamiento científico; Kuhn (1989).

### EVI · Evidencia y argumentación

*Poner a prueba las ideas donde pueden fallar, juzgar cuándo la evidencia basta, y argumentar y
evaluar afirmaciones (propias y ajenas) desde la evidencia.*

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | Una sola confirmación "prueba" la idea; no considera contraejemplos. | Lleva a revisión por pares afirmaciones sin pruebas. | La revisión por pares rechaza y muestra un contraejemplo. |
| N1 | Busca casos que confirman (estrategia de prueba positiva). | Solo pruebas "seguras" donde todas las ideas coinciden (`test_risky` negativo); rechazos en revisión. | Tip: "una buena prueba es una que tu hipótesis podría PERDER". |
| N2 | Acepta que un contraejemplo refuta; empieza a buscar pruebas arriesgadas. | Mezcla de pruebas seguras y arriesgadas; revisiones aprobadas a veces. | Revisión por pares con explicación del caso que falló. |
| N3 | Prueba sistemáticamente donde la idea puede fallar; solo afirma lo que sostienen sus datos. | `test_risky` y `peer_review` positivos; propuestas honestas (`prop_honest`). | Revistas con afirmaciones de otros investigadores. |
| N4 | Evalúa críticamente afirmaciones publicadas (tamaño muestral, replicación), distingue ausencia de evidencia de evidencia de ausencia. | Contrasta afirmaciones de la biblioteca con sus datos (`lit_critical`); refuta o replica publicaciones. | — |

**Estándares.** NGSS SEP 7 (argumentar a partir de evidencia); NGSS Apéndice H, "el conocimiento
científico está abierto a revisión"; PISA 2025, *interpretar datos y evidencia críticamente*; Chile,
*Analizar e interpretar evidencias* y *Evaluar*; CCSS Math MP3 (construir argumentos viables y
criticar el razonamiento de otros). **Investigación:** Wason (1960); Klayman & Ha (1987), estrategia de
prueba positiva; Osborne, Erduran & Simon (2004), niveles de argumentación; McNeill et al. (2006),
afirmación–evidencia–razonamiento.

### REV · Revisión de creencias

*Cambiar las ideas cuando la evidencia las contradice y usar el caso fallido para encontrar una mejor.*

Los niveles siguen las respuestas a datos anómalos de Chinn & Brewer (1993): ignorar, rechazar,
excluir, dejar en suspenso, reinterpretar, cambio periférico, cambio de teoría.

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | Ignora o rechaza el dato que contradice ("el animal se equivocó"). | Se va del encuentro tras una refutación (`revise_speed` negativo). | El juego conserva el caso refutador en las notas. |
| N1 | Abandona la idea pero propone otra igual de contradicha. | `revise` negativo: la nueva hipótesis no explica el caso nuevo. | Tip: "tu próxima idea debe explicar ese caso". |
| N2 | Hace cambios periféricos que explican el caso nuevo. | `revise` positivo con varios intentos. | Especies con reglas compuestas, donde el ajuste local no basta. |
| N3 | Reestructura la hipótesis (cambia de atributo, agrega una condición Y/O) usando todos los casos. | Revisión rápida y correcta tras la refutación. | Afirmaciones publicadas que sus datos contradicen. |
| N4 | Revisa también el conocimiento ajeno y explica por qué la evidencia anterior engañaba (muestra pequeña, sesgo). | Refuta afirmaciones de revistas con sus datos (`lit_critical` con REV). | — |

**Estándares.** NGSS Apéndice H, "abierto a revisión a la luz de nueva evidencia"; PISA 2025,
conocimiento epistémico; Chile, *Evaluar*. **Investigación:** Chinn & Brewer (1993); Kuhn, Amsel &
O'Loughlin (1988), coordinación teoría–evidencia.

### SAMP · Muestreo y replicación

*Reunir casos de distintos individuos y encuentros; entender que la confianza crece con muestras
mayores y con la replicación.*

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | Un individuo representa a toda la especie. | Afirma con un solo encuentro (`multi_session` negativo). | Las conductas exigen al menos 2 individuos. |
| N1 | Acepta reunir "algunos" casos porque la regla lo pide, sin saber por qué. | Recoge ADN cuando hay hisopos (`sample_dna`). | Papers con n = 2, 4, 8, 16, 32. |
| N2 | Sabe que más individuos dan más confianza; replica en otro encuentro. | `multi_session` positivo; papers de replicación con n = 4–8. | Premios mayores por muestras más grandes. |
| N3 | Planifica el tamaño muestral antes de investigar; muestrea varios individuos de especies ya secuenciadas. | `prop_sample` (n ≥ 4), `pop_sample`, `replication` positivos. | Revistas con afirmaciones basadas en muestras chicas. |
| N4 | Razona sobre variabilidad y representatividad; desconfía de resultados con n pequeño. | Critica publicaciones por su muestra (`lit_critical`); replicación hasta n = 32. | — |

**Estándares.** NGSS SEP 4 y SEP 5; CCSS Math 7.SP.A.1 (una muestra informa sobre una población si es
representativa) y 7.SP.A.2 (variación entre estimaciones de muestras); PISA 2025, conocimiento
procedimental (repetición, incertidumbre). **Investigación:** Watson & Callingham (2003), jerarquía de
alfabetización estadística; Lehrer & Schauble (2004).

### COM · Comunicar y evaluar información

*Leer críticamente lo que otros publican, comunicar resultados con honestidad y adaptar el mensaje a
la audiencia (financistas, colegas).*

| Nivel | Lo que hace la persona | Cómo se ve en el juego | Qué la mueve al siguiente nivel |
|---|---|---|---|
| N0 | No lee ni escribe sobre su trabajo; acepta lo publicado como verdad. | No abre la BIBLIOTECA ni escribe propuestas. | Suscripción a revistas al publicar. |
| N1 | Lee resúmenes; escribe propuestas vagas. | `lit_read`; propuestas sin pregunta ni método. | El oficial de fondos pide pregunta, método y muestra. |
| N2 | Estructura la propuesta (pregunta, método, muestra), aún sin ajustarla al financista. | `prop_question`, `prop_method` positivos. | Financistas con intereses distintos. |
| N3 | Ajusta la comunicación a la audiencia y declara lo que no se sabe. | `prop_fit`, `prop_honest` positivos. | Afirmaciones publicadas por contrastar. |
| N4 | Evalúa fuentes, replica afirmaciones ajenas y contribuye a la comunidad (aventuras de colaboración, replicación). | `lit_critical`, aventuras de replicación del tablón. | — |

**Estándares.** NGSS SEP 8 (obtener, evaluar y comunicar información); PISA 2025, *investigar,
evaluar y usar información científica para la toma de decisiones*; Chile, *Comunicar*; CCSS Math MP3
y MP6 (precisión).

---

## 3. Aplicaciones

### DIAG · Razonamiento diagnóstico (rama de medicina)

*Inferir la causa a partir de síntomas compartidos entre enfermedades: examinar hasta que solo una
explicación encaje, y luego intervenir.* Es el mismo ciclo hipotético-deductivo aplicado a un caso
clínico (Elstein, Shulman & Sprafka, 1978).

| Nivel | Lo que hace la persona | Cómo se ve en el juego |
|---|---|---|
| N0 | Trata al azar o no nota que el animal está enfermo. | Usa cualquier medicina sin EXAMINE. |
| N1 | Asocia un síntoma con una enfermedad ("tose → gripe"). | Trata tras un síntoma aunque varias enfermedades lo comparten (`diagnose` negativo). |
| N2 | Examina más, pero a veces se detiene con dos candidatas. | Aciertos y errores mezclados. |
| N3 | Examina hasta que solo queda una enfermedad compatible con todos los síntomas. | `diagnose` positivo de forma estable; sube de rango médico. |
| N4 | Razona a nivel poblacional: brotes, contagio, prevención (inmunidades tecnológicas). | Completa aventuras de brote; anticipa riesgos propios (veneno, frío). |

**Estándares.** NGSS LS1.A y LS2.A (salud y ecosistemas); MS-LS2 sobre interdependencias; NGSS SEP 6;
PISA 2025, *explicar fenómenos científicamente*. Reglas de síntomas como conjuntos: CCSS HSS-CP.A.1
(Y, O, NO).

### DIS · Diseño bioinspirado (biotecnología y mezclas)

*Usar el conocimiento de un ser vivo para resolver un problema humano (biomimética) y predecir el
resultado de combinar materiales por sus propiedades.*

| Nivel | Lo que hace la persona | Cómo se ve en el juego |
|---|---|---|
| N0 | Junta objetos sin propósito; mezcla al azar. | Intenta construir sin partes ni reglas (`tech_build` negativo). |
| N1 | Sigue la receta cuando la lee. | Construye el primer ítem de una línea siguiendo la lista. |
| N2 | Relaciona la estructura del animal con la función del invento (garra → pala). | Construye niveles 2–3; usa máquinas para fabricar productos. |
| N3 | Predice qué mezcla se formará a partir de propiedades conocidas. | `mix_plan` positivo. |
| N4 | Optimiza: elige qué tecnologías construir según el problema (enfermedades, hábitats, dinero), con restricciones de costo. | Combina inmunidades, señuelos y máquinas con estrategia. |

**Estándares.** NGSS 1-LS1-1 (diseñar una solución imitando cómo plantas y animales usan sus partes
externas); NGSS ETS1.A–C (definir problemas, desarrollar y optimizar soluciones); NGSS CCC 6
(estructura y función); PISA 2025, uso de información para decidir.

---

## 4. Razonamiento matemático en los puzles (MAT)

Cada conducta es un problema matemático disfrazado. El juego no mide estas habilidades por separado:
quedan implícitas en el éxito del puzle. Separarlas permitiría saber **por qué** una persona falla
(¿no sabe diseñar pruebas, o no reconoce un número primo?).

| Sub-constructo | Puzle del juego | Contenido | Progresión (N0 → N4) | Estándares |
|---|---|---|---|---|
| MAT-L Lógica y clasificación | ALIMENTACIÓN / NUTRIENTES: ¿qué ofrendas acepta? (cantidad 1–6, color, forma) | Clasificación por atributos, negación, conjunción (Y) y disyunción (O) | Clasifica por un rasgo visible → usa la negación ("no rojo") → reglas Y → reglas O → distingue Y de O con casos críticos | CCSS HSS-CP.A.1 (uniones, intersecciones, complementos); NGSS CCC 1 (patrones); Bruner et al. (1956) |
| MAT-N Número | ALIMENTACIÓN en especies de Matemática | Par/impar, primos (2, 3, 5), múltiplos de 3, "al menos / a lo más / exactamente" | Cuenta → compara cantidades → par/impar → múltiplos → primos | CCSS 2.OA.C.3 (par/impar), 4.OA.B.4 (factores, múltiplos, primos) |
| MAT-F Funciones | CAZA / CONTEO / ECO / PREPARACIÓN; CRECIMIENTO en plantas (entrada → salida) | `n + b`, `a·n + b`, mitad redondeada, resto (módulo), reflejo `s − n`, `n²`, triangulares `1 + … + n`, función con tope | Ve pares sueltos → reconoce "suma algo" → tasa de cambio (`a`) → funciones no lineales y por tramos → elige entradas que separan familias de funciones | CCSS 4.OA.C.5 (patrones), 4.NBT.B.6 (cociente y resto), 8.F.A.1 (función como regla), 8.F.B.4 (modelos lineales), HSF-IF.C.7b (funciones por tramos), HSF-BF.A.1 |
| MAT-I Intervalos | NIDIFICACIÓN / BANDADA / ASOLEO / REMOJO; FLORACIÓN en plantas | Intervalo `[lo, hi]` en una escala de 1 a 12 y su complemento | Un punto "bueno" → "entre dos valores" → busca los dos bordes → intervalo complemento → búsqueda binaria de bordes | CCSS 6.EE.B.8 (desigualdades en la recta), 6.NS.C.7 (orden) |
| MAT-C Comparación multiatributo | CORTEJO: ¿qué pretendiente elige? (tamaño, tono, marcas 1–5) | Máximo/mínimo de un rasgo, cercanía a un valor, desempate lexicográfico, "ninguno" ante empate | Compara un rasgo → identifica qué rasgo importa → "más cercano a v" → regla de desempate | NGSS CCC 3 (escala, proporción y cantidad); CCSS MP7 (estructura) |
| MAT-S Estadística y muestreo | Papers con n = 2…32, ADN poblacional | Tamaño muestral, variabilidad, replicación | Ver SAMP | CCSS 7.SP.A.1–2; Watson & Callingham (2003) |

Prácticas matemáticas que atraviesan todo: MP1 (perseverar), MP2 (razonar abstracta y
cuantitativamente), MP3 (argumentar), MP7 (estructura), MP8 (regularidad en el razonamiento
repetido). En Chile: las habilidades de *Resolver problemas, Argumentar y comunicar, Modelar y
Representar* de las Bases Curriculares de Matemática.

**Énfasis por disciplina.** Cada disciplina pondera distinto los atributos y las funciones
(`WEIGHTS`, `HUNT_W`, `COURT_W`). Biología favorece color y forma (clasificación); Matemática favorece
par/impar, primos y múltiplos (teoría de números) y el módulo; Física favorece umbrales (al menos / a
lo más) y el reflejo `s − n`; Química favorece negaciones y reglas compuestas.

---

## 5. Conocimiento disciplinar (BIO, FIS, QUI)

### BIO · Biología: el contenido más fuerte del juego

| Tema | Dónde aparece | Progresión esperada | Estándares |
|---|---|---|---|
| Conducta animal | Alimentación, cortejo, caza, nidificación | La conducta "es caprichosa" → sigue reglas → las reglas cumplen una función (alimentarse, reproducirse, sobrevivir) | NGSS LS1.D (procesamiento de información), LS2.D (conducta social y grupal), LS4.C (adaptación) |
| Plantas | Nutrientes, crecimiento según la luz, floración según la temperatura | Las plantas "no hacen nada" → responden al ambiente → respuestas cuantificables | NGSS LS1.C (materia y energía en organismos), LS1.B (crecimiento) |
| Hábitats | Pasto, bosque, desierto, agua; especies en su hábitat | Los animales están "en cualquier parte" → cada especie tiene un hábitat → la distribución se explica por necesidades | NGSS LS2.A (relaciones en ecosistemas), LS4.D (biodiversidad) |
| Genética | ADN, cromosomas, ploidía, rasgos, similitud entre parientes | El ADN es "algo que todos tienen" → cada especie tiene un genoma → los parientes comparten más ADN → las mutaciones (fusión y fisión de cromosomas, rasgos ganados y perdidos) explican diferencias | NGSS LS3.A (herencia), LS3.B (variación); Duncan, Rogat & Yarden (2009) |
| Evolución | Generaciones según la distancia, linajes, comparación con el ancestro | Las especies son fijas → hay parecidos entre especies → descendencia con modificación → evidencia molecular de ancestro común | NGSS LS4.A (evidencia de ancestro común), LS4.B (selección natural, no modelada aún); Catley, Lehrer & Reiser (2005) |
| Salud y enfermedad | Síntomas, contagio, brotes regionales, medicinas | Enfermarse es "mala suerte" → las enfermedades tienen causas (hongo, gusano, herida, virus) → se transmiten en poblaciones | NGSS LS1.A, LS2.A; MS-LS1-3 (sistemas del cuerpo, a nivel general) |
| Biomimética | Líneas de tecnología por familia | Ver DIS | NGSS 1-LS1-1 |

### FIS y QUI · Física y Química: hoy, sobre todo narrativa

Hay que decirlo con honestidad, porque afecta la inferencia de extrapolación del argumento de validez:
en las especies de Física y Química, **la estructura del puzle es matemática** y el contenido físico o
químico es el **disfraz narrativo**.

| Disciplina | Lo que el juego muestra | Concepto real que evoca | ¿Se aprende el concepto? |
|---|---|---|---|
| Física | Pulsos: ondas, haces, chispas; ECO: fuerza del pulso → ecos; ASOLEO: luz 1–12 | Ondas y reflexión (NGSS PS4.A), luz y energía (PS3.B, PS4.B), umbrales | No: la relación entrada–salida es arbitraria, no sigue leyes físicas |
| Física (tecnología) | Resortes, electricidad estática, sonar, espejos solares, aletas, vejiga natatoria | Elasticidad, carga, ecolocalización, energía radiante, flotación y presión | Solo descriptivo (texto de los ítems) |
| Química | Reactivos: cristal, gota, vapor; PREPARACIÓN: gotas de salmuera → burbujas; REMOJO: acidez 1–12 | Estados de la materia (PS1.A), reacciones (PS1.B), escala de acidez | Parcial: la acidez como intervalo se parece a un rango de pH tolerado, pero sin química real |
| Química (mezclas) | Esencias con 2 propiedades; una receta se forma si están todas sus propiedades | Reactivos y productos; propiedades de sustancias | Lógica de conjuntos, no química (el "producto" no depende de cantidades ni de conservación de la materia) |
| Matemática | Fichas: círculo, cuadrado, triángulo; conteo; bandadas | Formas geométricas, número | Sí en número y funciones (ver MAT); la geometría es solo etiqueta |

**Progresión que el juego podría sostener** (si se agregan mecánicas, §6): Física: los fenómenos son
"magia" → tienen magnitudes medibles → relaciones cuantitativas (eco y distancia, luz y temperatura) →
leyes que permiten predecir. Química: las sustancias "se juntan" → tienen propiedades → al reaccionar
forman sustancias nuevas → la materia se conserva y las cantidades importan (Smith, Wiser, Anderson &
Krajcik, 2006).

---

## 6. Brechas y recomendaciones

1. **N0 no es visible.** El modelo de 4 niveles junta al que no sabe nada con el que empieza. Agregar un
   nivel "Ingenuo" o un *prior* distinto para la primera hora de juego permitiría ver el crecimiento
   inicial, que es el más importante en clase.
2. **Generar hipótesis vs. elegirlas.** En los encuentros la hipótesis se elige de un menú. Para
   evidencia de N3–N4 en HYP: un modo "hipótesis libre" (armar la regla con bloques: atributo, operador,
   valor, Y/O) en tiers altos.
3. **Constructos nuevos sugeridos:** OBS (observar y registrar), COM (comunicar y evaluar información)
   y DIAG (razonamiento diagnóstico) ya tienen observables; faltaría agruparlos como constructos
   propios. MAT necesita observables nuevos: por ejemplo, el tipo de regla con que más falla cada
   jugador (Y/O, módulo, intervalo invertido).
4. **Física y Química con contenido real.** Opciones: que los puzles de Física sigan relaciones físicas
   reales (eco ∝ distancia, temperatura ∝ luz con saturación), y que las mezclas de Química respeten
   cantidades (proporciones y conservación). Así EVO tendría pares en FIS y QUI.
5. **Selección natural.** La evolución hoy es "mutación con la distancia". Falta el mecanismo (variación,
   herencia, selección por el ambiente: NGSS LS4.B). Una idea: que el hábitat de la región explique qué
   rasgos cambiaron entre generaciones.
6. **Modelos.** NGSS SEP 2 (desarrollar y usar modelos) no tiene correlato. Candidato: el árbol
   filogenético del journal como modelo que el jugador construye y revisa (Schwarz et al., 2009).
7. **Dependencias entre constructos.** ECD.md ya lo anota: una red bayesiana con un padre "razonamiento
   científico" permitiría compartir evidencia entre HYP, EXP, EVI y REV.

---

## 7. Trayectoria de una persona que parte de cero

1. **Primer contacto (N0).** Sale del pueblo, Darwin la recibe y le explica observar, anotar y probar.
   Los primeros encuentros son especies tier 0 con reglas de un atributo.
2. **Del caso al patrón (N1 → N2).** El tip "un caso no hace una teoría" y el costo de la paciencia la
   llevan a observar más antes de proponer. Las notas contradictorias aparecen marcadas.
3. **Del dato al experimento (N2).** TEST con control de variables; la revisión por pares rechaza
   afirmaciones débiles y muestra el contraejemplo.
4. **Del experimento al argumento (N2 → N3).** Pruebas arriesgadas, primeros papers, ADN y relativos.
   Viajar más lejos trae reglas compuestas, módulos e intervalos angostos.
5. **De lo propio a lo comunitario (N3 → N4).** Revistas de otros investigadores, propuestas a
   financistas, replicaciones con n grande, diagnóstico de brotes, granjas y reservas que exigen
   conocer todas las conductas de una especie, y tecnología que convierte conocimiento en soluciones.

---

## Referencias

**Estándares y marcos**

- Mineduc (2012, 2015). *Bases Curriculares de Ciencias Naturales y de Matemática*, 1° básico a 2° medio. Ministerio de Educación de Chile. (Habilidades de investigación científica; habilidades de Matemática: resolver problemas, argumentar y comunicar, modelar, representar.) Verificar la redacción exacta por nivel en curriculumnacional.cl.
- National Governors Association Center for Best Practices & Council of Chief State School Officers (2010). *Common Core State Standards for Mathematics*.
- NGSS Lead States (2013). *Next Generation Science Standards: For States, By States*. Apéndices F (prácticas), G (conceptos transversales) y H (naturaleza de la ciencia).
- National Research Council (2012). *A Framework for K-12 Science Education: Practices, Crosscutting Concepts, and Core Ideas*. National Academies Press.
- OECD (2023). *PISA 2025 Science Framework* (borrador). OECD Publishing.

**Progresiones de aprendizaje y medición**

- Corcoran, T., Mosher, F. A., & Rogat, A. (2009). *Learning Progressions in Science: An Evidence-Based Approach to Reform* (CPRE Research Report RR-63).
- Wilson, M. (2005). *Constructing Measures: An Item Response Modeling Approach*. Lawrence Erlbaum.
- Wilson, M. (2009). Measuring progressions: Assessment structures underlying a learning progression. *Journal of Research in Science Teaching, 46*(6), 716–730.

**Pensamiento científico**

- Bruner, J. S., Goodnow, J. J., & Austin, G. A. (1956). *A Study of Thinking*. Wiley.
- Chen, Z., & Klahr, D. (1999). All other things being equal: Acquisition and transfer of the control of variables strategy. *Child Development, 70*(5), 1098–1120.
- Chinn, C. A., & Brewer, W. F. (1993). The role of anomalous data in knowledge acquisition. *Review of Educational Research, 63*(1), 1–49.
- Klahr, D., & Dunbar, K. (1988). Dual space search during scientific reasoning. *Cognitive Science, 12*(1), 1–48.
- Klayman, J., & Ha, Y.-W. (1987). Confirmation, disconfirmation, and information in hypothesis testing. *Psychological Review, 94*(2), 211–228.
- Kuhn, D. (1989). Children and adults as intuitive scientists. *Psychological Review, 96*(4), 674–689.
- Kuhn, D., Amsel, E., & O'Loughlin, M. (1988). *The Development of Scientific Thinking Skills*. Academic Press.
- Lawson, A. E. (1978). The development and validation of a classroom test of formal reasoning. *Journal of Research in Science Teaching, 15*(1), 11–24.
- Wason, P. C. (1960). On the failure to eliminate hypotheses in a conceptual task. *Quarterly Journal of Experimental Psychology, 12*(3), 129–140.
- Zimmerman, C. (2007). The development of scientific thinking skills in elementary and middle school. *Developmental Review, 27*(2), 172–223.

**Argumentación, datos y modelos**

- Lehrer, R., & Schauble, L. (2004). Modeling natural variation through distribution. *American Educational Research Journal, 41*(3), 635–679.
- McNeill, K. L., Lizotte, D. J., Krajcik, J., & Marx, R. W. (2006). Supporting students' construction of scientific explanations by fading scaffolds in instructional materials. *Journal of the Learning Sciences, 15*(2), 153–191.
- Osborne, J., Erduran, S., & Simon, S. (2004). Enhancing the quality of argumentation in school science. *Journal of Research in Science Teaching, 41*(10), 994–1020.
- Schwarz, C. V., et al. (2009). Developing a learning progression for scientific modeling. *Journal of Research in Science Teaching, 46*(6), 632–654.
- Watson, J., & Callingham, R. (2003). Statistical literacy: A complex hierarchical construct. *Statistics Education Research Journal, 2*(2), 3–46.

**Contenidos disciplinares**

- Catley, K., Lehrer, R., & Reiser, B. (2005). *Tracing a Prospective Learning Progression for Developing Understanding of Evolution*. Documento encargado por el National Research Council.
- Duncan, R. G., Rogat, A. D., & Yarden, A. (2009). A learning progression for deepening students' understandings of modern genetics across the 5th–10th grades. *Journal of Research in Science Teaching, 46*(6), 655–674.
- Elstein, A. S., Shulman, L. S., & Sprafka, S. A. (1978). *Medical Problem Solving: An Analysis of Clinical Reasoning*. Harvard University Press.
- Smith, C. L., Wiser, M., Anderson, C. W., & Krajcik, J. (2006). Implications of research on children's learning for standards and assessment: A proposed learning progression for matter and the atomic-molecular theory. *Measurement: Interdisciplinary Research and Perspectives, 4*(1–2), 1–98.

Para la progresión del juego (juego libre y desafíos periódicos de Darwin) y las mecánicas que cierran sus brechas, ver [desafios-darwin.md](desafios-darwin.md).

Para lo que viene después de N4 (niveles de magíster, doctorado y una escala sin techo), ver [techo-doctorado.md](techo-doctorado.md).
