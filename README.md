# Cinta

Editor de vídeo para iPhone con look de videocámara antigua: MiniDV, Hi8, VHS, Súper 8 y más. Abres un clip, eliges un look, ajustas grano, fugas de luz y fecha impresa, y exportas un MP4 para reels.

Todo se procesa en tu dispositivo: sin servidor, sin cuenta y sin subir vídeos.

**[Abrir Cinta](https://brianguadalupe.github.io/vintage-video-mask/)**

## En el iPhone

1. Abre <https://brianguadalupe.github.io/vintage-video-mask/> en Safari.
2. Elige Compartir → Añadir a pantalla de inicio.

Funciona en iPhone con una versión reciente de iOS (necesita WebGL 2 y WebCodecs). Está preparada para usarse sin conexión tras abrirla una vez.

## En local

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000>. No hay nada que compilar ni instalar.

## Más

- [PROYECTO.md](PROYECTO.md): funciones, arquitectura, parámetros, cómo añadir un look, pruebas y límites.
- Licencia del código: [MIT](LICENSE).
- Licencias de terceros: [Mediabunny](LICENSE-mediabunny.txt) (MPL 2.0), [Saira](fuentes/LICENSE-saira.txt) y [VT323](fuentes/LICENSE-vt323.txt) (OFL 1.1).
