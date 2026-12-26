# Pulso · Desarrollo local

Para estudiar cada módulo consulta [Cómo leer el código](docs/LEER-EL-CODIGO.md). Las funciones JavaScript y Python incluyen comentarios en español sobre su responsabilidad, entradas, resultados y límites.

Abre una terminal en la carpeta del proyecto. Con las dependencias instaladas basta ejecutar `npm run dev` para iniciar ambos servidores. Abre [Pulso](http://127.0.0.1:3100) o la [documentación interactiva de FastAPI](http://127.0.0.1:8100/docs). Para detenerlos, pulsa Ctrl+C en la terminal que los inició.

## Preparar otro equipo

Usamos Node.js 24 y Python 3.12. En Windows, con ambos en el PATH, ejecuta desde PowerShell

```powershell
npm.cmd ci
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd run dev
```

En macOS o Linux usa `npm`, `python3` y `.venv/bin/python`. Para aplicar cambios a los archivos Python, reinicia los servidores. Next actualiza la interfaz en desarrollo.

## Tu primer recorrido por el código

1. Abre [app/page.js](app/page.js). En el componente `Favorites`, el formulario llama a `change`. JavaScript recoge la red y el nombre y envía JSON con `request`.
2. [next.config.mjs](next.config.mjs) dirige las rutas de API desde el puerto 3100 a Python en el 8100.
3. En [backend/main.py](backend/main.py), busca `save`. FastAPI valida los datos, normaliza el nombre y guarda la fila. SQLite impide repetir un usuario en la misma red.
4. Vuelve a `change`. React recibe la fila creada y actualiza la pantalla con `setItems`. Al recargar, `GET /api/favorites` reconstruye la lista desde SQLite.
5. El panel anterior en [dist](dist) sigue disponible desde Resumen e Historias. FastAPI incorpora [bridge.js](public/bridge.js) para compartir los favoritos con React. Pulsa el logo para volver.

## Ejercicio de comparación

En Comparar pega `ana, sol` en anteriores, `sol, mar` en actuales y `ana, mar` en seguidos. La baja posible es ana, la nueva cuenta es mar y ana aparece también entre las cuentas que no te siguen de vuelta. En Python, `before - after` calcula la diferencia de dos conjuntos. Prueba a repetir un nombre y a cambiarle las mayúsculas.

La comparación de la pantalla nueva se procesa en memoria. Requiere listas de dos momentos distintos. La aplicación no inicia sesión en Instagram ni verifica si una cuenta existe. Una baja aparente también puede deberse a un cambio de nombre.

## Datos y alcance

Esta versión es para una persona en localhost. Todos los navegadores del equipo comparten los favoritos en `backend/pulso.sqlite3`. Quítalos desde Favoritos. La base se crea automáticamente y se excluye de Git. El prototipo privado publicado tiene su propio almacenamiento. Los usuarios, el aislamiento por cuenta y PostgreSQL quedan para la siguiente fase. Los visores de terceros siguen sujetos a disponibilidad.

## Verificación

```powershell
.venv/Scripts/python.exe -m unittest backend.test_pulso
npm.cmd run build
```

Las pruebas usan una base temporal. Comprueban duplicados, separación de redes, eliminación, listas incorrectas y diferencias de seguidores.
