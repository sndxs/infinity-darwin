# Prueba de juego con autopiloto: v3 Oceana (16-12-2026)

Un autopiloto jugó una partida nueva en el servidor local (rama `v3-oceana`).
Jugó con teclas reales, igual que una persona: flechas, Z y X. Para decidir
usó una estrategia de estudiante cuidadoso:

1. Observar.
2. Proponer la primera hipótesis que encaja con las notas.
3. Probarla cambiando una condición al azar.
4. Si la prueba la refuta, revisarla.
5. Tomar una muestra de ADN y salir.

Después caminó hasta el mar, nadó y buceó.

**Resultado:**

| Medida | Valor |
|---|---|
| Tiempo de juego | 13,7 min |
| Teclas pulsadas | 1841 |
| Encuentros | 22, con 11 especies |
| Reglas "listas para revisión" | 7 |
| Muestras de ADN | 8 (se acabaron los hisopos) |
| Sorpresas | 1, el eclipse, a los 7:40 |
| Tiempo hasta el primer mar | unos 5,5 min a pie |

No llegó a cubrir la estación de campo (revisión de pares y publicación), los
pueblos nuevos ni los naufragios.

## Fricciones encontradas (de mayor a menor impacto)

### 1. "Listo para revisión" solo con pruebas que confirman (aprendizaje)

- **Qué pasó:** después de 1 observación, el autopiloto eligió 1 de 3
  hipótesis que encajaban ("anida solo con calor 3-6"). La probó con calor 5,
  5 y 4, todo dentro del rango que predecía "sí". El juego dijo **"Ready for
  peer review"**. En el encuentro siguiente, calor 7 la refutó.
- **Qué sí funciona:** el modelo ECD registró `test_risky` = 0, así que la
  evaluación detecta el sesgo de confirmación.
- **Problema:** el mensaje del juego premia ese sesgo.
- **Mejora:** exigir al menos una prueba arriesgada (una predicción de "no", o
  una condición en el borde del rango) antes de "listo para revisión". Si
  falta, decir: "Todas tus pruebas estaban donde esperabas un sí. Prueba donde
  tu idea predice un NO".

### 2. La misma especie una y otra vez al inicio (monotonía)

- **Qué pasó:** los primeros 9 encuentros fueron casi todos **Ruponut**. Recién
  al alejarse del pueblo aparecieron otras especies: Bemel, Mima, Tinree y
  luego especies de pantano, bosque, desierto y arrecife.
- **Mejora:** dar menos peso a una especie que ya salió en los últimos
  encuentros, o que el primer pasto alto tenga 3-4 especies con la misma
  probabilidad.

### 3. Llegar al mar toma demasiado

- **Qué pasó:** el mar más cercano estaba a unos 340 pasos. El viaje tomó unos
  5,5 min reales e incluyó unos 12 encuentros. Mientras viajas no hay forma de
  evitar encuentros, y la ruta cruza mucho pasto alto.
- **Mejoras posibles:**
  - Correr con SHIFT por pasto alto baja la frecuencia de encuentros.
  - Una opción "seguir de largo" en el primer mensaje de un encuentro.
  - Un puerto o pueblo costero conectado por tren.
  - Que el mapa (M) muestre hacia dónde está el mar.

### 4. Error: el tutorial del primer buceo aparece al salir del agua

- **Qué pasó:** en `src/scenes/underwater.js`, `game.say(...)` se llama dentro
  del constructor. El diálogo queda **debajo** de la escena submarina y se ve
  recién al volver a la superficie ("You take a deep breath and dive...").
- **Arreglo:** mostrar el diálogo en el primer `update()` de la escena, o
  después de `push`.

### 5. Demasiado texto antes de actuar en cada encuentro

- **Qué pasó:** antes de la primera acción hacían falta 8-10 pulsaciones de A.
  Son mensajes de presentación más recordatorios: hipótesis actual, "As
  predicted", "Ready for peer review".
- **Mejora:** juntar los recordatorios en una sola página, o mostrarlos en el
  panel de notas en lugar de diálogo.

### 6. Introducción larga y con frases cortadas

- **Qué pasó:** la bienvenida tiene 14 páginas, unas 26 pulsaciones. Algunas
  frases se cortan a mitad de página ("you need several / confirmations...",
  "decides what gets / published."). Además no menciona lo nuevo de v3: mares,
  continentes y buceo.
- **Mejora:** reducirla a unas 6 páginas, cortar por frase y no por línea, y
  dejar el resto para pistas en contexto (ya existen para el mar y el buceo).

