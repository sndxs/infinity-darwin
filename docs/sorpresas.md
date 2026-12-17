# Sorpresas: algo inesperado cada diez minutos

Infinity Darwin se vuelve predecible rápido: el ciclo observar, probar, publicar
se aprende en una hora. Este documento propone un **motor de sorpresas** y un
catálogo de historias. La meta es una sorpresa cada 10 minutos de juego, sin
que ninguna se repita en la vida de un jugador (una partida guardada).

Es posible, y no requiere mucho código: el juego ya cuenta el tiempo jugado
(`st.playTime`) y Darwin ya agenda visitas con él. Lo caro es escribir
historias, y por eso la mayor parte de este documento es el catálogo.

## 1. Cuántas historias hacen falta

Una sorpresa cada 10 minutos son 6 por hora. Una partida larga de 20 horas
necesita 120 sorpresas distintas. Hay dos tipos de historia:

- **Historias únicas** (escritas a mano, este documento tiene 60): cubren unas
  10 horas sin repetir.
- **Plantillas generativas** (sección 5): una historia con huecos que llena el
  mundo (una especie, un pueblo, una generación). "Un naturalista perdido dejó
  su diario en la generación 7 de los Kavis" es otra sorpresa que "en la 12 de
  los Mibora". Con 12 plantillas hay cientos de sorpresas distintas. Cada
  plantilla se puede usar varias veces, pero nunca con el mismo relleno, y con
  un descanso entre usos para que no se sienta repetida.

Pasadas las historias únicas, las plantillas sostienen el ritmo sin límite.

## 2. El motor

**Estado guardado** (`st.surprises`):

```
{ nextAt: 1234,            // tiempo de juego de la próxima sorpresa (segundos)
  seen: { 'eclipse': 512, 'tpl:lost_diary:3.7': 2210 },   // id → cuándo ocurrió
  active: [{ id, until, ... }],   // efectos temporales en curso (sección 3)
  chains: { 'cartographer': 2 }, // avance de historias en varias partes
  lastCat: 'nature' }
```

`seen` es la memoria de la vida del jugador: una historia única con id en
`seen` no vuelve a salir. Una plantilla guarda su id junto al relleno
(`tpl:lost_diary:3.7`), así que el mismo relleno tampoco se repite.

**Cuándo ocurre:**

1. `nextAt = playTime + 10 min ± 3 min` (al azar, para que no sea un reloj).
2. Llegado `nextAt`, el motor espera un **momento tranquilo**: el jugador está
   en el mapa (no en un encuentro ni un diálogo), no acaba de llegar Darwin y
   no hubo otra sorpresa en los últimos 5 minutos. Los desafíos de Darwin
   tienen prioridad y empujan la sorpresa un par de minutos.
3. Elige entre las historias **elegibles**: no vistas, con su condición
   cumplida (ver "Cuándo" en cada historia) y de una categoría distinta a la
   última. Pesa más las que calzan con lo que el jugador hace (si lleva rato en
   el agua, las del agua).
4. Si ninguna es elegible, prueba de nuevo en un minuto.

**Dónde ocurre:** cada historia dice su lugar: en el camino (un personaje se
acerca), en el próximo pueblo (al entrar), en el próximo encuentro, o como
mensaje (una carta que llega a la estación).

**Tipos de efecto** que el motor sabe aplicar. Con estos ocho alcanzan casi
todas las historias:

| Efecto | Qué hace |
|---|---|
| `say` | Diálogo (con retrato de quien habla) |
| `gift` | Objetos, dinero, puntos de una disciplina, un remanente |
| `npc` | Hace aparecer un personaje cerca del jugador por un rato |
| `modifier` | Cambia una regla del mundo por N minutos (más encuentros, precios, tren gratis...) |
| `encounter` | El próximo encuentro es especial (otra especie, un individuo raro) |
| `marker` | Marca un lugar en el mapa; al llegar se dispara la parte 2 |
| `quest` | Agrega una aventura al registro de aventuras |
| `choice` | Pregunta al jugador; cada respuesta lleva a otro efecto |

