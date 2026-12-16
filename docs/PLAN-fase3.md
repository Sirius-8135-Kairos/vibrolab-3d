# VibroLab 3D · Plan de continuación (fase 3)

Estado: `main` en `8e82d5d` con 11 escenas, lecciones guiadas automáticas, sliders −/+ y servidor sin caché.

## A · Robustez y despliegue (prioridad alta)
- three.js incluido en el proyecto (carpeta `vendor/`): funcionamiento sin internet en aulas.
- Publicación web estática (GitHub Pages o Netlify) con un enlace único para los estudiantes.
- PWA instalable y con caché offline; prueba en tablets (táctil, pantallas de 10").
- Pruebas automáticas de humo: cada escena carga, abre su lección y no da errores (Playwright).
- Accesibilidad: navegación con teclado, contraste y tamaños de letra ajustables.

## B · Seguimiento docente y evaluación
- Modo docente: crear casos propios (fallas, severidades, máquina) y compartirlos por enlace o archivo.
- Registro de intentos por lección: tiempo, respuestas incorrectas, pistas usadas.
- Exportar resultados (CSV/PDF) e integración con Moodle (SCORM o LTI).
- Examen final con casos aleatorios de diagnóstico y nota automática.

## C · Nuevas escenas
- Montaje y ubicación del sensor: perno, imán, adhesivo, a mano; efecto en la respuesta en frecuencia.
- Balanceo en dos planos (matriz de coeficientes de influencia) como continuación de la escena actual.
- Motor eléctrico en detalle: barras rotas, excentricidad, análisis de corriente (MCSA).
- Bombas y ventiladores: paso de álabes, recirculación, curva de operación y cavitación con NPSH.
- Crecimiento térmico y alineación en caliente.
- Análisis de fase avanzado: formas de deflexión operacional (ODS) animadas sobre la máquina.

## D · Mejoras transversales a las escenas
- Sonificación: escuchar la vibración (rodamiento, cavitación, holgura, whip).
- Fallas combinadas y ruido realista en la escena de diagnóstico.
- Comparar con referencia: espectro "antes / después" superpuesto en todas las escenas.
- Glosario emergente al pasar el ratón por términos técnicos de las lecciones.
- Idioma inglés (i18n) para cursos bilingües.

## E · Contenido pedagógico
- Ruta de curso completa (módulos → escenas → lecciones) con prerrequisitos y certificado de finalización.
- Guía del docente en PDF: objetivos, tiempos y preguntas de discusión por escena.
- Banco de preguntas ampliado por escena, con dificultad graduada.

## Orden sugerido
1. Bloque A (vendor de three.js, despliegue, pruebas de humo).
2. Montaje del sensor + balanceo en dos planos (completan los fundamentos y la corrección).
3. Bloque B (modo docente y exportación de resultados).
4. Sonificación y fallas combinadas.
5. Resto de escenas e inglés.

Cada punto en su rama, con commit por escena o funcionalidad y verificación en el navegador.
