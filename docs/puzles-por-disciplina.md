# Puzles propios de cada disciplina (propuesta)

## El problema

Hoy los cuatro comportamientos (alimentación, cortejo, caza y hábitat) son el
mismo puzle lógico-matemático con otro nombre:

- **Alimentación:** "le gustan las cantidades pares", "solo lo azul", aunque la especie sea de Química o de Física.
- **Caza:** una función numérica (`n × 2 + 1`, el resto de dividir por 3, cuadrados...). En Biología o Física eso es matemática disfrazada.
- **Cortejo:** elegir el máximo o el mínimo de un rasgo cualquiera.
- **Hábitat:** un intervalo de un número.

Saber biología, química o física no ayuda. Además, las reglas que llegan como
candidatas a menudo violan el conocimiento del área (por ejemplo, un rebote
más alto que la caída) y no hay forma de descartarlas razonando.

## El principio

**Cada puzle usa un concepto real del área.** Quien ya sabe algo del tema
puede:

1. leer bien lo que ve (por ejemplo, reconocer que HCl es un ácido);
2. descartar hipótesis imposibles antes de probar (la energía no aparece de la nada);
3. elegir pruebas arriesgadas con criterio de experto.

El ciclo de indagación no cambia: observar, proponer una hipótesis, probar
donde podría fallar, revisión de pares. Las evidencias que registra el modelo
ECD (`hyp_commit`, `test_risky`, etc.) siguen igual. Lo que cambia es el
contenido.

**Por qué se puede hacer:** cada comportamiento ya funciona como una
interfaz: un espacio de entradas que se ajusta en la prueba, una regla
oculta, el resultado, las hipótesis rivales y la prueba arriesgada. Basta con
dar a cada disciplina su propio espacio de entradas y su propio catálogo de
reglas.

## Biología: razonar como biólogo

| Comportamiento | Lo que ves y ajustas | Reglas ocultas (conceptos) |
|---|---|---|
| ALIMENTACIÓN (dieta) | Alimento: baya, semilla, hoja, néctar, escarabajo, oruga, pez; color: verde, marrón, rojo-amarillo de advertencia; tamaño 1–6 | Gremio trófico (herbívoro, insectívoro, frugívoro, granívoro, carnívoro); aposematismo (evita presas de colores de advertencia); límite de la boca (solo hasta tamaño k); combinaciones en especies evolucionadas |
| CAZA (forrajeo óptimo) | Distancia a la presa y tamaño de la presa → ¿la persigue? | Persigue si la ganancia supera el costo (tamaño × k ≥ distancia); umbral de distancia; solo presas pequeñas. Quien conozca el forrajeo óptimo sabe que importa la relación entre las dos cosas |
| CORTEJO (selección sexual) | Dos pretendientes: tamaño, brillo del plumaje, simetría | Señales honestas: prefiere el más simétrico o el más brillante; preferencia por lo intermedio |
| ANIDAR (tolerancia térmica) | Temperatura (°C) | Rango de tolerancia, como hoy pero en grados reales. Los ectotermos y los endotermos tienen rangos distintos |

**Microscopio (nuevo, solo Biología):** con el hisopo se obtiene también una
muestra de CÉLULAS. En la estación de campo hay un MICROSCOPIO que muestra la
célula dibujada (pared, cloroplastos, núcleo, vacuola, flagelo...). Hay que
clasificarla: célula animal, vegetal, de hongo o bacteria; procariota o
eucariota. Un acierto da puntos y queda como evidencia en el modelo ECD. Es la
destreza de un biólogo: reconocer estructuras y deducir de ellas.

## Química: compuestos químicos reales

| Comportamiento | Lo que ves y ajustas | Reglas ocultas (conceptos) |
|---|---|---|
| ALIMENTACIÓN (qué absorbe) | Un compuesto con su fórmula: HCl, CH₃COOH, NaOH, NH₃, NaCl, KNO₃, C₆H₁₂O₆, C₂H₅OH, CO₂, H₂O, CaCO₃, H₂O₂… (unos 15) | Ácidos, bases, sales, compuestos orgánicos (con carbono, salvo los carbonatos), iónicos o moleculares, "contiene oxígeno", "contiene un halógeno", combinaciones. **Las propiedades no se muestran:** hay que saber que HCl es un ácido |
| ELABORAR (estequiometría) | Gotas de reactivo → burbujas de gas | Coeficientes (2 burbujas por gota), reactivo limitante (sube y después se estanca), reacción 2:1 (la mitad, redondeada hacia abajo). El valor de la química es reconocer la meseta del limitante |
| REMOJO (pH) | pH de 1 a 14 | Rango de pH, con un lenguaje de ácido, neutro o básico: "solo en agua neutra o algo básica (7–9)" |
| CORTEJO (feromonas) | Dos pretendientes: largo de la cadena de carbono de la feromona, polaridad, volatilidad | Elige la cadena más corta (más volátil, viaja más lejos) o la que está más cerca de su propio largo |

