<p align="center"><img src="assets/brand/logo-color.png" alt="Sirius 8135" width="360" /></p>

# VibroLab 3D · Laboratorio virtual de vibraciones mecánicas

> Un producto de **Sirius 8135** · *La señal que anticipa el cambio* · [www.sirius8135.com](https://www.sirius8135.com)

Simulador web educativo (three.js) para cursos de análisis de vibraciones y mantenimiento predictivo.
Cada escena enseña un concepto con una máquina 3D, gráficos en vivo y **lecciones guiadas que se abren automáticamente**.

## Ejecutar

```bash
python serve.py          # http://127.0.0.1:8080/
```

Requiere conexión a internet (three.js se carga desde jsDelivr). `serve.py` desactiva la caché del navegador para que los cambios se vean al recargar.

## Escenas

| Módulo | Escena | Archivo |
|---|---|---|
| Comienza aquí | Inicio rápido de la interfaz | `scenes/inicio.html` |
| Fundamentos | Masa-resorte-amortiguador | `scenes/resonancia.html` |
| Fundamentos | De la señal al espectro | `scenes/espectro.html` |
| Corrección | Balanceo en sitio | `scenes/balanceo.html` |
| Corrección | Alineación de ejes | `scenes/alineacion.html` |
| Corrección | Prueba de impacto | `scenes/impacto.html` |
| Diagnóstico integrador | Motor + bomba con 14 fallas | `scenes/diagnostico.html` |
| Diagnóstico integrador | Resonancia en una máquina: dos ventiladores | `scenes/resmaquina.html` |
| Componentes | Rodamiento ampliado | `scenes/rodamiento.html` |
| Componentes | Turbomáquina y cojinetes de deslizamiento | `scenes/turbo.html` |
| Componentes | Engranajes y correas | `scenes/engranajes.html` |
| Mantenimiento predictivo | Planta: ruta predictiva | `scenes/planta.html` |

Parámetros de URL de cualquier escena: `?libre` (sin lección automática), `?leccion=n` (abrir la lección n, desde 0).
El progreso se guarda en el `localStorage` del navegador.

## Estructura

- `index.html`, `js/hub.js`, `js/scenes.js`: menú de inicio y registro de escenas.
- `js/core/`: escenario three.js (`stage.js`), gráficos (`charts.js`), FFT (`fft.js`), motor de lecciones (`guide.js`) y progreso (`progress.js`).
- `js/scenes/<escena>/`: modelo físico/señal, escena 3D, lecciones y controlador de cada escena.

Los modelos son didácticos: reproducen el comportamiento cualitativo de cada fenómeno, no datos de una máquina real.


## Marca

Identidad según el manual de Sirius 8135 (`brand/`): cian `#05c3dd`, azul marino `#121f32` / `#0d1827`, tipografías Barlow y Barlow Semi Condensed. Los assets usados por el portal están en `assets/brand/` (logos y favicon provisional; la marca aún no define isotipo propio).
