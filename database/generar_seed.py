"""Genera database/seed.sql (datos sintéticos) para cargar en D1.

Usa la base de demostración del proyecto asistente-sql-rag (database/crear_bd_demo.py),
que imita el esquema de una carnicería con datos inventados.

Uso:
  python database/generar_seed.py ruta/a/database.sqlite
  npx wrangler d1 execute <base> --remote --file=database/schema.sql
  npx wrangler d1 execute <base> --remote --file=database/seed.sql
"""
import pathlib
import sqlite3
import sys

TABLAS = ["categorias", "products", "customers", "ventas", "inventories", "detalle_venta"]


def literal(v):
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def main():
    origen = sqlite3.connect(sys.argv[1])
    salida = pathlib.Path(__file__).with_name("seed.sql")
    with salida.open("w") as f:
        f.write("-- Datos sintéticos (inventados) para la demo. Generado por database/generar_seed.py\n")
        for t in TABLAS:
            cols = [r[1] for r in origen.execute(f"PRAGMA table_info({t})")]
            if t == "ventas":
                cols_out = cols + ["subtotal", "total_with_tax"]
            else:
                cols_out = cols
            for fila in origen.execute(f"SELECT {', '.join(cols)} FROM {t} ORDER BY id"):
                valores = list(fila)
                if t == "ventas":
                    total = fila[cols.index("total")]
                    valores += [total, total]
                f.write(f"INSERT INTO {t} ({', '.join(cols_out)}) VALUES ({', '.join(literal(v) for v in valores)});\n")
    print(salida, salida.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
