"""API de Pulso para un único usuario en este computador."""
import os
import re
import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

# Las rutas parten del proyecto. PULSO_DB permite una base alternativa para pruebas.
ROOT = Path(__file__).resolve().parents[1]
DB = Path(os.getenv("PULSO_DB", ROOT / "backend" / "pulso.sqlite3"))
app = FastAPI(title="Pulso local")
# La API local todavía no tiene autenticación ni separación por usuario.
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"])


class Favorite(BaseModel):
    """Contrato JSON que limita la red y el tamaño del nombre antes de normalizarlo."""
    network: Literal["instagram", "tiktok"]
    username: str = Field(max_length=64)


def handle(raw: str, network: str) -> str:
    name = raw.strip().removeprefix("@").lower()
    limit = 30 if network == "instagram" else 24
    if (len(name) > limit or not re.fullmatch(r"[a-z0-9_.]+", name)
            or name.endswith(".") or (network == "instagram" and
            (name.startswith(".") or ".." in name))):
        raise HTTPException(422, "Revisa el nombre de usuario.")
    return name


def connect():
    """Abre una conexión SQLite independiente y prepara la tabla si aún no existe.
    Row permite convertir filas en diccionarios. UNIQUE separa por red e impide duplicados.
    Cada endpoint cierra la conexión al terminar. La base queda fuera del control de versiones.
    """
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        network TEXT NOT NULL,
        username TEXT NOT NULL,
        UNIQUE(network, username)
    )""")
    return db


@app.get("/api/favorites")
def favorites():
    """Devuelve todos los favoritos del usuario local, empezando por el guardado más reciente.
    No recibe filtros del cliente en SQL y devuelve una lista JSON de objetos.
    """
    with closing(connect()) as db:
        return [dict(row) for row in db.execute("SELECT * FROM favorites ORDER BY id DESC")]


@app.post("/api/favorites", status_code=201)
def save(item: Favorite):
    """Valida el nombre, inserta un registro y devuelve su identificador para usarlo en React.
    Los parámetros ? mantienen los valores separados de la sentencia SQL.
    El contexto de db confirma la transacción al salir y la revierte si hay una excepción.
    """
    name = handle(item.username, item.network)
    with closing(connect()) as db, db:
        try:
            row = db.execute("INSERT INTO favorites(network, username) VALUES (?, ?)",
                             (item.network, name))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "Ya guardaste esta cuenta en esa red.") from None
        return {"id": row.lastrowid, "network": item.network, "username": name}


@app.delete("/api/favorites/{favorite_id}", status_code=204)
def remove(favorite_id: int):
    """Elimina por identificador, no por nombre. Si la fila ya no existe devuelve HTTP 404.
    La respuesta 204 indica éxito sin cuerpo y permite al cliente actualizar su lista.
    """
    with closing(connect()) as db, db:
        if not db.execute("DELETE FROM favorites WHERE id = ?", (favorite_id,)).rowcount:
            raise HTTPException(404, "Esta cuenta ya no está en favoritos.")


class Lists(BaseModel):
    """Textos de entrada limitados en tamaño. Seguidos es opcional."""
    before: str = Field(max_length=500000)
    after: str = Field(max_length=500000)
    following: str = Field(default="", max_length=500000)


def names(text: str):
    """Separa nombres por espacios, comas o punto y coma y aplica las reglas de Instagram.
    Un conjunto elimina repeticiones antes de calcular diferencias. Un token incorrecto rechaza la lista.
    """
    return {handle(s, "instagram") for s in re.split(r"[\s,;]+", text) if s}


@app.post("/api/compare")
def compare(lists: Lists):
    """Compara dos momentos. before - after son posibles bajas y after - before son altas.
    following - after identifica relaciones no recíprocas. None indica que no se aportaron seguidos.
    La comparación no escribe en SQLite. Un cambio de nombre o desactivación puede parecer una baja.
    """
    # Los conjuntos eliminan duplicados y permiten comparar en ambas direcciones.
    before, after, following = map(names, (lists.before, lists.after, lists.following))
    if not before or not after:
        raise HTTPException(422, "Incluye seguidores en ambas listas.")
    return {"lost": sorted(before - after), "gained": sorted(after - before),
            "oneWay": sorted(following - after) if following else None,
            "total": len(after)}


# El prototipo conserva sus recursos y también puede seguir funcionando solo.
@app.get("/panel/index.html", response_class=HTMLResponse, include_in_schema=False)
def panel():
    """Sirve la página anterior y añade el adaptador de favoritos solo en el entorno Python.
    Los archivos dist originales también pueden utilizarse como sitio estático sin este adaptador.
    """
    html = (ROOT / "dist/index.html").read_text(encoding="utf-8")
    return html.replace("</head>", '<script src="/bridge.js" defer></script></head>')


# Las rutas anteriores tienen prioridad. Este montaje sirve CSS, imágenes y JavaScript.
app.mount("/panel", StaticFiles(directory=ROOT / "dist"), name="panel")
