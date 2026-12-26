import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from backend import main


# Pruebas directas con una base temporal. No requieren cuentas de redes sociales.
class PulsoTests(unittest.TestCase):
    def test_favorites(self):
        # Aísla SQLite con patch. Comprueba duplicados, separación por red y borrado.
        with tempfile.TemporaryDirectory() as folder, patch.object(main, "DB", Path(folder) / "test.sqlite3"):
            ig = main.save(main.Favorite(network="instagram", username="@Prueba"))
            tt = main.save(main.Favorite(network="tiktok", username="prueba"))
            self.assertEqual(main.favorites(), [tt, ig])
            with self.assertRaises(HTTPException) as error:
                main.save(main.Favorite(network="instagram", username="prueba"))
            self.assertEqual(error.exception.status_code, 409)
            main.remove(ig["id"])
            self.assertEqual(main.favorites(), [tt])

    def test_compare(self):
        # Ejemplo conocido para verificar mayúsculas, repeticiones y diferencias.
        result = main.compare(main.Lists(before="ana, @SOL", after="sol\nmar mar", following="@ana mar"))
        self.assertEqual(result, {"lost": ["ana"], "gained": ["mar"], "oneWay": ["ana"], "total": 2})

    def test_missing_or_invalid_list(self):
        # Una entrada inválida se rechaza. Ausencia de seguidos se devuelve como None.
        for invalid in [" , ", "@", "https://example.com", "uno..dos"]:
            with self.assertRaises(HTTPException):
                main.compare(main.Lists(before="prueba", after=invalid))
        self.assertIsNone(main.compare(main.Lists(before="a", after="a")).get("oneWay"))
