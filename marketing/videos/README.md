# Videos de marketing

Videos promocionales de VibroLab 3D y del curso de Análisis de Vibraciones de Sirius 8135, hechos con `/brag-slim`.

| Carpeta | Video | Duración |
|---|---|---|
| [`2026-12-17-vibrolab-lanzamiento`](2026-12-17-vibrolab-lanzamiento/) | Presentación de VibroLab 3D (identidad anterior) | 20 s |
| [`2026-12-17-vibrolab-rebranding`](2026-12-17-vibrolab-rebranding/) | VibroLab 3D con la identidad de Sirius 8135 | 20 s |
| [`2026-12-18-curso-cat-i-iii`](2026-12-18-curso-cat-i-iii/) | Curso de Análisis de Vibraciones CAT I–III + VibroLab 3D | 30 s |

## Contenido de cada carpeta

- `brag.mp4`: el video (1920×1080, 30 fps, con audio).
- `brag.jpg`: la portada, que también es el fotograma 0 del video.
- `brag-plan.md`: el guion escena por escena.
- `share-copy.txt`: el texto para publicar junto al video.
- `work/`: los scripts que generan el video.

Los archivos pesados del render no se suben al repositorio (ver `.gitignore`): los fotogramas, las capturas de las escenas, las diapositivas rasterizadas y el audio. Todos se pueden regenerar con los scripts.

## Regenerar un video

Requisitos: Node, Microsoft Edge, Python con `numpy` y `ffmpeg`. El servidor local se arranca desde la raíz del repositorio con `python serve.py 8080`.

```sh
cd marketing/videos/<carpeta>/work
npm install                                  # puppeteer-core
node capture.mjs                             # graba las escenas del simulador en clips/
uv run --no-project --with numpy python music.py music.wav
node render.mjs                              # compone los fotogramas en frames/
FFMPEG=/ruta/a/ffmpeg sh mux.sh <fotograma_portada>
```

El video del curso (`2026-12-18-curso-cat-i-iii`) no tiene `capture.mjs` propio, porque reutiliza los clips de `2026-12-17-vibrolab-rebranding/work/clips/`. Sus diapositivas salen de los PPTX del repositorio del curso: se convierten a PDF con LibreOffice y luego a PNG con `pdf2png.mjs`, que las guarda en `work/slides/`.
