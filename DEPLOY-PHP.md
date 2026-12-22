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
'app_url' => '',    // bosh: gjendet vetë (rrënjë, subdomain ose nën-dosje)
'api_base' => '',   // bosh: gjendet vetë
```

Udhëzimet e plota hap pas hapi për cPanel janë në fund të `README.md` ("Udhëzime për profesoreshën").

5. Hap faqen në shfletues.

### Llogaritë fillestare (nga database.sql)

| Roli | Email | Fjalëkalimi |
|------|-------|-------------|
| Admin | admin@uni-pr.edu | demo1234 |
| Profesoreshë | profesoresha@uni-pr.edu | demo1234 |
| Student | jeta.krasniqi@uni-pr.edu | demo1234 |
| Student | armele.thaci@uni-pr.edu | demo1234 |
| Student | gjergj.cuni@uni-pr.edu | demo1234 |

Kodi për regjistrim profesoreshe: `PROF-2026`.

### Roli Admin

Admini ka gjithçka që ka profesori, plus faqen **Admin** (`/admin`):

- shton, riemëron dhe fshin përdorues, u ndryshon rolin (student / profesor / admin) dhe u vendos fjalëkalim të ri
- ndryshon kodin e profesorit dhe domenin e lejuar të email-it (p.sh. `uni-pr.edu`)
- shkarkon kopje rezervë (JSON) të përdoruesve dhe ngjarjeve

Rregulla: sistemi mban gjithmonë të paktën një admin, admini nuk mund ta fshijë apo ta ulë veten, dhe adminët
mund të hyjnë edhe kur domeni i email-it është i kufizuar. Kur fshihet një përdorues, historiku i huazimeve mbetet.
Admin nuk mund të krijohet me regjistrim; vetëm një admin tjetër mund ta japë këtë rol.

**Pas instalimit:** hyr si `admin@uni-pr.edu` dhe ndrysho menjëherë fjalëkalimin e tij dhe kodin e profesorit.

Nëse e ke importuar `database.sql` para se të ekzistonte roli admin, importoje përsëri (ose fshij tabelat më parë),
që të shtohet roli dhe llogaria e adminit.

## Google Sign-In

1. [Google Cloud Console](https://console.cloud.google.com/) → Credentials → OAuth 2.0 Client ID (Web).
2. Authorized JavaScript origins: `https://domain-i-saj.edu`
3. Authorized redirect URI: `https://domain-i-saj.edu/api/auth/google/callback` (në nën-dosje: `https://domain-i-saj.edu/emri-dosjes/api/auth/google/callback`)
4. Vendos `google_client_id` dhe `google_client_secret` në `api/config.php`.

Për të lejuar vetëm email `.edu`:

```sql
UPDATE app_settings SET setting_value = 'uni-pr.edu' WHERE setting_key = 'allowed_email_domain';
```

## Nëse faqja jep 404 te /labtrack

Kontrollo që ekziston `.htaccess` në rrënjë (bashkë me `index.php`) dhe që Apache ka `AllowOverride All`.
