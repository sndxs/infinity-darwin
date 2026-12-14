# Los desafíos de Darwin: progresión adaptativa y nuevas mecánicas

Diseño de la progresión del juego y de las mecánicas que cierran las brechas
del [mapa de constructos](mapa-constructos.md) (sección 6). Es un documento de
diseño; el estado de implementación está en la sección 8. Los códigos de constructo y los
niveles N0–N4 son los del mapa.

## 1. La idea en una página

El juego tiene dos ritmos que se alternan:

1. **Juego libre.** Explorar, observar, publicar, construir. El juego no
   interrumpe; el modelo de evidencia (ECD) mide en silencio.
2. **Desafíos de Darwin.** Cada cierto tiempo Darwin reaparece con un ejercicio
   de campo corto (3–6 minutos), elegido para la parte de la progresión que está
   más débil o de la que el juego sabe menos. Después, la persona vuelve al juego
   libre.

Tres principios sostienen el diseño:

- **El desafío es una conversación, no un examen.** Darwin propone algo que a él
  le pasó (sus semillas en agua salada, la polilla de Madagascar, sus palomas) y
  lo resuelven juntos. No hay "perder": un desafío fallido deja una pista y vuelve
  más adelante con más andamiaje.
- **Zona de desarrollo próximo.** Cada desafío se ofrece un nivel por encima del
  nivel estimado (si el juego estima N1, el desafío es de N2), con andamiaje que
  se retira a medida que la persona sube.
- **Las mecánicas nuevas nacen en un desafío y luego quedan en el mundo.** Por
  ejemplo, el constructor de hipótesis aparece primero cuando Darwin lo enseña,
  y desde ahí queda disponible en todos los encuentros. Así los desafíos también
  sirven de tutorial escalonado.

## 2. Las fases

| Fase | Cuándo empieza | Qué pasa | Qué hace Darwin |
|---|---|---|---|
| **0 · Llegada** | Inicio | Pueblo inicial, primeros pasos | Nada todavía |
| **1 · Juego libre** | Primer encuentro con Darwin (ya existe) | Explorar sin interrupciones. El ECD junta una línea base | Solo el encuentro inicial; no desafía |
| **2 · Desafíos** | Segunda aparición de Darwin | Juego libre con desafíos periódicos | Un desafío cada 25–35 min de juego |
| **3 · Expediciones** | Cuando 4+ prácticas llegan a N3 | Desafíos largos y abiertos (investigación completa, informe) | Pide investigaciones de varias sesiones y revisa el informe |

### 2.1 Cuándo termina el juego libre

El juego libre debe durar lo suficiente para que la persona descubra el mundo y
para que el modelo tenga una línea base, pero no tanto que se pierda la
oportunidad de enseñar. Regla propuesta:

- Termina cuando han pasado **al menos 30 minutos** de juego desde el primer
  encuentro **y** el modelo tiene datos (n ≥ 3) en al menos 3 constructos.
- Si eso no ocurre, termina igual a los **60 minutos**. Quien no ha generado
  evidencia en una hora probablemente está perdido, y ese es justo el momento de
  que Darwin aparezca.

Los encuentros de Darwin que hoy ocurren cada 10 horas (historia, consejo y
regalo) se reemplazan por este ritmo: el desafío trae la historia y el regalo.

### 2.2 El ritmo de los desafíos

- **Cadencia.** Un desafío cada 25–35 minutos de juego (al azar dentro del rango,
  para que no se sienta como un reloj). Se cuenta tiempo de juego, no tiempo real.
- **Momento oportuno.** Darwin no aparece en medio de un encuentro, un menú o una
  conversación; espera a que la persona esté caminando.
- **Aceptar o posponer.** Darwin silba; al hablarle, la persona puede aceptar o
  decir "Later". Posponer lo mueve 10 minutos, una sola vez. La autonomía
  importa para la motivación, y además posponer mucho es un dato (GAME).
- **Repaso cada cuarto desafío.** El cuarto desafío de cada ciclo mezcla dos
  constructos ya trabajados, en un contexto nuevo. Es práctica espaciada e
  intercalada: lo que mejor predice que lo aprendido se transfiera.

## 3. Cómo elige Darwin el desafío

Cada vez que toca un desafío, el juego calcula una **necesidad** para cada
constructo y elige el más necesitado entre los que están desbloqueados.

