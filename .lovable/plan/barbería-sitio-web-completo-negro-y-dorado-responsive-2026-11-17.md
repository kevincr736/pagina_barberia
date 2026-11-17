# Barbería — Sitio web completo (negro y dorado, responsive)

## Páginas públicas
- **Inicio**: portada elegante negro/dorado, servicios, barberos, botón "Reservar turno".
- **Reservar turno**: elegir servicio, barbero, fecha y hora disponible; pagar anticipo o el servicio completo en línea.
- **Tienda**: catálogo de productos físicos (ceras, máquinas, ropa) con carrito, envío a domicilio y pago en línea.
- **Galería / Videos**: publicaciones de cortes, videos y artículos.
- **Contacto**: dirección, horario, WhatsApp.

## Panel de administración (solo dueño/admin, con inicio de sesión)
- **Turnos**: agenda por barbero, confirmar/cancelar, ver estado de pago.
- **Contabilidad**: registrar ingresos y gastos; ingresos automáticos de turnos y ventas.
- **Comisiones**: porcentaje por barbero y total a pagar por periodo.
- **Inventario**: crear/editar productos, stock, fotos; se descuenta al vender.
- **Publicaciones**: subir fotos, videos y artículos.
- **Reportes mensuales**: gráficas de ingresos, gastos, ganancia, servicios más vendidos.
- **Barberos y servicios**: gestionar barberos, servicios, precios y horarios.

## Pagos en línea
- Se habilitará pagos integrados (recomendación de proveedor antes de activarlos; productos físicos pueden requerir Shopify o Stripe). Primero en modo de prueba, luego en vivo.

## Diseño
- Fondo negro profundo, acentos dorados, tipografía serif elegante para títulos + sans moderna. Totalmente adaptado a celular.

## Detalles técnicos
- Lovable Cloud: tablas barbers, services, appointments, products, orders, order_items, transactions (ingresos/gastos), posts, user_roles (admin). RLS + GRANTs.
- Almacenamiento para fotos/videos.
- Rutas separadas: /, /reservar, /tienda, /tienda/$id, /carrito, /galeria, /contacto, /auth, /_authenticated/admin/*.
- Disponibilidad de turnos calculada por horario del barbero y duración del servicio.
- Webhook de pagos en server route para marcar turnos/pedidos como pagados y registrar ingreso.

## Orden
1. Diseño + páginas públicas. 2. Cloud + datos de ejemplo. 3. Reservas. 4. Panel admin. 5. Tienda + pagos.
