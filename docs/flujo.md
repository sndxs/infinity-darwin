# Títulos por ECD, avisos de XP y modelo de flujo

## 1. Títulos: solo desde el modelo ECD

Antes, los títulos (B.Sc., M.Sc., Ph.D., Professor, Laureate) se compraban con
puntos de publicación por disciplina. Ahora salen **solo** del modelo de
estudiante ECD (`src/ecd/model.js`). Ya no hay puntos de premio: los papers dan
dinero y reputación, pero no títulos.

| Nivel ECD   | Título        |
|-------------|---------------|
| Novice      | Student       |
| Developing  | Student       |
| Proficient  | Undergraduate |
| Expert      | B.Sc.         |
| Researcher  | M.Sc.         |
| Doctor      | Ph.D.         |
| Luminary    | Professor     |
| Frontier    | Laureate      |

- **Título en ciencia (SCIENCE)**: es el nivel que alcanzan **4 de las 5**
  habilidades centrales de indagación (HYP, EXP, EVI, SAMP, REV). Una sola
  habilidad puede quedar rezagada.
- **Título por disciplina**: la misma evidencia de indagación también se
  acumula en la disciplina donde ocurrió (el contexto de la tarea, `setTask`).
  El título de Química mide cómo investigas especies de química.
- **Certeza**: un título se otorga cuando el modelo está al menos **70 %
  seguro** de que estás en ese nivel o más arriba (`secureLevel`). Los niveles
  de investigación además exigen haber resuelto bien tareas difíciles.
- **Se conserva**: un título otorgado no se quita, como un diploma. El nivel
  actual se muestra al lado ("now Proficient") y puede subir o bajar con la
  evidencia.
- Los beneficios del título (más paciencia, tachado automático, una
  confirmación menos, una observación extra) dependen ahora del nivel ECD
  actual en la disciplina.

## 2. Avisos de XP

XP = rating abierto de la habilidad × 100 (`xpOf`). En el mapa, cada medio
segundo, `progressNews` revisa si hubo un cambio **significativo**:

- ganancia de **15 XP o más** sobre la mejor ya anunciada → "You gained +N XP
  Hypothesis forming";
- una habilidad sube de nivel → "Your HYPOTHESES skill reached Expert level!";
- un título nuevo (ciencia o disciplina) → "NEW TITLE: ..." con fanfarria.

Las bajadas no se anuncian, pero se ven en la Testing Station. En una partida
antigua, la primera revisión toma el estado actual como punto de partida, sin
una avalancha de avisos.

## 3. Modelo de flujo (`src/ecd/flow.js`)

La dificultad de un puzzle ya **no depende de la distancia**. Cada especie
recibe una **dificultad d** (en la escala de las antiguas generaciones: 0 =
primer puesto, 5+ = variantes, sin techo, tope práctico 16) la primera vez que
se necesita, elegida para la **zona de flujo** del jugador en esa disciplina.
Desde d salen:

- la regla oculta (simple, combinada, con desempate…);
- las hipótesis rivales;
- la frecuencia de individuos con variante genética;
- la evidencia necesaria para la revisión de pares;
- el premio en dinero.

Una vez elegida, la dificultad queda **fija** para esa especie, así la ciencia
del mundo es coherente (literatura, réplicas, investigadores rivales). La
generación sigue mostrándose (GEN) y sigue mandando en lo que es novedad:
cuántas conductas tiene la especie, su linaje, la exploración. El encuentro
muestra ambas: `GEN 8 · CHALLENGE 3`.

### Cómo se estima el flujo F por disciplina

- **Inicio**: desde el ECD (promedio del rating de las habilidades centrales,
  combinado con el rating de la disciplina si ya hay datos).
  Novice → 0, Proficient → 2, Expert → 4, Doctor → 8.
- **Señales del juego**:
  - regla establecida en 1 encuentro: +0,7; en 2: +0,45; en 3–4: +0,2;
    en 5–7: 0; en más: −0,2 (fue difícil);
  - resolver por encima de F suma además 0,3 × (d − F);
  - encuentros seguidos sin avance sobre la misma especie (sin nuevas
    confirmaciones, sin hipótesis, sin revisión): −0,25, −0,5, −0,75…
- **Asignación**: d = redondeo de F más una pequeña variación (−1, 0, 0, 0, +1),
  para que no todos los puzzles sean iguales.

### Evidencia ponderada por dificultad

Resolver un puzzle difícil es evidencia más fuerte. Durante un encuentro, las
observables centrales (hipótesis, experimentos, evidencia, muestreo,
revisión) usan una dificultad de ítem desplazada: b + 0,25 × (d − 2). La
revisión de pares en la estación usa el mismo contexto. Así se puede llegar a
Researcher, Doctor y más allá resolviendo puzzles difíciles, estés donde
estés. Antes, esas habilidades casi no podían pasar de Expert, porque ninguna
tarea normal era lo bastante difícil.

### Partidas antiguas

Las especies ya estudiadas conservan su dificultad original (su generación);
el flujo se aplica a las especies nuevas.

## Pruebas (2026-12-17)

- Novato: una especie de gen 9 sale con dificultad 0 y regla simple.
- Bot jugando 15 min: F sube de 1 a ~2,2–2,5 y los puzzles pasan de d0 a d3.
  Aparecen avisos de XP, de nivel y de título.
- F alto (10): una especie de gen 1 sale con d9 (17 % de variantes, 7
  confirmaciones). Tras 4 encuentros sin avance, F baja a 8,5.
- Nota: con el bot (que juega casi perfecto), B.Sc. en ciencia llega en unos
  15 minutos. Con jugadores reales conviene revisar la calibración.
