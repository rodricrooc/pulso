# Cómo leer Pulso

Empieza por README.md para ejecutar el proyecto. Los comentarios junto a cada función explican sus entradas, su resultado y los límites relevantes. No tienes que memorizar todo antes de probar.

## Primer recorrido

Abre app/page.js y sigue request, Favorites y change. Al guardar un nombre, React construye un objeto JSON. Next lo envía a Python mediante la reescritura de next.config.mjs. backend/main.py valida Favorite, normaliza handle y ejecuta save. Su respuesta vuelve al estado de React y se dibuja una fila.

useState mantiene datos mientras el componente está montado. useEffect suscribe la carga inicial y limpia eventos al desmontar. await espera una operación de red. try, catch y finally separan éxito, error y limpieza. En Python, with garantiza el cierre de conexiones y la confirmación o reversión de transacciones.

## Comparar seguidores

Sigue Compare en JavaScript y compare en Python. names devuelve conjuntos sin duplicados. Una resta de conjuntos obtiene elementos que están en una lista y faltan en otra. El resultado se ordena para mostrarlo de forma estable. Estas operaciones usan listas aportadas y no consultan la plataforma.

## Panel conservado

dist/app.js organiza estado, renderizado y eventos. dist/connections.js lee exportaciones y construye relaciones y favoritos de Instagram. dist/tiktok.js valida cuentas y abre fichas y visores. dist/sync.js observa una carpeta autorizada. public/bridge.js conecta los favoritos de ese panel con la API local.

dist/landscape.js dibuja columnas con puntos. Las hojas CSS explican temas, componentes, adaptación móvil y movimiento reducido. dist/index.html conserva el orden de carga de los scripts porque comparten funciones.

## Datos y pruebas

SQLite guarda favoritos por red. Los nombres de las comparaciones se procesan en memoria. Las pruebas de backend/test_pulso.py usan una base temporal. Comprueban entradas inválidas y resultados conocidos. La API local aún no tiene usuarios ni autenticación.

## Copia pública

scripts/export-public.mjs prepara una carpeta nueva llamada pulso-public con archivos registrados en Git. Omite metadatos privados y fotografías de demostración. El código de app.js de esa copia apunta a un SVG neutro. Esto permite publicar un historial nuevo con el código revisado.
