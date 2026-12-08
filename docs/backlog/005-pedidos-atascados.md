# 005 — Detección de pedidos atascados

**Solicita:** Marvin Aguilar, Operaciones
**Prioridad:** Baja

## Lo que necesitamos

Cada lunes alguien revisa a mano el export de pedidos para encontrar los que llevan demasiado tiempo sin entregarse. Queremos un script que lo haga y nos deje un archivo CSV con los casos a revisar.

## Detalles

- Entrada: el mismo export en JSON que usa el reporte diario.
- Un pedido está atascado si lleva más de 72 horas desde su creación y no está entregado ni cancelado.
- Los envíos regionales tardan más: para ellos el límite debería ser mayor.
- El CSV debe venir ordenado, primero los que llevan más tiempo.
- Si no hay pedidos atascados, que lo diga claramente y no genere un archivo vacío.
- Si se va a subir a S3, mismas reglas de siempre: nada de credenciales en el código.
