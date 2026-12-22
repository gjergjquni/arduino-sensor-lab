// Builds arduino-sensor-lab-php.zip: the React site + PHP API, ready for cPanel.
// The same ZIP works at the root of a domain, on a subdomain, or in any subfolder.
import { cpSync, mkdirSync, rmSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { execSync } from 'node:child_process'

const root = process.cwd()
const out = join(root, 'deploy-zip')
const site = join(out, 'arduino-sensor-lab')

console.log('Building React (PHP mode, relative paths)...')
execSync('npm run build', {
  stdio: 'inherit',
  cwd: root,
  // No VITE_API_BASE: the app finds api/ next to itself, in whatever folder it is.
  env: { ...process.env, VITE_BACKEND: 'php', VITE_API_BASE: '', ASL_PHP_ZIP: '1' },
})

rmSync(out, { recursive: true, force: true })
mkdirSync(site, { recursive: true })

cpSync(join(root, 'dist'), site, { recursive: true })
// index.php serves the page and adds <base href> for the folder it is installed in.
renameSync(join(site, 'index.html'), join(site, 'app.html'))
cpSync(join(root, 'deploy', 'index.php'), join(site, 'index.php'))
cpSync(join(root, 'api'), join(site, 'api'), {
  recursive: true,
  filter: (src) => !src.endsWith('config.php') && !src.endsWith('router.php'),
})
// A config.php to fill in (only the database lines are needed).
cpSync(join(root, 'api', 'config.example.php'), join(site, 'api', 'config.php'))

writeFileSync(
  join(site, 'INSTALLO.md'),
  `# Instalimi / Installation

Udhëzimet e plota: README.md në GitHub, seksioni "Udhëzime për profesoreshën".
Full guide: README.md on GitHub, section "Guide for the professor".
https://github.com/gjergjquni/arduino-sensor-lab#-shqip-instalimi-në-uebfaqen-tuaj

1. cPanel → File Manager → public_html → Upload ZIP → Extract
   (folder: public_html/arduino-sensor-lab → https://SITE/arduino-sensor-lab).
   Subdomain: cPanel → Domains → Document Root = public_html/arduino-sensor-lab.
2. cPanel → MySQL Database Wizard: database + user + ALL PRIVILEGES.
3. phpMyAdmin → database → Import → api/database.sql → Go (Import).
4. api/config.php → db_name, db_user, db_pass (the full names cPanel shows, e.g. cpuser_labtrack).
5. Open the site → admin@uni-pr.edu / demo1234 → Admin → change the passwords and PROF-2026.

Requirements / Kërkesat: PHP 8.1+ (pdo_mysql), MySQL/MariaDB, Apache/LiteSpeed with mod_rewrite.
`,
)

const zipName = 'arduino-sensor-lab-php.zip'
const zipPath = join(root, zipName)
if (existsSync(zipPath)) rmSync(zipPath)

const tries = [
  `zip -qr "${zipPath}" arduino-sensor-lab`, // Linux / macOS
  `tar -a -c -f "${zipPath}" arduino-sensor-lab`, // Windows 10+
]
let made = false
for (const cmd of tries) {
  try {
    execSync(cmd, { stdio: 'ignore', cwd: out })
    made = existsSync(zipPath)
    if (made) break
  } catch {
    /* try the next one */
  }
}
console.log(made ? `Created ${zipName}` : `ZIP folder ready at ${site} (zip it by hand)`)
