# Un techo sin límite: del nivel Experto al doctorado y más allá

Continuación del [mapa de constructos](mapa-constructos.md) y de los
[desafíos de Darwin](desafios-darwin.md). Aquí se diseña qué viene después del
nivel N4 (Experto) y cómo un jugador puede llegar a trabajar como un
investigador de doctorado dentro del juego, sin que el juego se quede sin
problemas difíciles. Es un documento de diseño: nada de esto está implementado.

## 1. El problema: hoy el techo es bajo

Hoy el juego se puede "terminar" en lo cognitivo, aunque el mundo sea infinito:

- **Las reglas son deterministas.** Un caso que contradice una idea la refuta
  para siempre. La ciencia real casi nunca es así: hay ruido, variación y
  excepciones.
- **Cada regla vive aislada.** Cada conducta de cada especie es un puzle
  independiente. No hay leyes generales que descubrir, ni teoría.
- **El mundo es infinito, pero el tipo de problema no crece.** Una especie de la
  generación 30 tiene reglas algo más complejas que una de la generación 3, pero
  se resuelve igual.
- **Los grados (B.Sc. a Laureate) se ganan acumulando puntos**, no demostrando
  competencias de cada nivel.
- **El modelo de evaluación tiene 4 niveles fijos.** No puede representar a
  alguien que sigue mejorando después de "Experto".

Un doctorado no es saber resolver puzles más difíciles del mismo tipo. Es un
cambio de tipo de trabajo:

1. Elegir la propia pregunta, en un campo donde nadie sabe la respuesta.
2. Razonar con datos ruidosos, confusores y modelos.
3. Construir teoría: leyes generales, no hechos aislados.
4. Hacer una contribución original, escribirla y defenderla ante pares.
5. Evaluar, enseñar y dirigir el trabajo de otros.

El diseño de este documento agrega esas cinco capas. Además las genera con un
procedimiento cuya dificultad no tiene tope.

## 2. La escala completa

Los niveles N0–N4 del mapa de constructos se mantienen. Sobre ellos se agregan
tres niveles con nombre y una escala abierta.

| Nivel | Nombre | Equivale a | Qué cambia en el trabajo |
|---|---|---|---|
| N0–N4 | Ingenuo a Experto | Escolar a pregrado avanzado | Resolver bien problemas que otro planteó, en un mundo determinista |
| **N5** | Investigador | Magíster | Razonar con incertidumbre: ruido, variación, confusores, potencia estadística. Planificar estudios con presupuesto |
| **N6** | Doctor | Doctorado | Plantear la propia pregunta, hacer una contribución original al conocimiento del mundo, escribirla y defenderla |
| **N7** | Referente | Postdoctorado, académico | Construir teoría que unifica muchos hallazgos; evaluar y dirigir el trabajo de otros; detectar anomalías que obligan a cambiar la teoría |
| **N∞** | Frontera | Investigación abierta | Problemas que el juego genera sin tope de dificultad. El nivel es un número que puede seguir subiendo |

Correspondencia con marcos de referencia:

- **Descriptores de Dublín** (Espacio Europeo de Educación Superior): N4 calza
  con el primer ciclo (grado), N5 con el segundo (máster) y N6 con el tercero
  (doctorado). El tercer ciclo exige "contribución mediante investigación
  original que amplía la frontera del conocimiento", "concebir, diseñar,
  implementar y adaptar un proceso sustancial de investigación" y "análisis
  crítico, evaluación y síntesis de ideas nuevas y complejas".
- **Marco Europeo de Cualificaciones (EQF)** y **CINE/ISCED 2011**: N5 ≈ nivel
  7, N6 ≈ nivel 8.
- **Vitae Researcher Development Framework** (Reino Unido): sus cuatro dominios
  (conocimiento y capacidades intelectuales; efectividad personal; gobernanza y
  organización de la investigación; compromiso, influencia e impacto) dan la
  estructura de N6–N7.
- **Modelo de juicio reflexivo de King y Kitchener**: las etapas 6–7
  ("las conclusiones se construyen y se revisan con evidencia nueva") son
  típicas de estudiantes de posgrado. Es el constructo epistémico del nivel
  alto.
- **GAISE II** (estadística, ASA 2020): los niveles A, B y C cubren hasta N4;
  N5 pide inferencia formal y diseño de estudios.

## 3. Constructos nuevos para el techo

A los constructos del mapa se agregan cuatro, que solo empiezan a tener sentido
desde N4:

