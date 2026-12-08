/* Proyecto Py — configuración pública de la app.
   supabaseUrl / supabaseKey: del proyecto de Supabase (Configuración → API). La clave "anon" es pública: se puede publicar.
   finnhubKey: clave gratis de finnhub.io para precios de acciones en vivo (opcional). */
window.PY_CONFIG = {
  supabaseUrl: "https://gijkojbqenhwaqzsnhzo.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdpamtvamJxZW5od2FxenNuaHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyMzA1NjQsImV4cCI6MjExMDgwNjU2NH0.ovjFm3z-fmULsbqFIkUCBSAfQ7biZP6Usl_SuiXF380",
  googleLogin: true,
  finnhubKey: "",
  /* Datos legales que muestra legal.html (obligatorios antes de cobrar o poner anuncios reales). */
  /* true = hay que crear cuenta para usar la app (después de la bienvenida). Ver explicación en el informe. */
  cuentaObligatoria: true,
  vivo: false,  /* poner true después de pegar supabase/vivo.sql (noticias casi al minuto) */
  legal: { responsable: "", cedula: "", ciudad: "", correo: "", dominio: "" },  /* vacío = sale [NOMBRE COMPLETO], [CÉDULA], [CIUDAD], [CORREO DE CONTACTO], [DOMINIO] */
  /* Anuncios reales: vacío = promos propias de Py en el mismo espacio. Ej.: client "ca-pub-123...", slots {normal:"111", noticias:"222", lateral:"333"} */
  /* Enlaces de afiliado/referido por bróker: "" = web oficial sin comisión. Ej.: hapi: "https://…tu-enlace…",
     o { url: "…", patrocinado: true } si te pagan por aparecer. */
  afiliados: { hapi: "", ibkr: "", etoro: "", binance: "" },
  adsense: { client: "", slots: {} },
  /* Llave pública para notificaciones push (la privada está solo en el bot, como secreto). */
  vapidPublic: "BBdDCstfKqXBp40m7aX2hUeJIxucXlpLkSPPQBatmyhjbHFr1TdREaPV52scPmCEElaobCLtLFOkkwVjCLA2OPM"
};