### 7. Con paciencia 0 el encuentro no termina solo

- **Qué pasó:** el menú se ve atenuado, pero hay que elegir LEAVE a mano.
- **Mejora:** al llegar a 0, mostrar "se aleja" y cerrar el encuentro.

### 8. Especies con regla ya lista siguen pidiendo pruebas

- **Qué pasó:** si la regla está "lista para revisión", el encuentro igual
  repite "(Ready for peer review.)" en cada página, y no dice claramente "lleva
  esto a la estación de campo de X".
- **Mejora:** en el primer mensaje, indicar la estación de campo más cercana y
  su dirección.

### 9. Pulsaciones rápidas se pierden (menor)

- **Qué pasó:** dos pulsaciones de la misma tecla dentro de un mismo cuadro
  cuentan como una (`Input.just` es un Set que se vacía en cada cuadro).
- **Impacto:** a una persona casi no le afecta. Se notó en el creador de
  personaje con pulsaciones muy seguidas.

### 10. Los hisopos se acaban rápido

- **Qué pasó:** se usaron 5 hisopos en 8 encuentros. Después no se puede
  muestrear.
- **Mejora:** muy probablemente esté bien como recurso escaso. Revisar que las
  cajas de suministros o la tienda estén cerca al inicio.

## Lo que funcionó bien