| Código | Constructo | Qué es |
|---|---|---|
| **STAT** | Inferencia bajo incertidumbre | Separar señal de ruido, estimar con intervalos, calcular cuántos casos hacen falta, no confundir "no encontré efecto" con "no hay efecto" |
| **CAUS** | Razonamiento causal | Distinguir correlación de causa, detectar confusores, aleatorizar, controlar |
| **THEO** | Construcción de teoría | Proponer leyes que valen para muchas especies, predecir casos nunca vistos, integrar hallazgos dispersos |
| **EPI** | Juicio epistémico | Calibrar la propia confianza, reconocer los límites de lo que se sabe, cambiar de teoría cuando la evidencia lo exige (King y Kitchener; Kuhn) |

Los constructos de antes también suben. En N5–N7, por ejemplo, EXP incluye el
diseño con presupuesto y la potencia; COM incluye el informe completo y la
defensa; REV pasa de revisar una regla a revisar una teoría.

## 4. Las mecánicas, capa por capa

### Capa N5 · El mundo se vuelve ruidoso

**4.1 Conducta probabilística.** Desde cierta distancia (por ejemplo, la
generación 6) las especies obedecen su regla solo con cierta probabilidad. Un
"Likes even amounts" con fiabilidad 85 % a veces rechaza un número par.

- Un caso en contra ya no refuta. Hay que juntar muestras y decidir con
  estadística.
- El cuaderno muestra proporciones ("par: 17 de 20 SÍ; impar: 3 de 20 SÍ") y,
  desde N5, un intervalo de confianza que el jugador aprende a leer.
- La fiabilidad baja con la distancia, sin tope. Con ruido más alto se necesitan
  muestras más grandes. Es un eje infinito de dificultad.

**4.2 Variación individual y covariables ocultas.** Cada individuo tiene un
estado que cambia su conducta: hambre, edad, estación, hora del día.

- Ejemplo: una especie come lo rojo "solo cuando tiene hambre"; el hambre se
  nota en un rasgo visible (delgadez). La regla real es una interacción, y quien
  no la ve concluye que la especie es "inconsistente".
- Las estaciones ya existen en los mercados; aquí se vuelven una variable de la
  naturaleza.

**4.3 Confusores.** El generador crea correlaciones que engañan a propósito. Por
ejemplo, en el desierto hace más calor **y** hay más bayas azules: una especie
parece preferir lo azul cuando en realidad prefiere el calor.

- La única forma de separar las causas es el experimento controlado: TEST deja
  fijar una variable y cambiar la otra.
- Desafío de Darwin para N5: **"Los gusanos y el clima"**, basado en sus
  experimentos con lombrices y suelo, donde el jugador debe descubrir cuál de
  dos variables correlacionadas es la causa.

**4.4 Presupuesto y potencia.** Los estudios grandes cuestan: días, cebos,
dinero de los fondos. Antes de un estudio, el jugador fija el tamaño de la
muestra.

- Una muestra muy chica puede no detectar un efecto real. El juego lo muestra
  de forma honesta: "con n = 6 tenías 30 % de probabilidad de verlo".
- Una muestra demasiado grande gasta presupuesto que no vuelve.
- Calza con los fondos que ya existen: las propuestas pasan a pedir un cálculo
  de muestra.

### Capa N6 · La contribución original

**4.5 Leyes del mundo.** Hoy el generador del mundo tiene regularidades que
nadie mira. El diseño las vuelve objeto de investigación. Cada mundo (cada
semilla) tiene un conjunto de **leyes ocultas**, verdaderas y comprobables:

- "Las especies de Física prefieren reglas de reflejo para cazar."
- "Una conducta se hereda en el linaje: el descendiente conserva la regla del
  ancestro con una mutación pequeña."
- "Las especies acuáticas toleran rangos más estrechos que las del desierto."
- "La complejidad de las reglas crece con la generación."
- Leyes generadas al azar para cada mundo, para que no se puedan buscar en
  internet.

El jugador propone una ley en el **tablero de teoría**, con alcance y
condiciones ("en las familias de Química, desde la generación 4..."). El juego
la contrasta con los datos **del propio jugador**, no con la verdad completa:
una ley está apoyada solo si la evidencia reunida alcanza. Es la diferencia entre
tener razón y poder demostrarlo.

**4.6 Predecir lo nunca visto.** La prueba fuerte de una teoría es predecir.
Con una ley de herencia, el jugador puede anotar la regla de una especie de la
generación 12 **antes** de encontrarla. Al encontrarla, el juego compara.

- El mundo es infinito, así que siempre hay especies sin ver para predecir.
- Las predicciones acertadas valen mucho más que las explicaciones a posteriori.