```
necesidad(c) = 0.4 · incertidumbre(c)        # 1 − confianza del nivel estimado; vale 1 si n < 3
             + 0.3 · distancia(c)            # niveles que faltan hasta la meta (N3)
             + 0.2 · olvido(c)               # tiempo desde el último desafío de c, normalizado
             + 0.1 · prerrequisito(c)        # c es base de otros constructos débiles
```

Reglas adicionales:

- **Nunca el mismo constructo dos veces seguidas.**
- **Prerrequisitos.** Un constructo se desbloquea cuando sus bases están al menos
  en N1. Por ejemplo, REV necesita HYP; EVI necesita HYP y EXP; MOD necesita EVO.
- **Nivel del desafío** = nivel estimado + 1, con tope N4.
- **Si falla**, el constructo vuelve dentro de dos desafíos, al mismo nivel y con
  más andamiaje.
- **Si acierta dos veces** a un nivel, el siguiente desafío de ese constructo sube
  un nivel aunque el modelo todavía dude.
- **Desempate:** gana el constructo con menos datos. Ante la duda, Darwin
  pregunta donde el juego sabe menos.

Los desafíos son tareas controladas, con dificultad conocida. Por eso su
evidencia pesa más en el modelo (discriminación `a` más alta) que la del juego
libre, y ayudan a afinar rápido la estimación.

## 4. Las brechas y cómo cerrarlas

### Brecha 1 · El nivel N0 no se ve

**Problema.** El modelo tiene cuatro niveles y junta a quien no sabe nada con
quien recién empieza.

**Solución.**

- Agregar un quinto nivel al modelo (`Naive`, θ = −2.5) con prior bajo, y
  observables que solo un N0 produce:
  - Probar el mismo caso varias veces seguidas.
  - Proponer hipótesis al azar, sin observar antes.
  - Salir de los encuentros sin registrar nada.
- **Los desafíos N0→N1 son "paseos guiados".** Darwin hace la primera mitad
  ("Mira: comió 2 bayas rojas. Yo anotaría eso") y la persona la segunda. El
  andamiaje se retira al subir de nivel.

### Brecha 2 · La hipótesis se elige, no se genera

**Problema.** En los encuentros la hipótesis se elige de un menú de 4. No hay
evidencia de que la persona pueda formularla.

**Mecánica nueva: el constructor de hipótesis.** Las reglas de los puzles ya
tienen una gramática pequeña. El constructor la expone como bloques:

```
[ eats ]  if  [ amount ▾ ] [ is ▾ ] [ even ▾ ]   [ AND ▾ ]   [ colour ▾ ] [ is not ▾ ] [ red ▾ ]
```

- Los bloques disponibles crecen con el nivel: primero un atributo y un valor;
  luego la negación; luego Y/O; luego funciones (`echo = pulse × 2 + 1`) e
  intervalos (`lives between 4 and 9`).
- **Hipótesis compuestas** pueden equivaler a la regla verdadera aunque se
  escriban distinto. El juego compara sus predicciones en todos los casos
  posibles, no el texto.
- **Se mide más.** Generar una hipótesis que encaja con todas las notas vale más
  que elegirla de un menú (observable nuevo `hyp_generated`). El menú queda como
  apoyo para N0–N1.
- **Predecir antes de ver.** Antes de revelar un caso de TEST, el juego puede
  preguntar "What do you expect?". Predecir bien con la propia hipótesis es
  evidencia directa de HYP; predecir mal y revisar después es evidencia de REV.

**Desafío: "La polilla de Madagascar".** Darwin muestra una flor con el néctar al
fondo de un tubo larguísimo y pide la regla que predice qué animal la poliniza. Se
construye la hipótesis con bloques, se hace una predicción arriesgada, y el
desafío termina buscando al animal predicho en el mundo.

### Brecha 3 · El razonamiento matemático no se mide por separado

**Problema.** Si alguien falla un encuentro de caza, no se sabe si no sabe
diseñar la prueba o si no reconoce la función.

**Mecánica nueva: las páginas del cuaderno de Darwin.** Son ítems cortos, de
contenido puramente matemático, presentados como notas de Darwin que hay que
completar. Cada uno aísla una subhabilidad de MAT:

