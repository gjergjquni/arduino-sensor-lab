import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { execSync } from 'node:child_process'

const root = process.cwd()
const out = join(root, 'deploy-zip')
const site = join(out, 'arduino-sensor-lab')

console.log('Building React (production / PHP mode)...')
execSync('npm run build', {
  stdio: 'inherit',
  cwd: root,
  env: { ...process.env, VITE_BACKEND: 'php', VITE_API_BASE: '/api' },
})

rmSync(out, { recursive: true, force: true })
mkdirSync(site, { recursive: true })

cpSync(join(root, 'dist'), site, { recursive: true })
cpSync(join(root, 'api'), join(site, 'api'), {
  recursive: true,
  filter: (src) => !src.endsWith('config.php'),
})

// Ensure professor gets a ready config template named config.php
cpSync(join(root, 'api', 'config.example.php'), join(site, 'api', 'config.php'))

writeFileSync(
  join(site, 'INSTALLO.md'),
  `# Si e instalon profesoresha (ZIP)

1. Ngarko / nxirr këtë dosje në hosting (public_html ose nën-dosje).
2. Në cPanel → MySQL: krijo databazë + përdorues, jepi të gjitha privilegjet.
3. Në phpMyAdmin → Import → zgjidh \`api/database.sql\` → Go.
4. Hap \`api/config.php\` dhe plotëso:
   - db_host, db_name, db_user, db_pass
   - app_url = adresa e saktë e faqes (pa / në fund), p.sh. https://lab.uni-pr.edu
   - api_base = /api  (ose /emri-dosjes/api nëse nuk është në rrënjë)
5. (Opsionale) Google:
   - Në Google Cloud → OAuth Client
   - Authorized redirect URI: {app_url}{api_base}/auth/google/callback
   - Vendos google_client_id dhe google_client_secret në config.php
6. Hap faqen. Hyr me:
   - admin@uni-pr.edu / demo1234 (Admin: menaxhon përdoruesit, rolet dhe cilësimet)
   - profesoresha@uni-pr.edu / demo1234 (kod profesoreshe: PROF-2026)
   - ose regjistro studentë të rinj
7. E RËNDËSISHME: menjëherë pas instalimit hyr si admin, hap faqen "Admin" dhe
   ndrysho fjalëkalimin e adminit dhe kodin e profesorit.

Kërkesa: PHP 8.1+, MySQL/MariaDB, Apache me mod_rewrite (ose Nginx ekuivalent).
`,
)

const zipName = 'arduino-sensor-lab-php.zip'
const zipPath = join(root, zipName)
if (existsSync(zipPath)) rmSync(zipPath)

try {
  execSync(`tar -a -c -f "${zipPath}" -C "${out}" arduino-sensor-lab`, { stdio: 'inherit' })
  console.log('Created', zipPath)
} catch {
  console.log('ZIP folder ready at', site, '(tar zip failed; zip the folder manually)')
}