**4.7 El problema que Darwin no resolvió: la herencia.** Darwin nunca supo cómo
se heredan los rasgos. Su teoría de la "pangénesis" estaba equivocada, y la
respuesta (Mendel) se conoció después de su muerte. El juego tiene genomas
(`genetics.js`), pero hoy no tienen relación con la conducta.

- La propuesta es que la **regla de cada conducta quede escrita en el genoma**:
  ciertos tramos del ADN codifican el tipo de regla y sus parámetros.
- Descubrir ese código genético es el gran problema abierto del juego. Se ataca
  comparando el ADN de parientes con sus conductas, cruzando datos de muchas
  especies.
- Tiene grados de solución: descubrir qué tramo controla la conducta de
  alimentación; luego qué controla el color preferido; luego el código
  completo, que permite leer la conducta de una especie solo con su ADN.
- Narrativamente, es el momento en que el jugador **supera a Darwin**. Darwin lo
  reconoce: "You have found what I spent my life looking for."

**4.8 La tesis.** El título de doctor deja de ganarse por puntos. Para llegar a
N6 el jugador tiene que:

1. **Elegir una pregunta abierta.** El juego ofrece un registro de problemas
   abiertos en la Sociedad Infinita (sobre leyes, linajes, la herencia), y el
   jugador también puede formular la suya en el tablero de teoría.
2. **Escribir una propuesta** ante un comité. Los oficiales de fondos que ya
   existen (con modelo de lenguaje) hacen de comité: preguntan por la pregunta,
   el método, la muestra y qué resultado refutaría la idea.
3. **Investigar** a lo largo de varias sesiones.
4. **Escribir la tesis** con una estructura: pregunta, métodos, resultados,
   alcance, limitaciones. El juego arma el borrador con los datos reales del
   jugador; el jugador elige qué afirmar y con qué evidencia.
5. **Defenderla.** Tres examinadores (modelo de lenguaje con rúbrica) hacen
   preguntas: explicaciones alternativas, tamaño de muestra, hasta dónde
   generaliza. Darwin es el director de tesis y ayuda a preparar la defensa.

Las limitaciones honestas suman: un examinador valora que el jugador diga qué
no sabe. Eso mide EPI.

### Capa N7 · Teoría, comunidad y anomalías

**4.9 Revisor y editor.** El jugador recibe manuscritos de investigadores del
juego con fallas plantadas:

- Muestra chica, o conclusión que no sigue de los datos.
- "p-hacking": probar muchas conductas y publicar la única que salió.
- Confusor no controlado.
- Generalizar de una especie a toda la familia.

El jugador escribe el dictamen (aceptar, pedir cambios, rechazar) y marca qué
falla vio. Más arriba, como editor, recibe dictámenes contradictorios de otros
revisores y decide. La literatura actual del juego ya tiene conclusiones
equivocadas; esto la amplía.

**4.10 Metaanálisis y sesgo de publicación.** Varios artículos estudian lo
mismo con muestras distintas y resultados distintos. El jugador los combina,
pondera por tamaño de muestra y descubre que la revista solo publica resultados
positivos: los negativos están en un cajón (que el jugador puede pedir). Es la
crisis de replicabilidad, jugada.

**4.11 Laboratorio propio.** Con el título de doctor, el jugador puede tomar
estudiantes (personajes del juego). Cada estudiante:

- Hace trabajo de campo en paralelo, lo que acelera la investigación.
- Tiene concepciones erróneas propias (por ejemplo, concluye con n = 2, o
  confunde correlación con causa).
- El jugador debe revisar sus informes, detectar los errores y explicarlos. Si
  no los detecta, el error llega a la publicación y una réplica posterior lo
  expone.

Enseñar es una forma de aprender (aprendizaje por enseñanza; Fiorella y Mayer).
Y la calidad del laboratorio mide al jugador como mentor.

**4.12 Anomalías y cambio de teoría.** Cuando el jugador ya tiene leyes
apoyadas, el generador produce especies **raras** que las violan. Por ejemplo,
un linaje donde la herencia salta una generación, o una especie cuya conducta
depende de otra especie (simbiosis).

- La primera reacción esperable es tratarla como error.
- Si se acumulan, el jugador tiene que decidir si hace un ajuste a la teoría
  ("vale excepto en simbiontes") o la reemplaza por otra más general.
- Es la revisión de creencias de REV llevada a escala de teoría, como describen
  Kuhn y Chinn y Brewer.

### Capa N∞ · La frontera infinita

**4.13 Problemas generados sin tope.** La dificultad de un problema se arma
con parámetros independientes, y cada uno puede crecer:

| Parámetro | Qué aumenta |
|---|---|
| Profundidad de la regla | Reglas con más términos y anidadas (Y dentro de O dentro de NO) |
| Ruido | Menor fiabilidad: hacen falta muestras más grandes |
| Variables ocultas | Más estados internos que interactúan |
| Confusores | Más correlaciones engañosas |
| Alcance | De una especie a un linaje, a una familia, a todo el mundo |
| Presupuesto | Menos recursos para el mismo problema |
| Interacciones entre especies | Ecosistemas: depredador y presa, competencia, simbiosis |

Siempre se puede generar un problema más difícil que el último resuelto. Así
el techo es de verdad infinito, sin escribir contenido a mano.

**4.14 Ecosistemas.** En los niveles más altos, las especies se influyen entre
sí: si sube la población de una presa, sube la del depredador. El jugador puede
modelar la dinámica (con un simulador simple tipo Lotka-Volterra) y predecir
qué pasará en una región si una especie desaparece. Es modelación de sistemas
(práctica 2 de NGSS y concepto transversal 4), al nivel de investigación.

**4.15 Premios de la Sociedad Infinita.** Algunos problemas abiertos tienen
premio. Un mundo compartido (la misma semilla para una clase) podría tener un
tablero con quién resolvió qué primero: ciencia como comunidad, con prioridad y
replicación entre jugadores.

## 5. El papel de Darwin a lo largo del techo

La relación con Darwin cambia, y eso marca el avance:

| Etapa | Darwin es | Qué hace |
|---|---|---|
| N0–N4 | Mentor | Propone desafíos y explica (lo que hay hoy) |
| N5 | Colega | Trae datos ruidosos de sus experimentos y discuten juntos |
| N6 | Director de tesis | Ayuda a elegir la pregunta, revisa la propuesta, prepara la defensa |
| N7 | Par | Pide que el jugador revise SUS manuscritos. Algunos tienen sus errores históricos reales: la pangénesis, la herencia por mezcla. El jugador tiene que encontrarlos |
| Herencia resuelta | Discípulo | Darwin pide que le explique el código genético |

## 6. Cómo se mide arriba de N4

Más arriba, los ítems fijos dejan de servir. Se proponen tres fuentes:

1. **Verdad del generador.** Todas las leyes, reglas y parámetros son conocidos
   por el juego. Se puede medir con precisión si una conclusión es correcta, si
   una muestra era suficiente o si se controló un confusor.
2. **Dificultad paramétrica.** Cada problema de la sección 4.13 tiene una
   dificultad calculada a partir de sus parámetros, como en la generación
   automática de ítems (Embretson; Gierl y Haladyna). Así no hay que calibrar
   cada problema a mano.
3. **Rúbricas aplicadas por modelo de lenguaje** para la propuesta, la tesis y
   la defensa. Es la fuente menos confiable. Conviene validarla con jueces
   humanos antes de usarla para decisiones importantes.

El modelo de evaluación cambia de 4 niveles a una **escala continua** (θ sin
tope) por constructo. Los títulos quedan como hitos: N5 en tres constructos
centrales da el magíster; N6 más una tesis defendida da el doctorado.

## 7. Orden sugerido de implementación

Ordenado por lo que más sube el techo por unidad de trabajo:

1. **Escala continua y niveles N5–N7** en el modelo de evaluación. Es la base
   para medir todo lo demás.
2. **Conducta probabilística** (4.1) y proporciones con intervalos en el
   cuaderno. Es el cambio que más transforma el juego, y casi todo lo demás lo
   necesita.
3. **Confusores y covariables** (4.2–4.3), con el desafío "Los gusanos y el
   clima".
4. **Leyes del mundo y tablero de teoría** (4.5–4.6), con predicciones.
5. **Revisor y editor** (4.9), reusando la literatura que ya existe.
6. **La tesis y la defensa** (4.8), reusando los oficiales con modelo de
   lenguaje.
7. **El código genético de la conducta** (4.7). Es el cambio más grande del
   generador y conviene hacerlo con lo anterior ya probado.
8. **Laboratorio, metaanálisis, anomalías, ecosistemas** (4.10–4.14).

## 8. Estado de implementación

**Hecho (primer paso):**

- **Escala abierta** (`src/ecd/model.js`). Ocho niveles por constructo: los
  cuatro de antes más Researcher, Doctor, Luminary y Frontier (θ 2,5 a 5,5).
  Además, un *rating* tipo Elo sobre la misma escala θ y sin techo. Frontier se
  muestra con ese número ("Frontier 6.4").
  - Los niveles de investigación exigen 12 o más evidencias y haber resuelto
    bien tareas de dificultad cercana: nadie queda más de un nivel por encima de
    la tarea más difícil que resolvió bien. Esto evita que unas pocas respuestas
    perfectas disparen la estimación.
  - Los logros que no pueden salir mal (tomar ADN, vincular parientes) quedan
    en el registro, pero no mueven el nivel: no informan nada sobre la
    competencia.
  - `evidence()` acepta una dificultad por evento, para tareas cuya dificultad
    depende del caso (la generación).
