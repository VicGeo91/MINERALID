# Licencias de terceros

| Componente | Archivos | Origen | Licencia |
|---|---|---|---|
| Red base SigLIP (`vit_base_patch16_siglip_224.v2_webli`) | `docs/foto/red-*.bin` | Google, vía timm. **Modificada:** comprimida a 4 bits y con una capa final nueva para 141 minerales | Apache 2.0 (`docs/foto/licencias/Apache-2.0.txt`) |
| Red base DINOv2 (`dinov2-base`), segunda red de las rocas | `docs/foto/roca-*.bin` | Meta AI (M. Oquab y otros, 2023), https://github.com/facebookresearch/dinov2. **Modificada:** convertida a ONNX y comprimida a 4 bits; la capa final propia está en `docs/foto/rocas-2.json` | Apache 2.0 (`docs/foto/licencias/Apache-2.0.txt`) |
| ONNX Runtime Web 1.22.0 | `docs/foto/ort.wasm.min.js`, `docs/foto/ort-wasm-simd-threaded.mjs`, `docs/foto/ort-wasm-simd-threaded.wasm` | Microsoft | MIT (`docs/foto/licencias/MIT-onnxruntime.txt`) |
| Foto de ejemplo (malaquita) | `docs/foto/ejemplo.jpg` | Rob Lavinsky, iRocks.com. Convertida de nuevo a JPG | CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/ |
| SheetJS 0.20.3 | `docs/vendor/xlsx.full.min.js` | SheetJS | Apache 2.0 |
| Leaflet 1.9.4 | `docs/vendor/leaflet.js`, `docs/vendor/leaflet.css` | V. Agafonkin y CloudMade, https://leafletjs.com | BSD 2-Clause (`docs/licencias/BSD-leaflet.txt`) |
| Rejilla ED50-ETRS89 (`es_ign_SPED2ETV2.tif`), solo para generar el mapa | `herramientas/mapa/` | Instituto Geográfico Nacional, vía PROJ | CC BY 4.0 |
| Coordenadas de los diagramas TAS, Herron y Pettijohn | `docs/js/roca.js` | pyrolite (M. Williams y otros, © 2018 CSIRO). **Modificadas:** nombres en español y campos de basalto, gabro y traquita unidos | MIT (`docs/licencias/MIT-pyrolite.txt`) |
| Coordenadas del diagrama AIOCG (Montreuil y otros, 2013) | `docs/js/alteracion.js` | pyrolite (M. Williams y otros, © 2018 CSIRO). **Modificadas:** nombres en español y menos minerales | MIT (`docs/licencias/MIT-pyrolite.txt`) |
| Valores de la corteza continental superior (Rudnick y Gao, 2003) | `docs/js/trazas.js` | pyrolite (M. Williams y otros, © 2018 CSIRO) | MIT (`docs/licencias/MIT-pyrolite.txt`) |
| Orden de cálculo de la norma CIPW; análisis de prueba con su norma (programa SINCLAS) | `docs/js/norma.js`, `docs/js/roca.js` (cuatro ejemplos), `pruebas/norma_sinclas.json`, `pruebas/frescas_volcanicas.json` | pyrolite (M. Williams y otros, © 2018 CSIRO). **Modificado:** reescrito en JavaScript, sin trazas ni volátiles | MIT (`docs/licencias/MIT-pyrolite.txt`) |
| IBM Plex | `docs/fuentes/` | IBM | SIL OFL 1.1 |

## Mapa base