## Física: leyes físicas

| Comportamiento | Lo que ves y ajustas | Reglas ocultas (conceptos) |
|---|---|---|
| ABSORCIÓN (luz) | Color de la luz (de rojo a ultravioleta) e intensidad 1–6 | **Efecto fotoeléctrico:** absorbe solo si la frecuencia supera un umbral, sin importar la intensidad. Resonancia: solo a su frecuencia propia. La hipótesis clásica "basta con más intensidad" queda como rival, y la prueba arriesgada es la que separa las dos |
| REBOTE (caza) | Altura de caída → altura de rebote | Coeficiente de restitución (rebote = altura × e), pérdida fija. **El rebote nunca supera la caída** (conservación de la energía): quien sabe física descarta esas hipótesis sin probar |
| FLOTAR (hábitat) | Densidad del líquido (agua dulce a muy salada) | Flota si el líquido es más denso que su cuerpo (umbral); las especies que bucean, al revés |
| CORTEJO (canto) | Dos pretendientes: frecuencia, amplitud, ritmo | Resonancia: elige la frecuencia más cercana a la suya; o la mayor amplitud |

## Matemática

Queda casi igual: sus puzles ya son matemáticos (paridad, primos, múltiplos,
funciones, sucesiones). Se suman sucesiones (aritméticas y geométricas) y
divisibilidad en las bandadas ("se une a bandadas con un número de miembros
múltiplo de 4").

## Plantas

Siguen con crecimiento, floración y nutrientes, que ya son de biología
vegetal. Se puede ajustar el lenguaje a la fotosíntesis (horas de luz → hojas).

## Lo que también hay que tocar

- **Desafíos de Darwin y la pestaña de evaluación** (`ecd/items.js`, `gen/challenges.js`): hoy usan la alimentación genérica. Pasarían a usar la de cada disciplina, o quedarían con la versión matemática para la prueba corta.
- **Partidas v3 existentes:** las hipótesis abiertas de las especies que cambian de puzle se reinician (las reglas ya publicadas se conservan). La rama v3 todavía no tiene jugadores reales.
- **Literatura (revistas):** las afirmaciones publicadas usan `ruleText`, así que se adaptan solas.

## Orden propuesto

1. **Química:** alimentación con compuestos, estequiometría y pH. Es el cambio más claro.
2. **Física:** fotoeléctrico, rebote y flotación.
3. **Biología:** dieta, forrajeo, selección sexual y el microscopio.
4. **Matemática:** sucesiones y divisibilidad.
5. Desafíos de Darwin y pestaña de evaluación.
6. Pruebas con el autopiloto, que juega como alguien con y sin conocimiento del área.

## Estado

**Química: hecha** (`src/disciplines/chemistry.js`). Los comportamientos se
eligen con `behaviourFor(sp, key)` en `src/behaviours.js`: una disciplina con
puzles propios los usa, y las demás siguen con los genéricos hasta que les
toque.

- **Alimentación:** 16 compuestos reales; solo se ve la fórmula (HCl, NaHCO3, C6H12O6...).
- **Elaborar:** gotas de ácido → burbujas, con coeficientes, reactivo limitante, proporción 2:1 o 3:1 y neutralización.
- **Remojo:** pH 1–14, con una tira de indicador universal.
- **Cortejo:** moléculas de olor con largo de cadena, grupo funcional (-OH, -CHO, -COOH, -COO-, -CO-) e intensidad.

En las partidas guardadas, las notas y las hipótesis abiertas de especies de
Química se reinician al cargar (`migratePuzzles`); lo publicado se conserva.

**Probado:** con FOCUS en Bezuling (Química), el autopiloto jugó 8 encuentros,
refutó "Absorbs acids" con NH3 y MgSO4 y estableció dos reglas
("Absorbs organic compounds" y "Soaks only in acidic water (pH 3-6)"), que se
publicaron en la estación. Las revistas generan artículos de Química con los
datos nuevos. No hubo errores.

**Física: hecha** (`src/disciplines/physics.js`).

- **Absorber luz:** color (frecuencia, de rojo a ultravioleta) y brillo. Las reglas son el umbral fotoeléctrico (la frecuencia importa, el brillo no), una banda de resonancia, o umbral más brillo mínimo.
- **Rebotar:** altura de caída → altura de rebote: una fracción fija (coeficiente de restitución), una pérdida fija de energía o un choque perfectamente elástico.
- **Flotar:** densidad del agua salada (1.00–1.22 g/mL); flota si el líquido es al menos tan denso como su cuerpo.
- **Cortejo:** llamadas con frecuencia, amplitud y tempo; la regla típica es la resonancia con su propia frecuencia.

Además, Física trae **hipótesis rivales que violan una ley** y que encajan con
las notas: "cualquier luz lo bastante brillante sirve" (la idea clásica), "la luz
más roja tiene más energía", un rebote que supera la altura de caída, o "el
líquido denso lo hunde". Quien sabe física las descarta sin gastar pruebas
(`wrongRule` en cada comportamiento; `buildCandidates` agrega como máximo una).

**Probado (Física):** con FOCUS en Papis, el autopiloto estableció
"Chooses the call closest to its own frequency, f2 (resonance)" y
"Absorbs light from yellow up" y las publicó. No hubo errores. En 768 listas de
hipótesis, 289 incluían una rival que viola una ley.

**Biología: hecha** (`src/disciplines/biology.js`).

- **Alimentación:** baya, semilla, hoja, néctar, escarabajo, oruga o pez; color verde, marrón o rojo-amarillo; tamaño 1–6. Las reglas son gremios tróficos (herbívoro, frugívoro, granívoro, insectívoro...), aposematismo (no come presas de colores de advertencia) y límite de la boca.
- **Caza (forrajeo óptimo):** tamaño de la presa y distancia → ¿la persigue? La regla típica es "tamaño × k ≥ distancia".
- **Cortejo (selección sexual):** tamaño, brillo del plumaje y simetría; señales honestas y selección estabilizadora.
- **Anidar:** temperatura de −10 a 45 °C; rango de tolerancia.

**Microscopio** (`src/scenes/microscope.js`): al pasar el hisopo por una especie
de Biología también se guarda una lámina de células. En el microscopio de la
estación de campo (o del laboratorio de biotecnología) se ve una célula: la del
animal mismo o algo que vivía en él o que comió (bacteria, hongo, planta). Hay
que clasificarla y elegir la estructura que lo prueba. Un acierto completo da
+3 notas de Biología y evidencia `cell_id` (EVI) en el modelo ECD.

**Probado (Biología):** con FOCUS en Shimonut, el autopiloto estableció
"Eats any plant food" y "Chases when the meal is worth the run" y clasificó
6 láminas en la estación (acertó 4, como estaba programado). No hubo errores.

**Matemática: hecha** (`src/disciplines/math.js`).

- **Alimentación:** semillas numeradas del 1 al 30. Las reglas son pares, primos, cuadrados perfectos, múltiplos, divisores de 24 o 30, triangulares, Fibonacci, y combinaciones.
- **Apilar (sucesiones):** día n → piedras de su torre. Las sucesiones son aritméticas, geométricas, cuadrados, triangulares, Fibonacci y alternadas.
- **Bandadas (divisibilidad):** tamaño de la bandada 1–24. Las reglas son múltiplos de k, resto r al dividir por m, divisores de m, primos y cuadrados.
- **Cortejo:** cada pretendiente baila 3 pasos. Prefiere el patrón aritmético, el simétrico, el creciente, la suma mayor, la suma par o el producto mayor.

**Probado (Matemática):** con FOCUS en Miriling, el autopiloto refutó
"Eats divisors of 24" con la semilla 15 y estableció "Eats multiples of 3" y
"Arithmetic: 1 stone on day 1, 2 more each day". No hubo errores.

**Desafíos de Darwin y prueba de evaluación: adaptados.** Usan los puzles de la disciplina de la especie (`behaviourFor`).
evaluación siguen con la alimentación genérica (paso 5 del orden propuesto).
