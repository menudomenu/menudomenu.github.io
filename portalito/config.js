/* Configuración de Portalito.
   - supabaseUrl / supabaseKey: los de tu proyecto de Supabase (la clave "publishable" o "anon public",
     NUNCA la secret ni la service_role). Puede ser el mismo proyecto que Menudo: las tablas van con prefijo pt_.
     Si los dejas vacíos, la app funciona en "modo prueba": todo se guarda solo en tu navegador.
   - kofi: tu usuario de Ko-fi (por ejemplo "menudomenu"). Vacío = no se muestra el botón. */
window.PORTALITO_CFG = {
  supabaseUrl: "https://cokiminkczwyzckwymai.supabase.co",
  supabaseKey: "sb_publishable_ppxoNoREH_kTvZ6En7_YqA_Lze-2ACN",
  kofi: "menudomenu"
};
