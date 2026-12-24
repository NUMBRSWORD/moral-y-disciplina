# Respaldos y recuperación

## Qué hay hoy (revisado el 22-dic-2026)
- **Copia diaria de la base** (notas, sanciones, padrón, historial…): la función `respaldo-diario` la hace
  sola a las 03:00 y deja un archivo `respaldo-base-AAAA-MM-DD.json.gz` en la carpeta «Respaldos de la base
  de datos» del Google Drive conectado. Se guardan las últimas 60. También se puede hacer en el momento con
  el botón «Respaldar ahora» de Recepción.
- **Copia a la computadora:** el botón **«Descargar copia»** de Recepción (solo el administrador, en la web y con
  Token Digital) guarda ese mismo archivo en Descargas, sin pasar por Google. En el Historial queda anotado quién
  se la llevó. Lleva los datos personales de todos: pásela a una memoria USB que solo maneje el responsable, borre
  la de Descargas y no la envíe por WhatsApp ni por correo.
- **Copia de los expedientes firmados**, HT y oficios, en el mismo Drive, cada vez que se suben.
- **Si falla, avisa:** el inicio del administrador muestra un aviso rojo cuando lleva dos intentos seguidos sin
  guardarse, y Recepción dice el motivo.
- Supabase está en **plan Free**: no incluye copias automáticas ni volver a un momento anterior, y pausa el
  proyecto tras una semana sin actividad.
- Supabase, GitHub y Google son cuentas personales: si esa persona no está, el sistema no tiene dueño que
  recupere el acceso (ver `docs/recuperacion-de-acceso.md`).

> **Estado al 22-dic-2026: todavía no hay ninguna copia guardada.** Los cinco primeros intentos (18 al 22 de
> diciembre) fallaron porque Google ya no aceptaba el permiso dado en setiembre. Se arregla con los pasos de abajo.

## Si dice «Google rechazó la autorización guardada»
Mientras la aplicación de Google está «en prueba», Google anula el permiso a los 7 días. Hay que publicarla
**una sola vez** y volver a conectar:

1. Entrar a <https://console.cloud.google.com/auth/audience> con la cuenta dueña del proyecto de Google y
   pulsar **Publicar aplicación** (Estado de publicación: «En producción»). El permiso que se pide
   (`drive.file`: solo los archivos que crea esta aplicación) no necesita que Google la revise.
2. En la página, Recepción → **Reconectar Drive**, elegir la cuenta y aceptar.
3. Al volver, pulsar **Respaldar ahora** y comprobar que diga «✓ Último respaldo de la base en Drive».

Mientras no se arregle, pulse **Descargar copia** una vez por semana.

## Otras formas (por si hace falta)
1. **Subir Supabase a plan Pro:** copias diarias durante 7 días, sin pausa por inactividad y con la protección
   contra claves filtradas.
2. **Copia completa desde una PC** con `pg_dump` (PostgreSQL):
   ```
   pg_dump "postgresql://postgres:[CLAVE]@db.tndjulaitywtoocqeeiy.supabase.co:5432/postgres" --schema=public --no-owner -Fc -f respaldo-AAAA-MM-DD.dump
   ```
   La cadena de conexión y la clave están en Supabase → Project Settings → Database. **No guardar la clave en
   el repositorio ni en archivos compartidos.**

## Prueba de restauración (cada 3 meses)
«Descargar copia» ya abre el archivo antes de guardarlo y dice cuántos casos, efectivos y cambios trae. Para las
de Drive: abrir la última (Windows 11 la abre con doble clic; en otras versiones, con 7-Zip), comprobar cuántas
notas, efectivos y filas de historial trae (el archivo las cuenta en `filas`) y dejar el resultado anotado. Una
copia que nunca se probó no es una copia.

## Qué NO cubre ninguna copia
- Los PDF y Word de los casos que aún no se remiten: viven en Supabase (bucket `notas`). A Drive solo van los
  expedientes firmados, la HT y los oficios.
- Las claves de los usuarios (viven en Auth) y los secretos de las funciones (IA, Google, Telegram). Tenga a
  mano, guardados de forma segura, cómo volver a generarlos.
