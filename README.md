# Barber Turnos

Software para barberías: caja diaria por barbero, agenda de turnos, link de reservas para clientes,
reporte de ventas, comisión del dueño y suscripción mensual (1 mes gratis).

Es una web estática (HTML + CSS + JS, sin build) que usa **Supabase** (cuentas y base de datos) y se publica en **Vercel**.

```
index.html  style.css  app.js     la app
config.js                         URL y clave pública de Supabase  ← se edita una vez
img/                              fotos del salón y logo
supabase/schema.sql               tablas, seguridad y funciones   ← se pega una vez en Supabase
vercel.json                       encabezados de seguridad y caché
```

## Puesta en marcha (unos 15 minutos)

### 1) GitHub (repositorio nuevo)
1. En github.com: **New repository** → nombre `barber-turnos` → Private → Create.
2. En esta carpeta:
   ```bash
   git init
   git add .
   git commit -m "Barber Turnos"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/barber-turnos.git
   git push -u origin main
   ```
   (También sirve arrastrar los archivos desde la web: **Add file → Upload files**.)

### 2) Supabase (reusando tu proyecto)
> ⚠️ El script borra y recrea las tablas `profiles`, `barbers`, `cuts`, `appts` y `payments` del esquema `public`.
> Antes de correrlo mirá **Table Editor**: si la app anterior usa tablas con esos nombres, también se pierden.
> Si querés conservar la app anterior funcionando, creá un proyecto nuevo (el plan gratis permite 2).

1. **SQL Editor → New query**, pegar todo `supabase/schema.sql` → **Run**. Debe terminar sin errores.
2. **Authentication → Providers → Email**: dejá Email activado.
   - Para arrancar más simple, apagá **Confirm email** (así los dueños entran apenas se registran).
     Si lo dejás prendido también funciona: reciben un mail para confirmar.
3. **Authentication → URL Configuration**: en *Site URL* poné la dirección de Vercel (paso 3) y agregala en *Redirect URLs*.
   Sirve para los mails de confirmar cuenta y de "olvidé mi contraseña".
4. **Project Settings → API**: copiá **Project URL** y **anon public key**.
5. Pegalos en `config.js` (`SUPABASE_URL` y `SUPABASE_ANON_KEY`), guardá y subí el cambio (`git commit` + `git push`).
   La anon key es pública por diseño; no copies nunca la `service_role`.

### 3) Vercel (reusando tu proyecto o uno nuevo)
- **Proyecto existente**: *Settings → Git* → *Disconnect* y conectá el repo nuevo `barber-turnos`.
  Ese proyecto pasa a mostrar la app nueva (la app anterior queda en su repo, sin tocar).
- **Proyecto nuevo**: *Add New → Project* → elegí el repo → **Framework Preset: Other**.
- En ambos casos: *Build Command* y *Output Directory* vacíos. No hacen falta variables de entorno.
- Cada `git push` a `main` publica solo.

### 4) Probar
1. Abrí la dirección de Vercel → **Crear cuenta** con tu mail.
2. Entrá, cambiá el nombre de un barbero, registrá un corte, recargá: tiene que seguir ahí.
3. En **Config.** copiá el link de reservas y abrilo en una ventana de incógnito: tiene que dejarte sacar un turno.
   Ese turno aparece en la **Agenda** del dueño (se actualiza solo cada 30 segundos).

## Cómo funciona la suscripción hoy
- Cada cuenta nueva tiene **30 días gratis**. Al vencer, la app se bloquea con el aviso de pago y **la base de datos
  rechaza escrituras nuevas** (también las reservas online). Los datos no se borran.
- El cobro automático con Mercado Pago / PayPal **todavía no está conectado** (necesita funciones del servidor y
  webhooks). Mientras tanto activás cada cuenta a mano desde **Supabase → SQL Editor** (cambiá el email):
  ```sql
  update public.profiles
     set paid_until = greatest(coalesce(paid_until, now()), trial_end, now()) + interval '30 days'
   where id = (select id from auth.users where email = 'dueno@ejemplo.com');

  insert into public.payments (user_id, ts, method, amount)
  select id, (extract(epoch from now()) * 1000)::bigint, 'Mercado Pago', '$ 15.000'
    from auth.users where email = 'dueno@ejemplo.com';
  ```
- En `config.js` poné en `SUPPORT_CONTACT` tu WhatsApp o mail: es lo que ve el dueño cuando intenta pagar.

## Seguridad (resumen)
- Cada dueño solo ve y modifica sus datos (reglas RLS en `schema.sql`).
- Un dueño **no puede cambiarse las fechas de su suscripción**: solo editar nombre, teléfono, dirección, link y logo.
- Los clientes que reservan no tienen cuenta: usan solo dos funciones públicas (`public_shop`, `public_book`).
  Ven los horarios ocupados, **nunca** nombres ni teléfonos de otros clientes. El servidor recalcula precio y duración,
  valida horarios y evita dobles reservas.
- Modo demo ("Probar con datos de ejemplo"): vive solo en el navegador, no toca la base.

## Pendiente / siguientes pasos
1. Cobro automático (Mercado Pago + PayPal) con funciones de Vercel y webhooks que actualicen `paid_until`.
2. Protección anti-spam en las reservas públicas (captcha o límite por teléfono) si empieza a haber abuso.
3. Avisos al dueño por WhatsApp/mail cuando entra un turno nuevo.
4. Dominio propio (Vercel → Settings → Domains).