| Sub | Ejemplo de ítem | Estándar CCSS |
|---|---|---|
| MAT-L lógica | "This beetle eats amounts that are odd AND above 3. Does it eat 5? 2? 9?" | 2.OA.C.3, MP6 |
| MAT-N número | "Which of these amounts are prime?" | 4.OA.B.4 |
| MAT-F funciones | Tabla pulso → eco con un hueco: 1→3, 2→5, 4→? | 4.OA.C.5, 8.F.A.1 |
| MAT-I intervalos | Recta numérica: marcar dónde vive una especie que "evita 4 a 8" | 6.EE.B.8 |
| MAT-C comparación | Ordenar tres pretendientes por tamaño, con desempate por color | MP1 |
| MAT-S estadística | "3 of 3 berries were eaten. Is that enough to be sure?" | 7.SP.A.1 |

- Aparecen dentro de los desafíos y también como recompensa opcional al
  descansar en un pueblo. Son ítems rápidos, de 20–40 segundos.
- **Diagnóstico cruzado.** Si alguien falla la caza pero acierta MAT-F, el
  problema es de indagación (EXP), y el próximo desafío va a EXP. Si falla
  MAT-F, el desafío trabaja la función primero, sin el ruido del encuentro.
- **Andamiaje que queda.** Al llegar a MAT-F N2 se desbloquea en los encuentros
  una vista de **tabla ordenada** de las observaciones. Ordenar los datos es la
  herramienta que usa la gente que razona bien con funciones.

### Brecha 4 · Física y Química son solo narrativa

**Problema.** El eco y las mezclas son puzles matemáticos sin leyes físicas ni
químicas detrás.

**Mecánica nueva: el banco de pruebas** (en el laboratorio de biotecnología).
Para construir una tecnología bioinspirada hay que descubrir la relación física
que la hace funcionar, variando **una cosa a la vez** en un pequeño experimento.
Cada banco junta EXP (control de variables) con contenido real:

| Tecnología | Inspiración | Experimento | Relación a descubrir | Estándar |
|---|---|---|---|---|
| Sonar | Murciélagos y delfines | Cambiar la distancia al muro, medir el tiempo del eco; repetir en agua | Tiempo ∝ distancia; el sonido viaja ~4 veces más rápido en agua | MS-PS4-1, MS-PS4-2 |
| Pinzas de pico | Pinzones de Darwin | Cambiar el largo del pico y el punto de la semilla, medir la fuerza | Palanca: fuerza × distancia constante | MS-PS2-2 (fuerzas), 4-PS3 |
| Flotador | Peces con vejiga natatoria | Cambiar volumen y masa; ver si flota | Flota si densidad < densidad del agua | 5-PS1-3, MS-PS1-2 |
| Manta térmica | Animales del desierto y del frío | Cambiar el tamaño de un cuerpo, medir cuánto calor pierde | Superficie/volumen: los cuerpos grandes conservan mejor el calor | MS-PS3-3, MS-LS1 |
| Gecko-cinta | Patas de gecko | Cambiar el área de contacto, medir cuánto peso sostiene | Proporcionalidad directa | 7.RP.A.2, MS-PS2 |

Detalles:

- El puzle de **caza** puede usar estas relaciones en vez de funciones
  arbitrarias en algunas especies: el eco de un murciélago sigue la relación del
  sonar.
- Los datos tienen **ruido pequeño**: la persona tiene que repetir mediciones y
  promediar (SAMP), en vez de leer un valor exacto.

**Mecánica nueva: dosificar** (en la mezcla de medicinas). Hoy una medicina es
una receta de esencias. La propuesta es agregar la **concentración**:

- La persona mezcla esencia con agua. Toda medicina tiene una **ventana
  terapéutica**: muy diluida no sirve; muy concentrada enferma. Es un intervalo
  (MAT-I) aplicado a la química de soluciones (razones y proporciones, 6.RP y
  7.RP; MS-PS1-2).
- Los animales grandes necesitan más dosis: la dosis es proporcional a la masa.
  Es razonamiento proporcional con consecuencias visibles.
- **Ácidos y bases.** Algunos venenos son ácidos y se neutralizan con una esencia
  básica. Un indicador vegetal (como el repollo morado) cambia de color según el
  pH: clasificar por color, con química real detrás (MS-PS1-2).
- **Conservación de la masa.** Al mezclar, la balanza del laboratorio muestra que
  la masa total no cambia aunque cambie el color o aparezca espuma (MS-PS1-5).

