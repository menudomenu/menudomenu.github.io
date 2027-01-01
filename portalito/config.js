/* Configuración de Portalito.
   - supabaseUrl / supabaseKey: los de tu proyecto de Supabase (la clave "publishable" o "anon public",
     NUNCA la secret ni la service_role). Puede ser un proyecto que ya uses para otra cosa: las tablas van con prefijo pt_.
     Si los dejas vacíos, la app funciona en "modo prueba": todo se guarda solo en tu navegador.
   - kofi: tu página de donativos: un usuario de Ko-fi ("portalito") o el enlace entero de Ko-fi o Buy Me a Coffee
     ("https://buymeacoffee.com/portalito"). Vacío = no sale el botón «Invítame a un café».
   - titular, contacto, nif: quién está detrás de Portalito, para el aviso legal y la privacidad (legal.html).
     titular = tu nombre y apellidos · contacto = un email donde te puedan escribir · nif = solo si hace falta. */
window.PORTALITO_CFG = {
  supabaseUrl: "https://cokiminkczwyzckwymai.supabase.co",
  supabaseKey: "sb_publishable_ppxoNoREH_kTvZ6En7_YqA_Lze-2ACN",
  kofi: "",
  titular: "",
  contacto: "",
  nif: ""
};