- **El ciclo científico:** el autopiloto propuso, fue refutado ("my hypothesis
  was refuted") y revisó varias veces. Las notas muestran el SÍ y NO de cada
  caso con claridad.
- **Variedad de biomas:** de camino al mar aparecieron especies de pantano,
  bosque, desierto y arrecife.
- **Las sorpresas:** el eclipse llegó a los 7:40, dentro de lo previsto.
- **El buceo:** el paso costa → nadar → mar abierto → SNORKEL funcionó solo con
  teclas. Bajo el agua hubo un encuentro de arrecife enseguida, y el aire bajó
  de 70 a 46.
- **La evaluación:** el modelo registró las pruebas arriesgadas y las no
  arriesgadas (`test_risky`), la toma de ADN y el hábitat.

## Arreglos y segunda prueba (mismo día)

Se arreglaron las fricciones 1 a 5 y se volvió a correr el autopiloto con la
misma estrategia ingenua, desde una partida nueva.

| Fricción | Arreglo | Antes | Después |
|---|---|---|---|
| 1. Revisión solo con pruebas que confirman | Para dejar una regla lista hace falta al menos una **prueba arriesgada**: un caso donde una idea rival que aún encaja con las notas predice otra cosa. Si no queda ninguna rival, toda prueba cuenta. El juego explica qué falta, con el mensaje largo una sola vez por encuentro | Reglas listas sin ninguna prueba arriesgada | Todas las reglas listas tienen 1 o más pruebas arriesgadas; las que no la tenían quedaron abiertas |
| 2. La misma especie una y otra vez | Una especie sale como máximo **2 veces seguidas** (un señuelo sí trae siempre la suya) | 9 de los primeros 11 encuentros eran Ruponut | Máximo 2 seguidas; 5 especies en 12 encuentros |
| 3. El mar queda lejos | El continente al oeste del inicio queda cerca: el mar está a **unos 120 pasos al oeste**, y la introducción lo dice. Correr con SHIFT entre la hierba trae un 60% menos de encuentros | Unos 5,5 min y unos 12 encuentros | 32 s y 2 encuentros |
| 4. Tutorial del buceo al salir del agua | El diálogo se muestra en el primer `update()` de la escena submarina | Aparecía al volver a la superficie | Aparece al sumergirse |
| 5. Demasiado texto | Las páginas se arman por frases y nunca cortan una frase si cabe en una página. La introducción es más corta y el saludo del encuentro va en una línea | Intro de 14 páginas (unas 26 pulsaciones); encuentros de 8-10 pulsaciones | Intro de 10 páginas (19 pulsaciones); encuentros de 2-6 pulsaciones (10 cuando el juego explica la prueba arriesgada) |

La fricción 6 (introducción larga) quedó resuelta con la 5.

## Fricciones 7 a 10 y la estación de campo (tercera prueba)

| Fricción | Arreglo | Comprobado |
|---|---|---|
| 7. Con paciencia 0 el encuentro no termina solo | Con paciencia 0 el cursor salta a LEAVE: una sola pulsación de A para salir. Se puede seguir eligiendo una HIPÓTESIS con lo anotado (vale como evidencia); si se elige, la criatura se va y el encuentro termina | El autopiloto vio el cursor en LEAVE |
| 8. No dice adónde llevar una regla lista | Cuando una regla queda lista, y en cada encuentro siguiente con esa especie, el juego nombra la estación de campo más cercana con distancia y dirección ("the FIELD STATION in Rookport, about 13 steps northeast") | Los mensajes aparecieron así |
| 9. Pulsaciones rápidas que se pierden | Si llega una segunda pulsación del mismo botón en el mismo cuadro, se guarda para el cuadro siguiente (`Input.queued`) | Revisado en el código |
| 10. Los hisopos se acaban rápido | Se dejan escasos a propósito, pero ahora el juego avisa al usar el último y dice dónde conseguir más: cajas de suministros (el radar), mercados (15 cr) y becas | Revisado en el código |

**Estación de campo (no se había probado):** esta vez el autopiloto jugó como
un buen estudiante, buscando pruebas arriesgadas. En 82 s tuvo 2 reglas
listas. Caminó a la estación de Rookport siguiendo la indicación, entró, habló
con la científica y eligió PUBLISH. Resultado: ADN secuenciado (+16 Biología),
2 artículos aceptados (+100 Matemática) y las dos reglas pasaron a "done".
Todo el ciclo funciona de punta a punta.

**Para revisar después (equilibrio):** 100 puntos de Matemática en 82 s
alcanzan para el primer título (B.Sc., 60 puntos). Con la estrategia ideal se
avanza muy rápido. Puede estar bien para el inicio, pero conviene mirarlo con
datos de jugadores reales.

## Cuarta prueba: todos los edificios y una estrategia de dinero

El autopiloto ahora es un archivo del proyecto: `tools/autopilot.js` (una
herramienta de desarrollo; el juego no la carga). Se usa desde la consola con
el servidor local:

```js
const A = await import('/tools/autopilot.js');
await A.newGame(4242);
A.run({ cycles: 4 });   // campo → recorrido por el pueblo, repetido
A.report();
```

**Cada ciclo:** campo (hasta 2 reglas listas u 8 encuentros) y después un
recorrido por el pueblo más cercano:

- **Estación de campo:** secuenciar ADN y publicar. Aquí se gana casi todo el dinero.
- **Mercado:** vende lo que sobra y compra hisopos.
- **Laboratorio de biotecnología:** construye si una familia está lista; si no, pregunta qué falta.
- **Solo la primera vez:** estación de evaluación (perfil), estación de tren, tablón de anuncios (toma una aventura) y dos casas (regalos).

**Estrategia de dinero:** el dinero sale sobre todo de publicar en la
estación: 15 a 20 cr por artículo y por réplica, más premios por linajes. Al
principio el autopiloto compraba hisopos hasta tener 8, y se gastó todo. Ahora
compra solo los que hacen falta (especies vistas sin ADN + 2 de reserva) y
guarda 25 cr para construir.

**Resultado (4 ciclos, 9,5 min, 32 encuentros):**

- 8 artículos, 2 tecnologías construidas y 7 hisopos comprados.
- Ingresos por visita a la estación: 105, 30, 35 y 15 cr. Bajan porque cerca de Rookport solo hay 3 especies.
- Los hisopos siguen siendo el cuello de botella: en 18 de 32 encuentros no quedaba ninguno.
- Visitas a edificios sin errores. La estación de tren, la de evaluación y el tablón respondieron bien. Una casa dio un regalo.

**Fricciones nuevas y arreglos:**

| Fricción | Arreglo |
|---|---|
| El mercado ("SELL SPARES") compraba las PIEZAS repetidas, justo las que el laboratorio pide (2 por familia), sin avisar. Después no se podía construir nada | Las piezas se quedan contigo hasta completar la línea tecnológica de esa familia; el coleccionista solo compra esencias repetidas y piezas que ya no sirven. Lo explica si no hay nada que vender. Con esto el autopiloto pudo construir |
| Volver a encontrar una especie ya estudiada mostraba 3 mensajes casi iguales ("New individual... 6/8", "You already established...", "Observe more individuals... 6/8") | Un solo mensaje: `Already established: "..."` y el tamaño de la muestra solo si no se acaba de decir |
| El laboratorio decía "pattern feathers from 1 generations of the family" aunque eso solo importa en el nivel 3 | Solo se pide más de una generación cuando hace falta |
| Cerca del pueblo inicial hay 3 especies. Al agotarlas, las ganancias caen y nada invita a explorar | Cuando casi no queda nada por descubrir de las especies conocidas, la estación lo dice y sugiere otros hábitats y pueblos (mapa con M) |

**Para pensar (no cambiado):** los hisopos casi no se pagan solos: comprar uno
cuesta 15 cr y una muestra extra da pocos puntos y nada de dinero. Sirven para
la primera secuenciación de cada especie (puntos grandes, evidencia de
evolución, monografías). Es coherente con el aprendizaje: muestrear con un
propósito. Pero conviene que el jugador lo entienda, por ejemplo con una pista
en el mercado o en la estación.

## Quinta prueba: estrategia de granjas, máquinas y mezclas

`A.run({ cycles: 7, strategy: 'farm' })` (15,75 min, 1232 pasos). Después de
publicar, el autopiloto abre FARMS y crea una granja o reserva para cada
especie lista. Guarda 40 cr para la próxima granja. En el laboratorio
construye, hace funcionar las MÁQUINAS y MEZCLA esencias, y en el mercado
vende los productos. `A.sell()` hace solo la parte de laboratorio y mercado.

**Resultados:**

- **Solo reservas:** las 3 especies cerca de Rookport (Miriling, Papis, Shimonut) no se pueden criar. La primera reserva se abrió al minuto 1:20 y las otras dos en el ciclo 3.
- **Producción:** las 3 reservas dieron 17 restos (sobre todo piezas) y unos 100 cr en subsidios (6 cr cada 150 pasos).
- **Ritmo:** el autopiloto camina cerca de 1,3 pasos por segundo, porque los encuentros toman tiempo. Las granjas cuentan pasos, no minutos: una reserva produce más o menos cada 2 minutos de juego.
- **Especie criable:** apareció una sola (Bezuling), y solo una vez, así que no se pudo completar su estudio.

**Error del autopiloto (no del juego):** las máquinas nunca fabricaban nada, por dos razones:

1. Guardaba todas las piezas para la siguiente construcción, aunque no tuviera el dinero para pagarla.
2. Tras un intento fallido de construir, se quedaba en la lista del laboratorio y nunca llegaba a MACHINES.

Corregido: ahora guarda piezas solo si puede pagar la construcción, y vuelve al menú antes de elegir MACHINES o MIX.

**Con la corrección (una sola visita, con lo acumulado en la partida):**

- **Máquinas:** 4 piezas se convirtieron en 4 productos de 26 cr (nivel 2), que se vendieron por 104 cr. El mercado paga 1,5 veces más por la familia que busca esa temporada.
- **Mezclas:** 3 mezclas de esencias dieron 6 medicinas (pomada, gel para entablillar, tónico para la gripe). El autopiloto prefiere esencias cuyas propiedades ya conoce. Si no conoce ninguna, prueba un par nuevo, porque así se aprenden las propiedades.
- **Comparación:** las piezas de las reservas valían, como productos, más que los premios de los artículos en el mismo tiempo (unos 260 cr frente a unos 190). Una vez construidas las tecnologías, las reservas, las máquinas y el mercado son la mejor fuente de dinero.

**Para decidir:**

- Las medicinas de MIX no se pueden vender; solo sirven para curar animales enfermos, y cada cura deja una esencia.
- Las granjas cuentan pasos. Correr en círculos por el pueblo, sin hacer ciencia, también produce.

## Venta de medicinas y una corrección a las cifras

**Venta de medicinas:** la farmacia del mercado tiene ahora la opción SELL
MEDICINES. Compra las medicinas que mezclaste en el laboratorio a la mitad del
precio de tienda. Comprar en oferta (60 %) y revender (50 %) da pérdida, así
que no se puede explotar. La pantalla aconseja guardar algunas: curar a un
animal enfermo deja una esencia y sube tu rango de veterinario.

**Prueba:** el autopiloto tenía 3 pomadas, 2 geles para entablillar y 1 tónico.
Vendió 2 pomadas y 1 gel por 24 cr y guardó una de cada una. Ahora lo hace solo
en cada visita al mercado con la estrategia `farm`.

**Corrección:** el juego da 60 cr al empezar, pero ese saldo solo se crea la
primera vez que el juego lo consulta. Antes de eso, el autopiloto lo leía como
0. Por eso, en cada prueba, la primera ganancia registrada está inflada en 60 cr
(por ejemplo, la primera visita a la estación dio +30 cr, no +90). Las demás
cifras están bien. Corregido: el autopiloto ahora usa la misma función `money()`
que el juego.
