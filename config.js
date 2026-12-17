// Configuración pública de Barber Turnos.
// Estos dos datos se copian desde Supabase > Project Settings > API.
// La "anon key" es pública por diseño: la seguridad real la dan las reglas (RLS) de schema.sql.
window.BT_CONFIG = {
  SUPABASE_URL: 'https://TU-PROYECTO.supabase.co',
  SUPABASE_ANON_KEY: 'PEGAR_AQUI_LA_ANON_KEY',

  // Texto que ve el dueño cuando intenta pagar y el cobro automático todavía no está conectado
  // (ej: 'WhatsApp +54 9 11 5555 0000'). Mientras tanto activás cuentas a mano (ver README).
  SUPPORT_CONTACT: '',

  // Solo para pruebas: true muestra el botón "Simular pago aprobado" (NO dejar en true en producción).
  DEMO_PAYMENTS: false
};