**Desafío: "Las semillas en agua salada"** (EXP con química y biología). Darwin
quiere saber si las semillas sobreviven a un viaje por mar. La persona decide
cuántos días remojar, en qué concentración de sal y, lo importante, si deja un
grupo sin sal para comparar. Sin grupo control, Darwin pregunta: "But how do we
know they would not have sprouted anyway?"

### Brecha 5 · Falta la selección natural

**Problema.** Las especies cambian con la distancia, pero el juego no explica por
qué.

**Mecánica nueva 1: cada cambio tiene una causa en el hábitat.** Al generar una
variante lejana, sus rasgos cambian **en la dirección que el ambiente favorece**:

- Color más parecido al terreno (camuflaje).
- Pico más fuerte donde las semillas son duras.
- Cuerpo más grande en zonas frías.

El juego ya sabe en qué hábitat vive cada especie, así que es un cambio en el
generador. La persona puede **descubrir el patrón**: comparar parientes de
distintos hábitats y formular la regla ("the desert ones are always pale").

**Mecánica nueva 2: crianza selectiva en las granjas** (usa la función de
granjas recién hecha). Es la historia de las palomas de Darwin:

- En una granja la persona elige qué individuos se reproducen. Las crías heredan
  los rasgos de sus padres con pequeña variación al azar.
- Tras algunas generaciones el rasgo elegido cambia: color, tamaño, la cantidad
  de partes que deja.
- Una granja seleccionada para "deja más esencias" rinde más. El incentivo de
  juego y el concepto van en la misma dirección.

Estándares: MS-LS4-4 (variación y supervivencia), MS-LS4-5 (selección
artificial), MS-LS4-6 (cambio en la proporción de rasgos), HS-LS4-2/3/4.

**Desafío: "Los pinzones y la sequía"** (simulación). Una isla con pinzones de
pico variado. Llega una sequía: solo quedan semillas duras. La persona **predice**
qué pasará con el tamaño de los picos en la siguiente generación, luego mira la
simulación. Es un caso histórico real: la sequía de 1977 en Daphne Major,
estudiada por Peter y Rosemary Grant. Errores comunes que el desafío detecta:

- "Los pájaros desarrollan picos más grandes porque los necesitan": idea
  lamarckiana, una concepción alternativa muy documentada.
- "Todos cambian": confundir el cambio del individuo con el de la población.

### Brecha 6 · No hay modelos (práctica 2 de NGSS)

**Mecánica nueva: el árbol de la vida.** Es el famoso dibujo de Darwin con la
nota "I think" en su cuaderno. En la estación de campo, la persona arrastra
especies secuenciadas para armar un árbol de parentesco:

- Usa el **ADN** (porcentaje compartido) y los **rasgos** como evidencia.
- El juego compara el árbol con el linaje verdadero del generador y muestra
  dónde coincide.
- Con el árbol armado la persona puede **predecir**: "¿qué come una especie
  nueva de esta rama?" Un modelo sirve si predice.
- Los niveles cambian el material: N1 agrupa tres especies; N2 ordena una rama;
  N3 resuelve un conflicto entre rasgos y ADN (convergencia: dos especies se
  parecen sin ser parientes); N4 estima en qué generación se separaron.

Estándares: SEP 2, MS-LS4-2 (similitudes anatómicas y de ancestro común),
HS-LS4-1, CCC "Sistemas y modelos de sistemas".

La simulación de la brecha 5 también es un modelo. Ahí la persona puede cambiar
un parámetro (por ejemplo, cuán dura es la semilla) y ver qué pasa, que es como
se usa un modelo.

### Brecha 7 · OBS y COM no se miden

**OBS · Bitácora de campo.** Darwin pide registrar un número de observaciones
**con lugar y hora** (su lección del Beagle: sus pinzones sin etiquetar). Se mide
si la persona registra lo que importa: dónde, cuándo y en qué individuo. El
desafío de N3 pide notar una regularidad que nadie señaló, por ejemplo que una
especie solo aparece de noche.

**COM · Cartas a Darwin.** Darwin escribió miles de cartas pidiendo
observaciones. En este desafío la persona arma una carta con la estructura
**afirmación – evidencia – razonamiento** (McNeill y Krajcik):

1. Elige la afirmación.
2. Elige qué notas de su diario la apoyan. Elegir notas que no apoyan nada, o
   ignorar la que contradice, se mide.
3. Elige el razonamiento que conecta las dos.