- **Constructo STAT** (razonar con variación), con ítems en la estación de
  evaluación.
- **Variantes genéticas** (`src/noise.js`), versión de 4.1 y 4.2 con causa
  genética:
  - Desde la generación 5, una fracción de individuos porta una variante y hace
    lo contrario de la regla. La fracción sube con la distancia sin tope (4 % en
    la generación 5, 24 % en la 12, 37 % en la 20, casi 50 % muy lejos).
  - Un fallo ya no refuta: el juego compara los fallos con los que las
    variantes pueden explicar (cota binomial del 95 %). HYPOTHESIS muestra
    cuántas notas calza cada idea.
  - Tomar ADN de un individuo revela si es variante. Sus notas quedan aparte, y
    si es típico y contradice la idea, la refuta de inmediato. El ADN pasa a ser
    la herramienta clave del mundo ruidoso.
  - Hacen falta más confirmaciones y 3 individuos. Los artículos valen hasta
    2,5 veces más.
  - Observables `stat_bestfit` (solo cuando hay rivales vivas; dificultad según
    la generación), `stat_n`, `stat_replicate` y `stat_genotype`.
- **Recompensas de evolución** (en la estación de campo):
  - Vínculo de linaje (premio en dinero).
  - Artículo de evolución por 3 o más generaciones seguidas secuenciadas, que
    crece con el largo del linaje.
  - Artículo de genética de poblaciones con n = 6, 12, 24, 48 o 96 individuos
    secuenciados de una especie con variantes.
  - El primer hallazgo de una variante en cada especie da una recompensa.
  - La pantalla de carrera muestra todo esto, y Darwin da consejos al respecto.

**Pendiente:** confusores y covariables (4.3), presupuesto y potencia (4.4),
leyes del mundo y tablero de teoría (4.5–4.6), herencia en el genoma (4.7),
tesis (4.8) y la capa N7 completa.

## Referencias

- Bologna Working Group (2005). *A Framework for Qualifications of the European
  Higher Education Area* (Descriptores de Dublín).
- Consejo de la Unión Europea (2017). Recomendación sobre el Marco Europeo de
  Cualificaciones (EQF).
- UNESCO Institute for Statistics (2012). *International Standard
  Classification of Education: ISCED 2011*.
- Vitae (2010). *Researcher Development Framework*.
- King, P. M., & Kitchener, K. S. (1994). *Developing reflective judgment*.
  Jossey-Bass.
- Kuhn, D., Cheney, R., & Weinstock, M. (2000). The development of
  epistemological understanding. *Cognitive Development, 15*(3).
- Kuhn, T. S. (1962). *The structure of scientific revolutions*. University of
  Chicago Press.
- Chinn, C. A., & Brewer, W. F. (1993). The role of anomalous data in knowledge
  acquisition. *Review of Educational Research, 63*(1).
- Bargagliotti, A., et al. (2020). *GAISE II: Pre-K–12 Guidelines for
  Assessment and Instruction in Statistics Education*. American Statistical
  Association.
- Pearl, J., & Mackenzie, D. (2018). *The book of why*. Basic Books.
  (Razonamiento causal y confusores.)
- Open Science Collaboration (2015). Estimating the reproducibility of
  psychological science. *Science, 349*(6251). (Crisis de replicabilidad.)
- Ioannidis, J. P. A. (2005). Why most published research findings are false.
  *PLoS Medicine, 2*(8).
- Embretson, S. E. (1998). A cognitive design system approach to generating
  valid tests. *Psychological Methods, 3*(3).
- Gierl, M. J., & Haladyna, T. M. (Eds.) (2013). *Automatic item generation*.
  Routledge.
- Fiorella, L., & Mayer, R. E. (2013). The relative benefits of learning by
  teaching and teaching expectancy. *Contemporary Educational Psychology,
  38*(4).
- Ericsson, K. A., Krampe, R. T., & Tesch-Römer, C. (1993). The role of
  deliberate practice in the acquisition of expert performance. *Psychological
  Review, 100*(3).
- Darwin, C. (1868). *The variation of animals and plants under
  domestication* (la hipótesis de la pangénesis).

Como en los documentos anteriores, las referencias se citaron de memoria:
conviene verificar años y datos antes de usarlas en un documento formal.