## 3. Reglas de diseño

- **Una sorpresa no castiga sin aviso.** Si algo sale mal (una tormenta, un
  instrumento falla), hay una forma de notarlo y de sacarle provecho.
- **Muchas sorpresas son ciencia.** Un tercio enseña algo: un dato que
  engaña, una replicación fallida, un híbrido, un fraude. Esas dan evidencia
  al modelo de evaluación (`surprise_*`) cuando el jugador decide bien.
- **Se ajustan al nivel.** Cada historia tiene una condición: algunas solo
  salen lejos (variantes), después de publicar, o con ciertas habilidades.
- **Encadenadas.** Unas pocas historias tienen 2 a 4 partes repartidas en la
  partida (un misterio que se resuelve horas después). Dan continuidad.
- **Registro.** Las sorpresas vividas se anotan en el JOURNAL, en una página
  "Diario de viaje". Así el jugador ve su historia propia, y sabe que hay más
  por descubrir ("37 de ??? sorpresas").

## 4. Catálogo de historias únicas

Formato: **nombre** (id) · *Cuándo* · historia · efecto.

### 4.1 Naturaleza

1. **Eclipse** (`eclipse`) · *Cuándo:* en el campo. · El cielo se oscurece a
   mediodía. Por dos minutos, los animales actúan raro: los nocturnos salen.
   · `modifier` 2 min: los encuentros traen especies de la región vecina. Una
   nota en el journal: "¿Responden a la luz o a la hora?"
2. **Migración** (`migration`) · *Cuándo:* cerca del agua o pasto, tras ver 10
   especies. · Una manada de una familia ya vista cruza el camino: muchos
   individuos a la vez. · `modifier` 5 min: esa especie aparece el triple. Un
   buen momento para muestrear ADN de muchos individuos.
3. **Floración** (`bloom`) · *Cuándo:* bioma con plantas raras. · Florecen
   todas las plantas raras de la zona al mismo tiempo. · `modifier` 5 min:
   estudiar plantas da el doble de puntos.
4. **Tormenta** (`storm`) · *Cuándo:* en el campo. · Llega una tormenta: el
   pasto alto se aplasta. · `modifier` 3 min: menos encuentros, pero las cajas
   de suministros traen el doble. Un guardaparques ofrece refugio y un té.
5. **Lago seco** (`dry_lake`) · *Cuándo:* cerca de un lago, tras 30 min. · Un
   lago se secó por la sequía y dejó al descubierto conchas y huesos. ·
   `gift`: un fósil (remanente nuevo) de la generación 0 de una familia del
   agua. Pista: "la familia ya vivía aquí hace mucho".
6. **Albino** (`albino`) · *Cuándo:* encuentro. · Un individuo blanco, sin
   pigmento. Es de una especie conocida. · `encounter` especial: si lo
   muestreas, el ADN dice "misma especie, un solo cambio". Lección: no toda
   diferencia es una especie nueva. Evidencia `surprise_species` (bien si no
   lo registras como especie nueva).
7. **El híbrido** (`hybrid`) · *Cuándo:* tras secuenciar 2 familias del mismo
   bioma. · Un animal con rasgos de dos familias. · `encounter`: su conducta
   mezcla las reglas de ambas. El ADN muestra mitad y mitad.
8. **Plaga** (`plague`) · *Cuándo:* tras curar 1 animal. · Una enfermedad se
   extiende por una especie de la región. · `quest`: curar 3 individuos en 15
   min. Premio grande en medicina.
9. **Nido** (`nest`) · *Cuándo:* tras describir una especie. · Encuentras un
   nido con crías de esa especie. · `choice`: observar de lejos (notas extra de
   conducta) o llevarse una cría (el guardaparques te reprende, sin premio).
   Ética de campo.
