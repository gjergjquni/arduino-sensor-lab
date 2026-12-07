# LabTrack — instalimi PHP + MySQL (për profesoreshën)

Aplikacioni është **React (frontend) + PHP API + MySQL**.

## Çfarë duhet në server

- PHP **8.1+** (extensions: `pdo_mysql`, `json`, `curl` për Google)
- MySQL ose MariaDB
- Apache me `mod_rewrite` (shumica e cPanel)

## Hapat

1. Nxirr ZIP-in në `public_html` (ose në një nën-dosje).
2. Krijo databazë MySQL + user në cPanel.
3. Importo `api/database.sql` në phpMyAdmin.
4. Hap `api/config.php` dhe vendos:

```php
'db_host' => 'localhost',
'db_name' => 'emri_databazes',
'db_user' => 'emri_userit',
'db_pass' => 'fjalekalimi',
'app_url' => 'https://domain-i-saj.edu',   // pa / në fund
'api_base' => '/api',                      // ose '/emri-dosjes/api'
```

5. Hap faqen në shfletues.

### Llogaritë fillestare (nga database.sql)

| Roli | Email | Fjalëkalimi |
|------|-------|-------------|
| Profesoreshë | profesoresha@uni-pr.edu | demo1234 |
| Student | jeta.krasniqi@uni-pr.edu | demo1234 |
| Student | armele.thaci@uni-pr.edu | demo1234 |
| Student | gjergj.cuni@uni-pr.edu | demo1234 |

Kodi për regjistrim profesoreshe: `PROF-2026` (ndryshohet në tabelën `app_settings`).

## Google Sign-In

1. [Google Cloud Console](https://console.cloud.google.com/) → Credentials → OAuth 2.0 Client ID (Web).
2. Authorized JavaScript origins: `https://domain-i-saj.edu`
3. Authorized redirect URI: `https://domain-i-saj.edu/api/auth/google/callback`
4. Vendos `google_client_id` dhe `google_client_secret` në `api/config.php`.

Për të lejuar vetëm email `.edu`:

```sql
UPDATE app_settings SET setting_value = 'uni-pr.edu' WHERE setting_key = 'allowed_email_domain';
```

## Nëse faqja jep 404 te /labtrack

Kontrollo që ekziston `.htaccess` në rrënjë (bashkë me `index.html`) dhe që Apache ka `AllowOverride All`.
