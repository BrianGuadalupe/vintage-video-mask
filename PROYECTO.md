# Cinta: vídeo con look camcorder

Web app para iPhone que aplica un acabado de videocámara antigua a clips del carrete y exporta un MP4 para reels. Todo se procesa en el dispositivo: sin servidor, sin cuenta y sin subir vídeos.

Estado: segunda versión, 23 de diciembre de 2026.

## Archivos

| Archivo | Contenido |
|---|---|
| `index.html` | Toda la app: interfaz, estilos, shader y lógica |
| `mediabunny.js` | Mediabunny 1.60.0, sin modificar (lee, recodifica y escribe vídeo) |
| `LICENSE` | Licencia MIT del código de Cinta |
| `LICENSE-mediabunny.txt` | Licencia MPL 2.0 de Mediabunny |
| `sw.js` | Service worker: uso sin conexión |
| `manifest.webmanifest`, `iconos/` | Nombre e icono al añadirla a la pantalla de inicio |
| `fuentes/` | Saira y VT323 (subconjunto latino) y sus licencias |
| `pruebas/prueba.cjs` | Prueba automática en Chromium |
| `README.md` | Presentación del repositorio |
| `PROYECTO.md` | Este documento |

No hay compilación ni dependencias que instalar, y la app no pide nada a otros servidores. `mediabunny.js` es el archivo `dist/bundles/mediabunny.min.cjs` del paquete de npm.

## Funciones

- Abrir un vídeo del carrete (MP4 o MOV).
- 8 looks con miniatura del propio clip.
- 12 ajustes finos, restablecer look y cambiar el patrón de fugas de luz.
- Fecha y hora impresas, con reloj que avanza; REC, contador y batería.
- Recorte de inicio y final (mínimo 0,5 s).
- Guardar tus ajustes como look propio (Ajustes → Guardar look) y borrarlo.
- Instalable en la pantalla de inicio y utilizable sin conexión tras abrirla una vez.
- Encuadre 9:16, 4:5, 4:3 u original. Se arrastra la imagen para reencuadrar.
- «Ver original»: mantener pulsado para comparar.
- Exportar a 720p o 1080p, con o sin audio, y cancelar a mitad.
- Recuerda los últimos ajustes en el navegador (`localStorage`, claves `cinta` y `cinta-looks`). El vídeo no se guarda.

## Looks

| Look | Carácter |
|---|---|
| MiniDV | Nítido, contrastado, bordes realzados y líneas de barrido |
| Hi8 | Cálido, suave, sombras magenta y algo de temblor |
| VHS | Color corrido, blando, con banda de tracking e inestabilidad de cinta |
| Súper 8 | Cálido, 18 fps, polvo, rayas, viñeta, temblor y fugas |
| Carrete | Película de 35 mm: grano, sombras verdosas y luces cálidas |
| Digicam | Frío, saturado, con mucho contraste y resplandor |
| Verano | Fugas intensas, dorado y negros lavados |
| Nocturna | Verde monocromo de visión nocturna, con mucho grano |

## Cómo funciona

```
Vídeo → lienzo 2D (recorte + textos) → shader WebGL 2 → pantalla
                                                      → H.264 → MP4
```

La vista previa y la exportación usan el mismo código de dibujo (`Renderer`). La vista previa trabaja a 720 px de ancho; la exportación, a la calidad elegida, por lo que el grano puede variar ligeramente.

Los textos se dibujan **antes** del shader. Así se emborronan y reciben grano como si estuvieran grabados en la cinta.

### Orden del shader

1. Temblor y zoom mínimo para ocultar los bordes.
2. Inestabilidad de cinta y banda de tracking.
3. Luminancia: desenfoque horizontal y realce de bordes.
4. Color: desenfoque más ancho y desplazado (color corrido).
5. Resplandor de las luces altas.
6. Temperatura, saturación, contraste y tono de sombras y luces.
7. Visión nocturna, compresión de luces y negros lavados.
8. Fugas de luz, viñeta y líneas de barrido.
9. Grano, ruido de color, polvo, rayas y parpadeo.
10. Mezcla con el original según «Intensidad».

### Exportación

- Si el MP4 estimado pasa de 100 MB (alrededor de 1 minuto a 1080p o 2 a 720p), se escribe en el almacenamiento privado del navegador (OPFS) en vez de en memoria. El temporal se borra al cerrar el resultado, al cancelar o al volver a abrir la app. Si el navegador no lo permite, se usa la memoria. El límite es `LONG`.
- Vídeo H.264: 14 Mbps en 1080p y 7 Mbps en 720p.
- Los clips de más de 31 fps salen a 30 fps; el resto conserva su cadencia.
- Los looks con `fps` (Súper 8) repiten fotogramas dentro del archivo para simular esa cadencia.
- El audio se copia sin recodificar cuando el formato lo permite. Si no se puede conservar, la app avisa.
- Solo se usan las pistas principales de vídeo y audio.
- Para guardar: hoja de compartir dentro de Claude, o la de iOS si la app está en tu propia web. Si no hay ninguna, descarga normal.

## Mapa del código (`index.html`)