10. **Lluvia de meteoros** (`meteors`) · *Cuándo:* en el campo, tras 1 hora. ·
    Estrellas fugaces. Una cae cerca. · `marker`: en el cráter hay un mineral
    raro (remanente de Física) y una planta que solo crece ahí.
11. **El canto** (`chorus`) · *Cuándo:* tras describir 5 especies. · Al
    atardecer, todas las especies de la zona "cantan" a la vez. · `say` +
    `gift` puntos de Biología: "comunicación entre especies".
12. **Marea roja** (`red_tide`) · *Cuándo:* en el agua. · El agua se tiñe de
    rojo. · `modifier` 5 min: las especies del agua cambian de conducta (se
    invierte una regla). Si notas el cambio y no refutas tu hipótesis (es el
    ambiente, no la especie), evidencia `surprise_context`.
13. **Las huellas** (`tracks`) · *Cuándo:* en el campo. · Huellas que nadie
    reconoce. · `marker` a 40 pasos: al final hay una especie de una
    generación más lejana que la zona (un adelanto de lo que viene).
14. **Invierno corto** (`frost`) · *Cuándo:* bioma pasto o bosque. · Una
    helada de una tarde. · `modifier` 4 min: las especies están lentas (más
    paciencia en los encuentros).
15. **El gigante** (`giant`) · *Cuándo:* generación 3+. · Un individuo enorme
    de una especie conocida. · `encounter`: ¿es otra especie? Su ADN dice que
    no. Es como el albino, pero en tamaño.

### 4.2 Personas

16. **El rival** (`rival`) · *Cuándo:* tras publicar 3 conductas. · Una
    investigadora, Dra. Vex, quiere publicar antes que tú la conducta de la
    especie que estudias. · `quest` con tiempo: establecer una conducta de
    esa familia en 15 min. Si ganas, premio y una revista te cita. Si pierdes,
    su artículo aparece en la biblioteca y puedes revisarlo (tiene un error).
    *Encadenada:* Vex vuelve dos veces más (`rival2`, `rival3`).
17. **La periodista** (`journalist`) · *Cuándo:* tras un título. · Una
    periodista quiere una entrevista. · `choice`: tres frases sobre tu
    descubrimiento; una exagera ("¡cura todo!"), una es honesta, una es
    confusa. La honesta da reputación y dinero. Evidencia `prop_honest`.
18. **El niño curioso** (`kid`) · *Cuándo:* en un pueblo. · Un niño pregunta
    "¿por qué los Kavis hacen eso?". · `choice`: respuestas con distinto rigor.
    Explicar con evidencia da puntos y el niño te sigue un rato.
19. **El contrabandista** (`smuggler`) · *Cuándo:* tras 40 min. · Un hombre
    vende "especímenes raros" baratos. · `choice`: comprar (son falsos: el
    ADN no calza) o denunciarlo al guardaparques (premio). Lección: verificar
    la fuente.
20. **El viejo naturalista** (`old_naturalist`) · *Cuándo:* en el campo, tras
    1 hora. · Un anciano que estudió esta región hace 50 años. Te da su
    cuaderno. · `gift`: una página del journal con notas de una especie que no
    has visto (pistas, no la respuesta). *Encadenada:* su hija aparece después
    con el resto del cuaderno.
21. **Carta de Darwin** (`darwin_letter`) · *Cuándo:* en una estación. ·
    Darwin escribe desde lejos: vio algo en la generación 10 que no entiende.
    · `marker` lejano + `quest`. Al llegar, la especie es la que describe.
22. **El monje de las arvejas** (`monk`) · *Cuándo:* tras 2 papers de
    genética de poblaciones. · Un monje cruza plantas en el jardín de un
    pueblo y anota proporciones. Te muestra 3:1. · `say` + `gift` puntos: la
    herencia se puede contar. Abre la idea de herencia (4.7 del techo).