Darwin responde la carta como lo haría un buen revisor. En N3–N4, Darwin envía la
carta de **otro** naturalista con un error, y la persona debe encontrarlo
(evaluar información, SEP 8).

## 5. Catálogo de desafíos

Cada desafío tiene variantes N1–N4. Todos parten de una anécdota verdadera de
Darwin, que reemplaza a las historias actuales.

| # | Desafío | Constructo principal | Anécdota | Mecánica | ¿Existe hoy? |
|---|---|---|---|---|---|
| 1 | Los pinzones sin etiqueta | OBS | Galápagos, 1835 | Bitácora de campo | Nueva |
| 2 | La polilla de Madagascar | HYP | Orquídea de Madagascar, 1862 | Constructor de hipótesis, predicción | Nueva |
| 3 | Semillas en agua salada | EXP | Experimentos de 1855 | Diseño con grupo control | Nueva |
| 4 | El piano de las lombrices | REV | Su último libro, 1881 | Encuentro preparado donde la primera idea falla | Reusa encuentros |
| 5 | Ocho años de percebes | SAMP | Monografía de percebes, 1846–54 | Encuentro con individuos muy variables: hace falta muestra grande | Reusa encuentros |
| 6 | La carta de Wallace | COM, EVI | 1858 | Carta afirmación–evidencia–razonamiento | Nueva |
| 7 | Las palomas del jardín | EVO (selección) | Palomas de fantasía, 1855 | Crianza selectiva en granja | Nueva, sobre granjas |
| 8 | Los pinzones y la sequía | EVO (selección) | Investigación de los Grant, 1977 | Simulación con predicción | Nueva |
| 9 | "I think" | MOD | Cuaderno B, 1837 | Árbol de la vida | Nueva |
| 10 | Las páginas del cuaderno | MAT | Cuadernos de campo | Ítems MAT cortos | Nueva |
| 11 | El eco del murciélago | FIS, EXP | Experimentos de Spallanzani con murciélagos, s. XVIII | Banco de pruebas: sonar | Nueva |
| 12 | Los picos de los pinzones | FIS | Galápagos | Banco de pruebas: palanca | Nueva |
| 13 | La dosis justa | QUI, DIAG | Darwin estudió medicina en Edimburgo y lo dejó | Dosificar, pH | Nueva, sobre medicina |
| 14 | El paciente misterioso | DIAG | Su propia enfermedad crónica, nunca diagnosticada | Caso clínico con síntomas engañosos | Reusa medicina |

Los desafíos 4, 5 y 14 se pueden hacer con las mecánicas actuales: un encuentro
"preparado" (con una especie, regla y casos elegidos de antemano) en vez de uno
al azar. Por eso son buenos candidatos para la primera versión.

## 6. Modelo de evidencia: cambios

- **Constructos nuevos:** OBS, COM, MOD y MAT (con las subescalas L, N, F, I, C,
  S), además de FIS y QUI como contenido. Para no llenar la pantalla de perfil,
  MAT se muestra como un solo constructo con detalle desplegable.
- **Nivel N0** (`Naive`) en todos los constructos.
- **Evidencia de desafío** con discriminación más alta. Al terminar un desafío, el
  juego registra su resultado con su propio observable, por ejemplo
  `ch_seeds_control`.
- **Conexiones entre constructos.** Una red bayesiana pequeña puede ligar
  constructos relacionados: subir en EXP sube un poco la expectativa de EVI.
  Solo es necesaria si el juego necesita elegir bien con pocos datos; la regla
  de necesidad de la sección 3 funciona sin ella.

## 7. Orden sugerido de implementación

Ordenado por valor sobre costo. Cada paso se puede jugar y probar solo, en la
copia dev.

1. **Fases y planificador.** Fin del juego libre, ritmo de 25–35 min, aceptar o
   posponer, la regla de necesidad, y los desafíos 4, 5 y 14, que reusan
   mecánicas que ya existen. Con esto ya está la progresión que describiste.
2. **Las páginas del cuaderno (MAT).** Son ítems cortos y fáciles de generar, y
   desde el comienzo separan el problema matemático del problema de indagación.
3. **El constructor de hipótesis**, con la predicción antes de ver. Es lo que más
   cambia la validez del juego.
4. **Semillas en agua salada y bitácora de campo** (EXP y OBS).
5. **Causa en el hábitat y crianza selectiva** (selección natural).
6. **Árbol de la vida** (modelos).
7. **Bancos de pruebas y dosificar** (Física y Química). Es lo más caro, porque
   cada tecnología necesita su experimento.