| Elemento | Función |
|---|---|
| `#fs` | Shader con todo el look |
| `base`, `looks` | Valores por defecto y los 8 looks |
| `own`, `all()`, `look()` | Looks propios, lista completa y búsqueda por id |
| `sl` | Deslizadores: clave, nombre, mínimo y máximo |
| `S` | Estado guardado: look, parámetros, formato, fecha |
| `Renderer()` | Dibuja un fotograma con el look |
| `text()` | Fecha, REC, contador y batería |
| `scene()` | Escena de playa de ejemplo |
| `dims()` | Tamaño de salida según encuadre y calidad |
| `tick()` | Bucle de la vista previa |
| `sync()` | Refleja el estado en la interfaz y lo guarda |
| `disk()`, `clean()` | Archivo temporal para clips largos |
| `$("exp").onclick` | Exportación |
| `$("save").onclick` | Guardar o compartir |

### Parámetros de un look

| Clave | Efecto | Rango en la app |
|---|---|---|
| `mixv` | Intensidad total | 0 a 1 |
| `grain` | Grano | 0 a 1,5 |
| `leak` | Fugas de luz | 0 a 1,5 |
| `bleed` | Color corrido | 0 a 2 |
| `soft` | Suavidad | 0 a 1,5 |
| `bloom` | Resplandor | 0 a 1,5 |
| `temp` | Temperatura | −1 a 1 |
| `contrast` | Contraste | 0,6 a 1,6 |
| `sat` | Color | 0 a 2 |
| `fade` | Negro lavado | 0 a 1 |
| `vig` | Viñeta | 0 a 1 |
| `shake` | Temblor | 0 a 1,5 |
| `sharp` | Realce de bordes | Solo en código |
| `scan` | Líneas de barrido | Solo en código |
| `tape` | Defectos de cinta | Solo en código |
| `dust` | Polvo y rayas | Solo en código |
| `mono` | Visión nocturna | Solo en código |
| `fps` | Cadencia simulada; 0 = original | Solo en código |
| `shad`, `high` | Tinte RGB de sombras y luces | Solo en código |

### Añadir un look

Añade una línea al final de `looks`; el botón y la miniatura aparecen solos. Lo que no indiques toma el valor de `base`.

```js
["Fiesta",{grain:.7,leak:.5,bloom:1,temp:.2,contrast:1.25,sat:1.2,vig:.4,shad:[.03,0,.04]}]
```

El look elegido se guarda por nombre: puedes reordenarlos, pero si cambias un nombre se perderá la última selección de quien lo usara. No repitas nombres.

## Usarla fuera de Claude

### En el ordenador

```bash
cd cinta
python3 -m http.server 8000
```

Abre `http://localhost:8000`. No la abras con doble clic ni desde el iPhone por `http://` con la IP del ordenador: la exportación necesita HTTPS o `localhost`.

### En el iPhone, con GitHub Pages

1. Crea un repositorio público en GitHub.
2. Sube todos los archivos a la raíz, con sus carpetas.
3. En Settings → Pages, elige la rama `main` y la carpeta `/ (root)`.
4. Abre la dirección que te da GitHub en Safari.
5. Compartir → Añadir a pantalla de inicio.

Después funciona sin conexión. Cuando publiques cambios, se verán la segunda vez que se abra la app, porque `sw.js` muestra la copia guardada mientras descarga la nueva. Si añades archivos, inclúyelos en `ARCHIVOS` y sube el número de `CACHE`.

## Requisitos

WebGL 2 y WebCodecs (`VideoEncoder` y `VideoDecoder`), es decir, una versión reciente de iOS. Si falta WebCodecs, la app lo indica al exportar.

## Pruebas

```bash
node pruebas/prueba.cjs            # todo
node pruebas/prueba.cjs interfaz   # solo las que contengan ese texto
```

Necesita Node, Playwright con Chromium y ffmpeg. Usa un clip sintético de 1920×1080 a 60 fps y comprueba:

- Exportar a 720p en memoria, girado y recortado: tamaño, 30 fps, duración y audio.
- Exportar a 1080p en disco, cancelar y limpiar el temporal. Es un clip de 1 s con el límite `LONG` rebajado, no un clip largo real.
- Archivo roto, arrastre, looks propios, paso desde la versión anterior y recuperación de WebGL.
- Carga sin conexión y ausencia de peticiones externas.

Funciona en un iPhone real, según una primera prueba manual.

Sin confirmar en iPhone:

- Vídeos HDR, de cámara lenta o con audio espacial.
- Clips largos reales.
- Instalación en la pantalla de inicio y uso sin conexión en iOS.
- Guardado final en Fotos.

## Límites conocidos

- Sin OPFS con escritura, un clip largo se monta en memoria y puede cerrar la pestaña en iPhone.
- Los looks propios viven en el navegador: se pierden si borras los datos del sitio.
- Hay que mantener la app en pantalla mientras exporta.
- Un solo clip por vídeo; sin música, texto libre ni fotos.
- El look se hizo a partir de una descripción, no del reel de referencia, que no se pudo abrir.

## Siguientes pasos posibles

1. Probar en iPhone clips largos y HDR, y ajustar rendimiento.
2. Afinar MiniDV con una captura del reel.
3. Sonido envejecido y fotos.

## Licencias

- **Mediabunny:** MPL 2.0. Puedes usarla y distribuirla gratis; conserva su aviso y licencia. Código fuente: <https://github.com/Vanilagy/mediabunny>
- **Saira y VT323:** SIL Open Font License.
- **Código de Cinta:** [MIT](LICENSE).