23. **Expedición conjunta** (`expedition`) · *Cuándo:* tras 1,5 horas. · Tres
    investigadores te invitan a una expedición. · `quest`: ir a un punto
    lejano; si llegas, cada uno te da algo y te invitan a ser coautor (paper
    extra).
24. **Los turistas** (`tourists`) · *Cuándo:* en el campo. · Un grupo de
    turistas asusta a las especies. · `modifier` 2 min: los encuentros
    terminan rápido. Un guía se disculpa y te da cebo.
25. **El cartógrafo** (`cartographer`) · *Cuándo:* tras abrir el mapa 5 veces.
    · Un cartógrafo te cambia mapas: revela en el mapa un pueblo lejano que no
    has visitado. *Encadenada* (3 partes): cada vez revela algo más lejos.
26. **La aprendiz** (`apprentice`) · *Cuándo:* tras el título de magíster. ·
    Una estudiante quiere trabajar contigo. · `npc` que te sigue 10 min y
    comenta tus decisiones (te dice si probaste donde las ideas difieren).
    Después escribe un artículo y te agradece.
27. **El escéptico** (`skeptic`) · *Cuándo:* tras publicar. · Un hombre dice
    que tu conducta publicada "no puede ser". · `choice`: ignorarlo, enojarse
    o mostrarle la evidencia (tus notas). Mostrarla da reputación. Evidencia
    `surprise_argue`.
28. **El ladrón de notas** (`thief`) · *Cuándo:* con notas sin publicar. · Te
    roban una página del cuaderno. · `marker`: lo alcanzas en el próximo
    pueblo y la devuelve. Nada se pierde si vas.
29. **La pintora** (`painter`) · *Cuándo:* tras describir 15 especies. · Una
    pintora quiere retratar tus especies. · `gift`: un cuadro para el journal
    y fama (precios mejores en el mercado del pueblo).
30. **El de la feria** (`showman`) · *Cuándo:* en un pueblo grande. · Un
    feriante exhibe "el animal que predice el clima". · `choice`: investigar
    (es una especie conocida con una regla simple; lo desenmascaras) o pagar
    la entrada.

### 4.3 Ciencia que se tuerce

31. **La retractación** (`retraction`) · *Cuándo:* tras 5 conductas
    publicadas, generación 5+. · Un colega encontró un individuo TÍPICO (ADN)
    que rompe una de tus reglas publicadas. · `choice`: revisar la regla (ir a
    re-estudiar la especie; si encuentras la nueva regla, paper de
    corrección con premio) o defenderla (pierdes reputación). Evidencia
    `surprise_revise`. Es la sorpresa más importante para REV en el nivel
    alto.
32. **La lente descalibrada** (`bad_lens`) · *Cuándo:* tras usar 5 lentes. ·
    Por 10 minutos tu LENTE da una pista equivocada (en secreto). · Al final,
    un técnico avisa: "tu lente estaba mal". Si notaste que la pista
    contradecía tus notas y no le hiciste caso, evidencia `surprise_instrument`
    y premio.
33. **Fraude en la revista** (`fraud`) · *Cuándo:* tras leer 3 artículos. ·
    Un artículo de la biblioteca resulta inventado. · `quest`: encontrar en
    tus notas el dato que lo refuta. Evidencia `lit_critical`.
34. **Replicación fallida** (`replication_fail`) · *Cuándo:* tras un paper de
    replicación. · Otro grupo no pudo replicar el resultado de un colega. ·
    `choice`: ¿muestra chica, otro ambiente, o fraude? Cada respuesta se
    discute con Darwin.
35. **Datos mojados** (`wet_notes`) · *Cuándo:* después de nadar. · Se mojaron
    tus notas de un encuentro. · `say`: las notas de esa especie quedan
    "borrosas" hasta que vuelvas a observarla una vez. (Lección: respaldar
    datos.) Suave, no se pierde nada publicado.
