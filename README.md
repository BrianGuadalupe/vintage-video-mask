# Cinta

Editor de vídeo para iPhone con look de videocámara antigua: MiniDV, Hi8, VHS, Súper 8 y más. Abres un clip, eliges un look, ajustas grano, fugas de luz y fecha impresa, y exportas un MP4 para reels.

Todo se procesa en tu dispositivo: sin servidor, sin cuenta y sin subir vídeos.

## Usarla

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000>. Para tenerla en el iPhone, publícala con GitHub Pages (Settings → Pages → rama `main`, carpeta `/ (root)`), ábrela en Safari y elige Compartir → Añadir a pantalla de inicio. Después funciona sin conexión.

Necesita WebGL 2 y WebCodecs. Todavía no se ha probado en un iPhone real.

## Más

- [PROYECTO.md](PROYECTO.md): funciones, arquitectura, parámetros, cómo añadir un look, pruebas y límites.
- Licencia del código: [MIT](LICENSE).
- Licencias de terceros: [Mediabunny](LICENSE-mediabunny.txt) (MPL 2.0), [Saira](fuentes/LICENSE-saira.txt) y [VT323](fuentes/LICENSE-vt323.txt) (OFL 1.1).
