# VibroLab 3D · Plan de continuación (fase 3, revisado)

Estado: 17 escenas, lecciones guiadas automáticas, sliders −/+, animación de descomposición de Fourier,
sonido, fallas combinadas y comparación antes/después. Leyenda: [x] implementado · [ ] pendiente.
Contexto: el simulador se integrará en un LMS que ya gestiona inscripción y seguimiento de estudiantes.

## 1 · Nuevas escenas (prioridad 1)
- [x] Montaje y ubicación del sensor: perno, imán, adhesivo, a mano; efecto en la respuesta en frecuencia.
- [x] Balanceo en dos planos (matriz de coeficientes de influencia), continuación de la escena actual.
- [x] Motor eléctrico en detalle: barras rotas, excentricidad, análisis de corriente (MCSA).
- [x] Bombas y ventiladores: paso de álabes, recirculación, curva de operación y cavitación con NPSH.
- [x] Resonancia en una máquina: reconocerla en la ruta, confirmarla con un arranque y corregirla (balancear, rigidizar, masa).
- [ ] Crecimiento térmico y alineación en caliente.
- [ ] Análisis de fase avanzado: formas de deflexión operacional (ODS) animadas sobre la máquina.

## 2 · Mejoras transversales a las escenas (prioridad 1)
- [x] Sonificación: escuchar la vibración (diagnóstico y rodamiento).
- [x] Fallas combinadas y ruido realista en la escena de diagnóstico.
- [x] Comparar con referencia: espectro "antes / después" superpuesto (diagnóstico, rodamiento, engranajes y espectro; montaje ya compara medido vs real).
- [ ] Glosario emergente al pasar el ratón por términos técnicos de las lecciones.
- [ ] Animaciones guiadas por pasos (como la de Fourier) en otras escenas: formas modales, envolvente, órbitas.
- [ ] Idioma inglés (i18n) para cursos bilingües.

## 3 · Interfaz: tema claro y accesibilidad (prioridad 2)
- [ ] Tema claro además del oscuro actual, con selector dark/light en la cabecera y preferencia guardada.
- [ ] Colores de gráficos y escena 3D (fondo, rejilla, etiquetas) adaptados a cada tema con buen contraste.
- [ ] Accesibilidad: navegación con teclado, contraste suficiente y tamaño de letra ajustable.

## 4 · Uso docente dentro del LMS (prioridad 3)
- [ ] Modo docente: crear casos propios (fallas, severidades, máquina) y compartirlos por enlace o archivo.
- [ ] Examen con casos aleatorios de diagnóstico y nota automática.
- [ ] Enviar al LMS solo lo que él no registra por sí mismo: lecciones completadas y nota del examen (SCORM o xAPI).

## Orden sugerido
1. [x] Montaje del sensor y balanceo en dos planos (completan fundamentos y corrección).
2. [x] Sonificación, fallas combinadas y comparación antes/después.
3. [ ] Motor eléctrico, bombas/ventiladores, crecimiento térmico y ODS.
4. [ ] Tema claro y accesibilidad.
5. [ ] Glosario, animaciones guiadas adicionales e inglés.
6. [ ] Modo docente, examen e integración de resultados con el LMS.

Todo el trabajo se hace en la rama `desarrollo`, con un commit por escena o funcionalidad y verificación en el navegador; se une a `main` solo cuando se autoriza.
