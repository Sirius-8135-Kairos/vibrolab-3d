# VibroLab 3D · Plan de continuación (fase 3, revisado)

Estado: `main` en `82cb668` con 12 escenas (incluida la de 2 grados de libertad), lecciones guiadas automáticas,
sliders −/+, animación de descomposición de Fourier y aviso de estabilización en las lecciones.
Contexto: el simulador se integrará en un LMS que ya gestiona inscripción y seguimiento de estudiantes.

## 1 · Nuevas escenas (prioridad 1)
- Montaje y ubicación del sensor: perno, imán, adhesivo, a mano; efecto en la respuesta en frecuencia.
- Balanceo en dos planos (matriz de coeficientes de influencia), continuación de la escena actual.
- Motor eléctrico en detalle: barras rotas, excentricidad, análisis de corriente (MCSA).
- Bombas y ventiladores: paso de álabes, recirculación, curva de operación y cavitación con NPSH.
- Crecimiento térmico y alineación en caliente.
- Análisis de fase avanzado: formas de deflexión operacional (ODS) animadas sobre la máquina.

## 2 · Mejoras transversales a las escenas (prioridad 1)
- Sonificación: escuchar la vibración (rodamiento, cavitación, holgura, whip).
- Fallas combinadas y ruido realista en la escena de diagnóstico.
- Comparar con referencia: espectro "antes / después" superpuesto en todas las escenas.
- Glosario emergente al pasar el ratón por términos técnicos de las lecciones.
- Animaciones guiadas por pasos (como la de Fourier) en otras escenas: formas modales, envolvente, órbitas.
- Idioma inglés (i18n) para cursos bilingües.

## 3 · Interfaz: tema claro y accesibilidad (prioridad 2)
- Tema claro además del oscuro actual, con selector dark/light en la cabecera y preferencia guardada.
- Colores de gráficos y escena 3D (fondo, rejilla, etiquetas) adaptados a cada tema con buen contraste.
- Accesibilidad: navegación con teclado, contraste suficiente y tamaño de letra ajustable.

## 4 · Uso docente dentro del LMS (prioridad 3)
- Modo docente: crear casos propios (fallas, severidades, máquina) y compartirlos por enlace o archivo.
- Examen con casos aleatorios de diagnóstico y nota automática.
- Enviar al LMS solo lo que él no registra por sí mismo: lecciones completadas y nota del examen (SCORM o xAPI).

## Orden sugerido
1. Montaje del sensor y balanceo en dos planos (completan fundamentos y corrección).
2. Sonificación, fallas combinadas y comparación antes/después.
3. Motor eléctrico, bombas/ventiladores, crecimiento térmico y ODS.
4. Tema claro y accesibilidad.
5. Glosario, animaciones guiadas adicionales e inglés.
6. Modo docente, examen e integración de resultados con el LMS.

Cada punto en su propia rama, con un commit por escena o funcionalidad y verificación en el navegador antes de unir a `main`.
