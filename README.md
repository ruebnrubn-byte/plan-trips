# Plan de control de trips

Herramienta web para programar y registrar las labores de control de trips (trampeo, deshierbe, creolina, lavados, aplicaciones, soplado, aspirado, sacudido y fogoneo), registrar conteos y monitoreos, ver la incidencia histórica y compartir resúmenes por WhatsApp.

Sacudido, soplado, aspirado y fogoneo se digitan en una sola pestaña, **Estrategias físicas**: una tabla de la semana seleccionada con programado y ejecutado. Al tocar Ejecutado se abre una ventana para las camas y la variedad. En computador se maneja con el teclado (flechas, Ctrl + flechas, Re Pág / Av Pág, Inicio, Enter, Espacio, V y Supr).

En las tablas de labores, aplicaciones y estrategias, al tocar el título **Bloque** se ordena por número o por incidencia, y **Solo con programación** deja los bloques que tienen algo programado en la semana.

**Resumen** cruza conteos, incidencia y labores: vista Gráfica, Tabla o ¿Sirvió?, con filtros de bloque, variedad y labores, incidencia por semana y las variedades y bloques más afectados. **Frecuencia por bloque y semana** tiene su propia pestaña.

Abrir: la página publicada de este repositorio (GitHub Pages).

## Dónde quedan los datos

Esta página **no contiene ningún dato de la finca**. Todo vive en el Google Sheets de la finca:

| Pestaña del Sheets | Qué guarda |
|---|---|
| Catálogo | Bloques, camas y variedades (una fila por bloque) |
| Ajustes | Nombre de la finca (celda B1) |
| Plan | Programación, labores hechas, camas programadas y ejecutadas, variedades anotadas |
| Monitoreo | Tablas de monitoreo |
| Conteo | Conteos de trips y larvas por cama |

Las pestañas se crean solas. Cada equipo guarda una copia mientras no hay señal y la sube cuando vuelve la conexión.

La app ya trae el enlace del Sheets dentro del código, así que abre conectada en cualquier equipo. No suba a este repositorio respaldos JSON, el archivo de catálogo ni archivos de Excel con datos.

## Conectar el Google Sheets

1. Cree un Google Sheets y abra **Extensiones → Apps Script**.
2. Pegue el contenido de `Codigo_Sheets.gs` y guarde.
3. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *Yo*. Quién tiene acceso: *Cualquier usuario*.
4. Ponga el enlace que termina en `/exec` en `index.html`, en la constante `SHEETS`.
5. La primera vez el Sheets está vacío: cargue el archivo de catálogo de la finca y la herramienta lo sube al Sheets.

Después de cambiar el código del Sheets hay que publicar una versión nueva: **Implementar → Administrar implementaciones → editar → Versión nueva**.

El Sheets no guarda conteos ni monitoreos repetidos.

## Inicio, pendientes, rendimientos y responsables

- **Rendimientos y frecuencias**: camas por persona por día y cada cuántos días toca cada labor (con excepciones por bloque y rangos de incidencia editables).
- **Inicio** y **Pendientes**: lo que toca hoy, cumplimiento de la semana y labores atrasadas.
- **Responsables**: bloques por jefe de finca, supervisor de área y supervisor MIPE, con el filtro «Ver».

Todo se guarda en la pestaña Plan del Sheets (claves `CFG!…`); no requiere cambiar el Apps Script.