36. **El resultado demasiado bueno** (`too_good`) · *Cuándo:* tras un paper de
    genética de poblaciones. · Un colega reporta exactamente 50 % en 10
    muestras distintas. · `choice`: ¿confiar o sospechar? Sospechar es
    correcto (la variación natural haría que no fuera siempre 50 %).
    Evidencia STAT.
37. **La especie que no existía** (`lumper`) · *Cuándo:* tras describir 20
    especies. · Un comité dice que dos de tus especies son la misma. Tú tienes
    el ADN. · `choice`: aceptar o mostrar el ADN (diferente: tienes razón,
    premio).
38. **Correlación engañosa** (`spurious`) · *Cuándo:* tras 1 hora. · Un
    granjero jura que los animales comen más cuando llueve. Los datos del
    almanaque del pueblo lo apoyan... pero también llueve más en primavera.
    · `choice`: causa o confusor. Adelanto de CAUS (4.3 del techo).
39. **El premio** (`prize`) · *Cuándo:* tras el título de doctor. · La Royal
    Society te premia. · `gift` grande + discurso. `choice`: ¿a quién le das
    crédito? (A Darwin, a los granjeros que te ayudaron, a ti.) Todas valen;
    cambia el texto de los personajes después.
40. **La tesis perdida** (`lost_thesis`) · *Cuándo:* en la biblioteca de un
    pueblo. · Una tesis de hace 100 años propone una regla para una especie
    que conoces... y está mal. · `quest`: ¿qué individuo engañó al autor?
    (Era un variante.)

### 4.4 Mundo y economía

41. **Feria científica** (`fair`) · *Cuándo:* al entrar a un pueblo, tras 30
    min. · El pueblo celebra una feria. · `modifier` 10 min: el mercado paga el
    doble y hay un concurso: muestra tu especie más rara (la de mayor
    generación) y gana un premio.
42. **Huelga del tren** (`strike`) · *Cuándo:* tras usar el tren 3 veces. ·
    Los trenes no salen por 10 minutos. · `modifier`. Un conductor te cuenta
    de un atajo a pie (marca un lugar con cajas de suministros).
43. **Subasta de remanentes** (`auction`) · *Cuándo:* con 5+ remanentes. · En
    el mercado, una subasta. · `choice`: pujar por un remanente raro de una
    familia lejana.
44. **Tren gratis** (`free_train`) · *Cuándo:* en una estación de tren. ·
    Día del pasajero: un viaje gratis a cualquier destino, incluido el expreso.
45. **El puente roto** (`bridge`) · *Cuándo:* en un camino con puente. · El
    puente se cayó. · `quest`: llevar 3 partes de una familia del agua al
    ingeniero (biotech) para repararlo. Mientras, hay que nadar.
46. **La sequía de cebo** (`bait_shortage`) · *Cuándo:* tras comprar cebo 5
    veces. · El mercado se quedó sin cebo por 15 min. Una granjera vende su
    receta: mezcla dos esencias para hacerlo tú.
47. **El mensajero** (`courier`) · *Cuándo:* en el campo. · Un mensajero
    perdido busca un pueblo. · `quest`: guiarlo (caminar con él hasta ahí).
    Premio en dinero; queda en el registro de aventuras.
48. **Inversión** (`investor`) · *Cuándo:* con 500+ créditos. · Una empresa
    quiere financiar tu tecnología. · `choice`: aceptar (dinero ahora, pero tus
    máquinas pagan menos) o rechazar.
49. **El museo** (`museum`) · *Cuándo:* tras 10 especímenes descritos de una
    disciplina. · Un museo abre en el pueblo y expone tus especímenes. ·
    `gift`: fama en ese pueblo (descuentos) y una placa con tu nombre.
50. **El festival de la cosecha** (`harvest`) · *Cuándo:* con una granja. ·
    Tus granjas rinden el triple por un ciclo.

