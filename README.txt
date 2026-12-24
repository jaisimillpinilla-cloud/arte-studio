ARTE STUDIO — versión con catálogo premium y formulario Resend

Contenido:
- index.html: catálogo de servicios en USD, opciones de contratar paquete o solicitar cotización, formulario de contacto.
- api/contact.js: función de Vercel que envía solicitudes mediante Resend.

Publicación:
1. En Vercel, conserva la variable RESEND_API_KEY en Production.
2. Sube la carpeta completa (no solo index.html), conservando api/contact.js.
3. Despliega y prueba el formulario.

Importante sobre pagos:
Los botones no cobran todavía. “Contratar paquete” envía una solicitud de contratación y el equipo confirma el alcance y comparte un enlace/factura de pago. Integra PayPal después de tener una cuenta comercial y credenciales habilitadas. Nunca coloques claves secretas en index.html.

Precios:
Los importes son precios iniciales propuestos en USD y deben ajustarse al alcance, funcionalidades, entregables y condiciones de cada proyecto.