`docs/mapa/` (fuera de Git; se publica en https://github.com/VicGeo91/MINERALID-mapa) se genera con `herramientas/mapa/teselas.py`: hojas MAGNA 50 (2.ª serie) del **CN Instituto Geológico y Minero de España (IGME)**, recortadas, unidas y pasadas a la proyección web, y límites del IGN, obra derivada de BDLJE CC-BY 4.0 ign.es. Los autores de cada hoja (`herramientas/mapa/autores.json`) salen de su ficha en el portal de cartografía del IGME; en unas pocas la ficha no los indica.

Las condiciones del IGME permiten reproducir, transformar y distribuir sus datos, también con fines comerciales, si se cita el origen y a los autores, no se altera su sentido y no se sugiere que el IGME apoya la app: https://info.igme.es/media/Pdfs/LicUsoIGME_GENERICA_2022.pdf

## Leyendas de las hojas

`docs/mapa/l/` (fuera de Git; se publica con el mapa) se genera con `herramientas/mapa/leyendas.py`: la parte izquierda de la lámina de cada hoja MAGNA 50 del **CN Instituto Geológico y Minero de España (IGME)**, con la leyenda y los signos convencionales. **Modificado:** recortada y comprimida; no se cambia ni se reescribe nada. Algunas hojas tienen además una versión digital (`.json`, de `herramientas/mapa/digital.py`): textos copiados de la lámina, con tildes y abreviaturas corregidas; edades leídas en su cuadro cronológico; colores, tramas y signos redibujados a partir de ella. Casi todas las demás tienen una versión rápida (de `herramientas/mapa/base.py`): número y descripción de cada unidad, tomados de la base de datos del servicio *IGME_MAGNA_50* del IGME, con las tildes reparadas y avisando de los textos que la base corta; donde la lectura es segura, también el color de la unidad en el mapa (`herramientas/mapa/colores.py`). La lámina original sigue a un botón. Mismas condiciones y autores que el mapa. En unas 50 hojas el mapa y la lámina del IGME tienen colores distintos, y la app lo avisa.

## Indicios mineros

`docs/datos/indicios.json` se genera con `herramientas/mapa/indicios.py` a partir de la BDMIN, Base de Datos de Recursos Minerales, del **CN Instituto Geológico y Minero de España (IGME)**, con las mismas condiciones que el mapa. Última revisión del servicio: marzo de 2015. No se cambia ningún dato; se dejan fuera los puntos cuyas coordenadas caen a más de 10 km de la provincia que indica su ficha.

## Datos consultados en línea

La pantalla de Ubicación consulta punto a punto los servicios de mapas del **CN Instituto Geológico y Minero de España (IGME)**: GEODE, MAGNA 50 (2.ª serie) y BDMIN. No se incluyen en este repositorio. Condiciones: https://www.igme.es/condiciones-de-uso/ (citar la fuente, no alterar el sentido de los datos y no sugerir que el IGME respalda la app).

Si GEODE no responde, consulta **Macrostrat** (https://macrostrat.org, CC BY 4.0), que sirve el *Mapa Geológico de la Península Ibérica, Baleares y Canarias a escala 1:1.000.000* (IGME, 1995). **Modificado:** la leyenda está traducida del inglés en `docs/js/respaldo.js`, y en Canarias no se muestra la edad.

La tabla de minerales esperables (`docs/js/minerales.js`) es una síntesis propia, revisada por el autor, a partir de las páginas *Rocas y minerales* de A. García-Casco (Universidad de Granada) y de *Mineralogy* y *Petrology* (Open Geology). No copia sus textos.

## Análisis de rocas alteradas

Los ejemplos de `docs/js/alteracion.js` son unos pocos análisis de estos artículos, con los nombres traducidos y el CO₂ y el SO₃ calculados del carbono y el azufre totales:

- Gisbert y otros (2021), *Solid Earth* 12, 1931-1966, https://doi.org/10.5194/se-12-1931-2021. CC BY 4.0. También la posición de los minerales en la caja AI – CCPI.
- Kiray y Cengiz (2024), *Minerals* 14, 379, https://doi.org/10.3390/min14040379. CC BY 4.0.
- Tun y otros (2019), *Open Journal of Geology* 9(5), https://www.scirp.org/journal/paperinformation?paperid=92404. CC BY 4.0.
- Ouedraogo y otros (2026), *International Journal of Geosciences* 17, 951-975, https://doi.org/10.4236/ijg.2026.1711044. CC BY 4.0.
- Large y otros (2025), *Ore Geology Reviews*. CC BY-NC-ND: solo se citan valores medios de su tabla 2.
- Babechuk y otros (2014), *Chemical Geology*, https://doi.org/10.1016/j.chemgeo.2013.10.027. Con derechos reservados: solo se citan cuatro análisis de sus tablas 1 y 2.
- Cathelineau y Kahou (2024), *Minerals* 14, 746, https://doi.org/10.3390/min14080746. CC BY 4.0.
- *Geosciences* 8, 345 (2018), mina Cheever, https://www.mdpi.com/2076-3263/8/9/345. CC BY 4.0.
- *Minerals* 15, 726 (2025), distrito de Mazenod, https://www.mdpi.com/2075-163X/15/7/726. CC BY 4.0.
- *Minerals* 13, 311 (2023), ofiolita de Waziristán, https://www.mdpi.com/2075-163X/13/3/311. CC BY 4.0. Hierro pasado a FeO.
- Magnall y otros (2021), *Economic Geology* 116, 1769-1801: solo se citan las medianas de su tabla 3, con las unidades cambiadas.
- McDonough y Sun (1995), *Chemical Geology* 120, 223-253: solo se cita la composición del manto primitivo.
- Torró y otros (2017), *Lithos*, https://doi.org/10.1016/j.lithos.2017.01.031. Con derechos reservados: solo se citan tres análisis de su tabla 1.
- Hastie y otros (2007), *Journal of Petrology* 48, 2341-2357, https://doi.org/10.1093/petrology/egm062: límites del diagrama Co – Th y valores del patrón JB-1a.
- Zr/Ti – Nb/Y: límites de Pearce (1996), *Geological Association of Canada, Short Course Notes* 12, 79-113, leídos en GCDkit 5.0 (https://www.gcdkit.org). Solo se usan los números; no se ha copiado su código (GPL). Comparados con la figura 2 de Németh y otros (2022), https://doi.org/10.1007/s00531-022-02246-6.
- SGR-1: hoja informativa del patrón, Servicio Geológico de Estados Unidos (USGS), 2022.

La línea del manto del diagrama MgO/SiO₂ – Al₂O₃/SiO₂ usa los dos puntos publicados por los autores de GCDkit (http://blog.gcdkit.org/2018/04/user-defined-diagrams-in-gcdkit-50.html).

## Norma CIPW

- Verma y otros (2003), *A revised CIPW norm*, seguida en la versión de pyrolite, no en el original.
- Proporciones Fe₂O₃/FeO de Middlemost (1989), *Chemical Geology* 77, 19-26, leídas en la ayuda de GCDkit 5.0, no en el original. Ecuaciones de Le Maitre (1976), leídas en González-Guzmán y otros (2016), *Open Journal of Geology* 6, https://doi.org/10.4236/ojg.2016.61004.
- Criterios para traquita, traquidacita, tefrita, basanita y nefelinitas: Le Maitre (2002), *Igneous Rocks*, apartado 2.12.2.

## Temperatura del magma

`docs/js/temperatura.js` usa estas ecuaciones:

- Circón: Boehnke y otros (2013), *Chemical Geology* 351, 324-334, https://doi.org/10.1016/j.chemgeo.2013.05.028. Sus 41 experimentos están en `pruebas/temperatura_experimentos.json`.
- Circón, versión anterior: Watson y Harrison (1983), *Earth and Planetary Science Letters* 64, 295-304 (leído el resumen, que incluye la ecuación).
- Apatito: Klein y otros (2026), *Contributions to Mineralogy and Petrology* 181, 18, https://doi.org/10.1007/s00410-026-02300-5. En el mismo archivo hay 179 de los análisis de su tabla suplementaria.
- Circonio del circón (497644 ppm) y límites de uso: Janoušek (2006), *Geologica Carpathica* 57, 131-142. Sentido de la temperatura mínima y máxima: Miller y otros (2003), *Geology* 31, 529-532.

## Oro, tierras raras y trazas

`docs/js/trazas.js` usa:

- Sun y McDonough (1989), *Geological Society, London, Special Publications* 42, 313-345, https://doi.org/10.1144/GSL.SP.1989.042.01.19: valores de condrita, manto primitivo y N-MORB de su tabla 1.
- Rudnick y Gao (2003), *Treatise on Geochemistry* 3, 1-64: corteza continental superior, tomada de pyrolite, no del original.
- McLennan (1989), *Reviews in Mineralogy* 21, 169-200: cálculo de las anomalías de europio y cerio.
- BHVO-2 y AGV-2: hojas informativas de los patrones, Servicio Geológico de Estados Unidos (USGS), 2022, con los valores de Jochum y otros (2016).
- *Minerals* 15, 256 (2025), yacimiento Côté Gold, https://www.mdpi.com/2075-163X/15/3/256. CC BY 4.0. Medias de la tonalita de su tabla 3, con los nombres traducidos.
- *Minerals* 13, 489 (2023), https://www.mdpi.com/2075-163X/13/4/489. CC BY 4.0. Tres análisis, solo para las pruebas.

## Fotos de entrenamiento

No están en este repositorio. La red aprendió de:

- **MineralImage5k** (Nesteruk y otros, 2023), fotos del Museo Mineralógico Fersman. Licencia MIT.
- **Fotos de Rob Lavinsky**, iRocks.com. CC BY-SA 3.0.
- **Wikimedia Commons y Flickr**, para las rocas: 5.839 fotos, 2.174 de ellas de James St. John. 249 vienen de Flickr, a través del archivo público YFCC100M (Yahoo). Solo CC0, dominio público, CC BY y CC BY-SA. Autor, licencia y enlace de cada una en la página `docs/creditos.html` y en `docs/licencias/fotos-rocas.txt`.

Conviene mantener estas atribuciones, también en la app («De dónde salen las fotos con las que aprendió»).

## Código propio

El código, los textos y el diseño propios de MineralID tienen todos los derechos reservados. Ver `LICENSE`.