### 4.5 Carrera y personal

51. **Invitación a una charla** (`talk`) · *Cuándo:* tras 2 títulos. · La
    universidad te invita a explicar tu mejor descubrimiento. · `choice` de
    tres diapositivas: elegir la evidencia más fuerte. Evidencia COM.
52. **El cumpleaños de Darwin** (`darwin_bday`) · *Cuándo:* tras 2 horas con
    Darwin. · Los pueblos celebran a Darwin. Él está avergonzado. · `gift` y
    una conversación sobre por qué empezó a investigar.
53. **El rechazo** (`rejected`) · *Cuándo:* tras 3 aceptaciones seguidas en
    peer review. · Un revisor rechaza tu siguiente paper "por ser aburrido". ·
    Darwin te consuela: la ciencia también tiene modas. `gift` pequeño.
54. **Correo de un lector** (`fan_mail`) · *Cuándo:* tras 10 papers. · Una
    niña te escribe: tu paper la convenció de ser científica. · Solo
    narrativa; aparece después como estudiante en el campo.
55. **El laboratorio abandonado** (`abandoned_lab`) · *Cuándo:* lejos, tras 2
    horas. · Un laboratorio en ruinas en el bosque. · `marker` + `gift`: una
    máquina vieja (tecnología única) y un diario que explica por qué cerró
    (perdieron financiamiento por exagerar resultados).
56. **Tu primer error famoso** (`famous_error`) · *Cuándo:* tras una
    refutación en peer review. · Un libro de texto del pueblo cita tu error
    como ejemplo. · Darwin: "los mejores científicos tienen errores famosos".
    Te enseña su propio error (la pangénesis).

### 4.6 Misterios largos (en varias partes)

57. **La especie fantasma** (`ghost`, 4 partes) · Alguien vio una especie que
    nadie más ha visto. Cada parte da una pista (dónde, cuándo, qué come). La
    cuarta te lleva a ella: es de una familia que nunca había aparecido, la
    única de su tipo.
58. **El mapa de Wallace** (`wallace`, 3 partes) · Un viejo mapa marca
    lugares donde las especies cambian de golpe al cruzar una línea. Al
    visitarlos, descubres una frontera entre biomas con familias distintas a
    cada lado. Premio: un paper de biogeografía.
59. **La isla** (`island`, 3 partes) · Un pescador habla de una isla
    lejana. Nadando, la encuentras: sus especies son parientes de las del
    continente, pero distintas (evolución aislada). Paper especial.
60. **El primer ancestro** (`root`, 4 partes) · Los fósiles de varias
    familias tienen algo en común. Al juntar los de 4 familias, el árbol de la
    vida muestra un ancestro común a todas. La pantalla del árbol cambia: el
    tronco se ilumina.

## 5. Plantillas generativas

Cada una se llena con el mundo y puede ocurrir muchas veces, nunca igual.

| Plantilla | Relleno | Historia |
|---|---|---|
| `lost_diary` | una especie no vista | Un diario perdido con pistas de su conducta y su lugar |
| `visiting_expert` | una disciplina | Un experto visita un pueblo y da puntos de su disciplina por una pregunta |
| `rare_individual` | una especie conocida | Un individuo raro (color, tamaño) que hay que muestrear |
| `town_problem` | un pueblo y una familia | El pueblo tiene un problema con una especie; resolver su regla lo arregla |
| `lost_animal` | una especie domesticada | Un animal de granja escapó; devolverlo da un premio |
| `crate_trail` | un camino | Una fila de cajas que lleva a un lugar con algo bueno |
| `challenge_bet` | un investigador | Te apuesta que no estableces una conducta en N minutos |
| `old_claim` | un artículo de la biblioteca | Una afirmación vieja que tus datos pueden revisar |
| `relative_hint` | una especie secuenciada | Alguien vio a su pariente (generación ±1) y te dice dónde |
| `market_craze` | un producto | Una moda: el mercado de un pueblo paga triple por un producto |
| `storm_shelter` | un pueblo | Una tormenta te deja en un pueblo y conoces a alguien |
| `night_species` | una familia | Una especie de esa familia que sale solo un rato |