8. **Cartas a Darwin** y la **fase de expediciones**.

## 8. Estado de implementación

**Paso 1: hecho** (`src/gen/challenges.js`, `src/scenes/challenge.js`, `src/darwin.js`).

- Fases: juego libre desde el primer encuentro (30 min con datos en 3
  constructos, o 60 min); después, un desafío cada 25–35 min. Se puede posponer
  una vez (10 min); la segunda vez se salta. Las partidas guardadas de antes
  empiezan con el reloj de juego libre 20 minutos atrasado.
- Selección con la regla de necesidad de la sección 3, sin repetir el último
  desafío; cada cuarto desafío es de repaso (pesa el olvido); los fallidos
  vuelven dos desafíos después. Nivel = estimado + 1, y sube tras dos aciertos.
- Cuatro desafíos, cada uno en niveles 1–3, en una página del cuaderno de Darwin:

| Desafío | Constructo | Qué pide | Niveles |
|---|---|---|---|
| Las lombrices y el piano | REV | Notar que un caso nuevo refuta la idea de Darwin y elegir la que explica todas las notas | N2: más distractores; N3: dos ideas sobreviven y hay que elegir la prueba que las separa |
| Ocho años de percebes | SAMP | Ver individuos uno por uno y afirmar cuando queda una sola idea en pie | N1 tacha las ideas refutadas (andamiaje); N2–N3 sin tachar, 4 ideas, reglas compuestas |
| Semillas en agua salada | EXP | Pedir un grupo control; elegir la prueba donde dos ideas rivales difieren | Más pruebas posibles y reglas más complejas |
| El paciente misterioso | EVI (diagnóstico) | Examinar hasta que una sola enfermedad calce con todos los síntomas | N1 tacha las enfermedades descartadas |

  El desafío de semillas (EXP) se adelantó desde el paso 4 en una versión sin
  banco de pruebas, porque reusa las mismas piezas. El diagnóstico apunta a EVI
  porque el modelo aún no tiene el constructo DIAG.
- Observables nuevos `ch_*@nivel` (discriminación 1,8; dificultad según nivel).
  No se usan en la sugerencia de "próximo paso" del perfil, porque solo Darwin
  los activa.

**Pendiente:** pasos 2–8 de la sección 7, el nivel N0 en el modelo y los
constructos nuevos (OBS, COM, MOD, MAT). HYP, EVO y GAME todavía no tienen
desafío propio.

## Referencias adicionales

Además de las del [mapa de constructos](mapa-constructos.md):

- Vygotsky, L. S. (1978). *Mind in society*. Harvard University Press. (Zona de
  desarrollo próximo.)
- Cepeda, N. J., et al. (2006). Distributed practice in verbal recall tasks.
  *Psychological Bulletin, 132*(3). (Práctica espaciada.)
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves
  learning. *Instructional Science, 35*. (Práctica intercalada.)
- Grant, P. R., & Grant, B. R. (2014). *40 years of evolution: Darwin's finches
  on Daphne Major Island*. Princeton University Press.
- Bishop, B. A., & Anderson, C. W. (1990). Student conceptions of natural
  selection and its role in evolution. *Journal of Research in Science Teaching,
  27*(5). (Concepciones alternativas lamarckianas.)
- Ryan, R. M., & Deci, E. L. (2000). Self-determination theory and the
  facilitation of intrinsic motivation. *American Psychologist, 55*(1).
  (Autonomía: aceptar o posponer.)
- Shute, V. J. (2011). Stealth assessment in computer-based games. En *Computer
  games and instruction*. (Medir sin interrumpir el juego.)
- NGSS Lead States (2013): MS-PS1-2, MS-PS1-5, MS-PS2-2, MS-PS3-3, MS-PS4-1,
  MS-PS4-2, MS-LS4-2, MS-LS4-4, MS-LS4-5, MS-LS4-6, HS-LS4-1 a 4.
- CCSS Matemática: 6.RP, 7.RP.A.2, además de los citados en el mapa.

Como en el mapa, las referencias se citaron de memoria: conviene verificar
códigos y años antes de usarlas en un documento formal.

Para lo que viene después de N4 (niveles de magíster, doctorado y una escala sin techo), ver [techo-doctorado.md](techo-doctorado.md).
