PCM FRUITS - APLICACIO DE FITXATGE
=================================

CONTINGUT
- index.html: aplicacio
- style.css: disseny
- app.js: connexio amb Supabase
- supabase-setup.sql: crea la base de dades i la funcio de fitxatge
- assets/logo-pcm.png: logotip

PASSOS
1. Crea un projecte a https://supabase.com
2. Ves a SQL Editor i executa tot el contingut de supabase-setup.sql
3. A Supabase, ves a Project Settings > API.
4. Copia Project URL i anon/public key.
5. Obre app.js i substitueix:
   POSA_AQUI_LA_TEVA_SUPABASE_URL
   POSA_AQUI_LA_TEVA_ANON_KEY
6. A Supabase > Authentication > Users, crea un usuari administrador.
7. A Supabase > Table Editor > empleats, afegeix els treballadors amb nom i codi.
8. Puja tots els fitxers a GitHub.
9. Publica el repositori amb GitHub Pages, Cloudflare Pages o Vercel.

IMPORTANT
- No posis mai la service_role key a app.js.
- Els codis de treballador han de ser unics.
- La data i l'hora les genera Supabase.
- La web impedeix dues entrades o dues sortides consecutives del mateix treballador.