## 6. Cómo medir si funciona

- Registro de cuándo salió cada sorpresa y qué hizo el jugador (las sorpresas
  con `choice` dan evidencia al modelo).
- Meta: una sorpresa cada 8 a 12 minutos. Si un jugador pasa 15 minutos sin
  ninguna (porque nada era elegible), es una señal de que faltan historias
  para esa etapa.
- El feedback del juego puede preguntar, una vez, "¿qué sorpresa te gustó
  más?".

## 7. Orden de implementación sugerido

1. **Motor** (`src/gen/surprises.js` y `src/surprises.js`): el estado, el
   reloj, el momento tranquilo, la elección y los 8 efectos. La página "Diario
   de viaje" en el journal.
2. **25 historias únicas** que solo usan `say`, `gift`, `modifier`, `npc` y
   `choice`: unas 4 horas de juego.
3. **Las plantillas** `lost_diary`, `rare_individual`, `relative_hint`,
   `crate_trail` y `market_craze`: con eso el ritmo no se acaba.
4. Las historias con `encounter`, `marker` y `quest`, y los misterios largos.
5. Las historias de ciencia que dan evidencia (`retraction`, `bad_lens`,
   `too_good`, `spurious`).

## v3: sagas (camino del héroe) y escenas sobre el mapa

- `src/gen/story.js`: lee el contexto (dónde estás, qué especie estás estudiando y cuál es tu habilidad más débil) y arma sagas de 6 capítulos: Llamada, Mentor, Umbral, Prueba, Ordalía y Regreso. Hay tres plantillas: Lost Field Notes, Race, Festival.
  - El Umbral espera a que llegues al hábitat de la especie.
  - La Prueba usa tus propias notas: dos ideas que encajan con todas y la prueba que las separa. El resultado se añade como observación real.
  - El filtro `validate` comprueba que nadie aparezca sin presentarse, que el objetivo siga sin resolver, que los nombres no choquen, que no se repitan variantes y que el contexto encaje.
- `src/scenes/stage.js`: la historia se representa sobre el mismo mapa. Los personajes caminan hasta ti, giras hacia quien habla, aparecen globos de emoción (! ? ♪ ♥), el clima cambia (lluvia y rayos, niebla, noche) y el tono del capítulo tiñe la luz. Ya no aparece el cartel "SURPRISE".
- Las historias sueltas de antes alternan con las sagas y ahora usan la especie que estudias y el pueblo donde estás.

## Mascota

- Se suma por una historia ("The little stray" o el final de una saga). Es una criatura real del juego: primero una de tus granjas o reservas; si no tienes, la especie que más has visto. Puedes llevarla o devolverla (a la granja o a la naturaleza). El código está en `src/pet.js`.
- En el mapa te sigue un paso atrás, dando saltitos. No entra al agua.
- En los encuentros reacciona al llegar, de forma distinta si es su propia especie o una nueva. Al OBSERVAR hace travesuras. Casi la mitad de las veces provoca un experimento natural según la disciplina y el comportamiento, y eso deja una observación real en tu diario.
- El vínculo crece con cada observación compartida: tímida, curiosa, leal, inseparable.
- Menú de la mascota: mírala y presiona A.
  - FEED: gasta 1 cebo; vínculo +2, una vez cada 2 min.
  - PLAY: vínculo +1, una vez por minuto; a veces desentierra un hisopo o un cebo.
  - HOW IS IT?: muestra su especie, el vínculo, las criaturas vistas juntos y si tiene hambre.
  - SAY GOODBYE: pide confirmación y la devuelve a la granja o a la naturaleza.
  - Al alimentarla o jugar con ella, salta y le aparece un corazón.
