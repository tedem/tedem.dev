# Deploying tedem.dev

The site runs on a Google Cloud VM (Debian 13) with nginx, PHP 8.6-FPM, PostgreSQL and
Node.js for the asset build and server-side rendering. HTTPS comes from Let's Encrypt.

New versions go out from GitHub: push to `main`, then run `php artisan deploy:update` on
the server (see [Updating](#updating)). It:

1. fetches `main` from GitHub (the site stays up if this fails),
2. puts the site into maintenance mode (a static page, `resources/views/maintenance.blade.php`),
3. checks out the new commit,
4. runs `composer install`, `npm ci`, migrations, the client and SSR builds and `optimize`,
5. restarts the SSR server and brings the site back up.

If a step after 2 fails, the site stays in maintenance mode instead of serving half-updated
code. Fix the cause and run the command again; `php artisan up` brings the site back as it is.

Tests are not run on the server: the pre-push hook runs them on your machine before `main`
reaches GitHub.

Files in this folder:

| File                      | Goes to                                    |
| ------------------------- | ------------------------------------------ |
| `nginx.conf`              | `/etc/nginx/sites-available/tedem.dev`     |
| `php-fpm.conf`            | `/etc/php/8.6/fpm/pool.d/tedem.conf`       |
| `tedem-ssr.service`       | `/etc/systemd/system/tedem-ssr.service`    |
| `.env.production.example` | `/var/www/tedem.dev/.env` (then filled in) |

## First-time setup

Commands below run on the VM as your own sudo user unless the step says `deploy`.

### 1. Google Cloud and DNS

- Give the VM a static external IP (VPC network → IP addresses → Reserve).
- Allow HTTP and HTTPS traffic on the VM (Edit → Firewalls → both boxes).
- Open UDP 443 as well, for HTTP/3. The HTTPS box only opens TCP. In Cloud Shell:

  ```bash
  gcloud compute firewall-rules create allow-https-udp --network=default \
    --allow=udp:443 --target-tags=https-server --source-ranges=0.0.0.0/0
  ```

  Without it the site still works over HTTP/2; browsers just never switch to HTTP/3.

- Point an `A` record for `tedem.dev` (and `www.tedem.dev`) at that IP. DNS is on Cloudflare:
  keep the records unproxied (grey cloud) until the site is up, then follow
  [Cloudflare](#cloudflare).

### 2. Swap

Each deploy runs `npm ci` and two Vite builds (about 1 GB at peak) next to PHP-FPM,
PostgreSQL and the SSR server, and Google's Debian images come without swap. An e2-medium
(4 GB) gets by without it, but a little swap keeps an unusual peak from ending in the
kernel killing PostgreSQL or the build. Low swappiness keeps it for emergencies only.
On an e2-micro or e2-small, swap is required.

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swappiness.conf && sudo sysctl --system
```

`free -h` shows it.

### 3. Packages

```bash
sudo apt update
sudo apt install -y ca-certificates curl git unzip nginx libnginx-mod-http-brotli-filter postgresql certbot

# PHP 8.6 (Debian 13 ships 8.4) from the sury.org repository.
sudo curl -fsSLo /usr/share/keyrings/deb.sury.org-php.gpg https://packages.sury.org/php/apt.gpg
echo "deb [signed-by=/usr/share/keyrings/deb.sury.org-php.gpg] https://packages.sury.org/php/ trixie main" \
  | sudo tee /etc/apt/sources.list.d/php.list
sudo apt update
sudo apt install -y php8.6-fpm php8.6-cli php8.6-pgsql php8.6-mbstring php8.6-xml \
  php8.6-curl php8.6-zip php8.6-intl php8.6-bcmath

# Composer, checked against its published signature.
curl -fsSL https://getcomposer.org/installer -o /tmp/composer-setup.php
php -r "exit(hash_file('sha384', '/tmp/composer-setup.php') === trim(file_get_contents('https://composer.github.io/installer.sig')) ? 0 : 1);" \
  && sudo php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer
rm /tmp/composer-setup.php

# Node.js 24 LTS (Vite+ needs 22.18+ or 24.11+).
curl -fsSL https://deb.nodesource.com/setup_24.x -o /tmp/nodesource_setup.sh
sudo bash /tmp/nodesource_setup.sh && sudo apt install -y nodejs
rm /tmp/nodesource_setup.sh
```

Debian 13's `postgresql` is PostgreSQL 17. It listens on localhost only, which is all the
app needs: it connects over `127.0.0.1` with Laravel's `pgsql` driver.

### 4. Database

```bash
DB_PASSWORD="$(openssl rand -hex 24)"; echo "$DB_PASSWORD"   # keep it for .env
sudo -u postgres psql -v ON_ERROR_STOP=1 \
  -c "CREATE ROLE tedem LOGIN PASSWORD '$DB_PASSWORD';" \
  -c "CREATE DATABASE tedem OWNER tedem ENCODING 'UTF8' TEMPLATE template0;"
```

The `tedem` role owns its database and nothing else: it can create the app's tables but
has no rights on other databases. Check the login the way the app makes it:

```bash
PGPASSWORD="$DB_PASSWORD" psql -h 127.0.0.1 -U tedem -d tedem -c 'select version();'
```

Backups: `pg_dump -Fc` as `postgres`, for example
`sudo -u postgres pg_dump -Fc tedem > tedem-$(date +%F).dump` (restore with `pg_restore`).

### 5. The deploy user and the code

```bash
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG www-data deploy
sudo install -d -o deploy -g www-data -m 750 /var/www/tedem.dev
```

As `deploy` (`sudo -iu deploy`), give the server read access to the repository with a
deploy key:

```bash
ssh-keygen -t ed25519 -C "tedem.dev server" -f ~/.ssh/github -N ""
printf 'Host github.com\n  IdentityFile ~/.ssh/github\n  IdentitiesOnly yes\n' >> ~/.ssh/config
cat ~/.ssh/github.pub
```

Add that public key on GitHub: repository → Settings → Deploy keys → Add deploy key
(leave "Allow write access" off). Then, still as `deploy`:

```bash
git clone git@github.com:tedem/tedem.dev.git /var/www/tedem.dev   # accept GitHub's host key
cd /var/www/tedem.dev
cp deploy/.env.production.example .env
nano .env                                                       # DB_PASSWORD from step 4
composer install --no-dev --optimize-autoloader                 # Artisan needs vendor/ to start
php artisan deploy:install
```

Check GitHub's host key fingerprint against
[GitHub's published fingerprints](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)
when `git clone` asks.

### 6. PHP-FPM, SSR, HTTPS and nginx

Back as your own sudo user (`exit` the `deploy` shell): `deploy` has no sudo rights. Your
user cannot enter `/var/www/tedem.dev` (it is `deploy`'s, mode 750), so the files are
copied by full path, which `sudo` can read.

```bash
sudo cp /var/www/tedem.dev/deploy/php-fpm.conf /etc/php/8.6/fpm/pool.d/tedem.conf
sudo systemctl reload php8.6-fpm

sudo cp /var/www/tedem.dev/deploy/tedem-ssr.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now tedem-ssr

# The default nginx site still serves /var/www/html on port 80, which certbot needs here.
sudo certbot certonly --webroot -w /var/www/html -d tedem.dev -d www.tedem.dev \
  --deploy-hook "systemctl reload nginx"

sudo cp /var/www/tedem.dev/deploy/nginx.conf /etc/nginx/sites-available/tedem.dev
sudo ln -s /etc/nginx/sites-available/tedem.dev /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Certificates renew on their own (certbot's systemd timer); `sudo certbot renew --dry-run`
checks it. Without a `www` DNS record, drop `-d www.tedem.dev` and the `www` server block.

The site is now live. Sign-up is closed (`REGISTRATION_ENABLED=false` in `.env`), so create
your admin account (as `deploy`, in `/var/www/tedem.dev`) with `php artisan admin:create`,
which asks for a name, email and password, then sign in at `/admin/login`. The account's
email address counts as verified, since mail only goes to the log until it is set up.

To open sign-up for a while, set `REGISTRATION_ENABLED=true` and run `php artisan optimize`
(the config is cached); set it back the same way. `php artisan admin:grant you@example.com`
gives a registered account admin rights (and verifies its email address).

## Updating

After pushing to `main`, on the server (as `deploy`, in `/var/www/tedem.dev`):

```bash
php artisan deploy:update
```

Or in one go from your own machine (`your-user` is your sudo account on the VM):

```bash
ssh your-user@tedem.dev 'sudo -iu deploy sh -c "cd /var/www/tedem.dev && php artisan deploy:update"'
```

`--branch=name` deploys another branch.

`deploy:update` only changes the code. When a file in `deploy/` changes, copy it to where
it goes (the table at the top) as your own sudo user, then test and reload, for nginx:

```bash
sudo cp /var/www/tedem.dev/deploy/nginx.conf /etc/nginx/sites-available/tedem.dev
sudo nginx -t && sudo systemctl reload nginx
```

`nginx -t` catches a broken file before the running site sees it; on an error nothing changes.

Posts' share images (the picture in link previews) are drawn on first request with Node
(`resources/og/post-image.mjs`) and kept in `storage/app/og/`, one per version of a post. They
need nothing set up; deleting the folder just has them drawn again.

## GitHub repositories

The projects page (`/projects`) and the home page list the public repositories of the
GitHub account in `GITHUB_USERNAME` (`tedem` by default), read from GitHub's API by the
server (`app/Support/GitHubRepositories.php`). Visitors' browsers never talk to GitHub.

The list is cached: for an hour it is served as is, after that it is still served while a
new copy is fetched once the response has gone out, so visitors do not wait on GitHub. If
GitHub cannot be reached, the last list it returned is shown and a warning goes to
`storage/logs/laravel.log`. Every `deploy:update` clears the cache, so the list is fetched
again on the first visit after a deploy.

### Token

A token is optional. Without one GitHub allows 60 requests an hour from the server's IP
address, which the cache keeps well clear of. Add one if the log shows
`GitHub repositories could not be fetched.` with a rate limit error, or to be safe:

1. On GitHub, open **Settings → Developer settings → Personal access tokens →
   Fine-grained tokens** and choose **Generate new token**.
2. Name it after its use (for example `tedem.dev projects page`) and pick an expiration;
   note the date, the list stops updating when it passes (see below).
3. Under **Repository access** choose **Public repositories**. Add no permissions: reading
   public repositories needs none, so the token can do nothing else even if it leaks.
4. Generate it and copy it (it starts with `github_pat_`); GitHub shows it only once.

On the server (as `deploy`, in `/var/www/tedem.dev`), put it in `.env`:

```dotenv
GITHUB_TOKEN=github_pat_...
```

Then cache the config again (the site reads the cached copy, not `.env`) and drop the cached
list, so the next visit fetches it with the token:

```bash
php artisan optimize
php artisan cache:forget github.repositories
```

`.env` is not in git, so the token stays on the server; keep it out of commits and chats.

When the token expires or is revoked, GitHub turns down every request made with it, even
for public data: the page keeps showing the last list it fetched and the log gets the
warning above on every refresh. Generate a new token and repeat the steps, or empty
`GITHUB_TOKEN=` to go back to requests without one.

To list another account's repositories, set `GITHUB_USERNAME` and run the same two commands.
Forks, archived repositories and the profile repository (the one named after the account)
are never listed.

## Checking compression and HTTP/3

From any machine:

```bash
curl -sI -H 'Accept-Encoding: br' https://tedem.dev/ | grep -iE 'content-encoding|alt-svc'
```

It should print `content-encoding: br` and `alt-svc: h3=":443"; ma=86400`. In the browser,
the Network panel's Protocol column shows `h3` from the second page load on (the first one
learns about HTTP/3 from `alt-svc`). If it stays at `h2`, UDP 443 is closed: check the
firewall rule in step 1.

## Cloudflare

DNS is on Cloudflare with the proxy on (orange cloud): visitors connect to a nearby
Cloudflare server, which serves static files and share images from its cache and forwards
the rest to the VM. `nginx.conf` works with the proxy on or off:

- Let's Encrypt's renewal check is answered over HTTP and HTTPS, so renewals pass however
  Cloudflare forwards it.
- For requests from Cloudflare's addresses, the visitor's IP comes from `CF-Connecting-IP`,
  so rate limits, read counts and logs see real visitors, not Cloudflare. Cloudflare
  publishes the ranges at <https://www.cloudflare.com/ips/>; if they ever change, update the
  `set_real_ip_from` lines.

### Dashboard settings

Each of these matters; a new zone starts with some of them wrong. Paths are as of
November 2026; if one has moved, Cloudflare's docs name the current place.

| Where                                           | Setting                   | Value             | Why                                                                                                                                          |
| ----------------------------------------------- | ------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| SSL/TLS → Overview                              | Encryption mode           | **Full (strict)** | Encrypted to the VM and its certificate checked. The default "Automatic" may pick less; Flexible talks plain HTTP and loops on the redirect. |
| SSL/TLS → Edge Certificates                     | Always Use HTTPS          | **On**            | Cloudflare redirects `http://` itself, without a trip to the VM.                                                                             |
| Security → Settings (filter: Client-side abuse) | Email Address Obfuscation | **Off**           | On by default. Rewrites `mailto:` links in the HTML and adds a script, which no longer matches what React rendered.                          |
| Security → Settings (filter: Bot traffic)       | Bot Fight Mode            | **Off**           | Challenges link-preview bots (X, LinkedIn, WhatsApp), so shared posts lose their image.                                                      |
| Speed → Settings → Content Optimization         | Rocket Loader             | **Off**           | Reorders scripts and breaks React/Inertia.                                                                                                   |
| Speed → Settings → Protocol Optimization        | HTTP/3                    | **On**            | One round trip less to connect.                                                                                                              |
| DNS → Records                                   | `tedem.dev` and `www` (A) | **Proxied**       | The orange cloud.                                                                                                                            |

Direct links (pick the account and zone when asked):
<https://dash.cloudflare.com/?to=/:account/:zone/ssl-tls>,
<https://dash.cloudflare.com/?to=/:account/:zone/ssl-tls/edge-certificates>,
<https://dash.cloudflare.com/?to=/:account/:zone/security/settings>,
<https://dash.cloudflare.com/?to=/:account/:zone/speed/optimization>.

On a new server, keep the clouds grey until step 6 is done and the site answers over
HTTPS, then go through the table.

### Leave these off

Not in the table because they start off, but turning one on breaks something:

- **Cache Everything** (a cache rule for HTML): pages carry the session and CSRF cookies, so
  one visitor's page, session and token would be handed to others. Cloudflare already caches
  what should be cached (`/build/`, share images); pages stay `DYNAMIC`.
- **Web Analytics** (or Browser Insights) and **Bot Fight Mode**: they add a script or a
  cookie to every page. The privacy policy says there are no analytics and lists every
  cookie, and it would no longer be true.
- **HSTS** (SSL/TLS → Edge Certificates): the app already sends the header
  (`AddSecurityHeaders`); both together send it twice.

The privacy policy (`resources/js/i18n/legal/`, Turkish and English) names Cloudflare and
what it does for the site. If Cloudflare starts doing more (a setting above, a new
feature), update both languages and their `updated` date.

### Checking it

From any machine:

```bash
curl -sI https://tedem.dev/ | grep -iE '^server|cf-ray|content-encoding'
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://tedem.dev/
curl -s https://tedem.dev/ | grep -cE 'email-protection|rocket-loader'
curl -sI https://tedem.dev/admin/login | head -1
```

- `server: cloudflare` and a `cf-ray` header: the proxy is on.
- `301 https://tedem.dev/`: the redirect works (Cloudflare answers it, so a `curl -s`
  of it shows no "nginx" at the bottom).
- `0`: no email obfuscation or Rocket Loader in the page.
- `HTTP/2 200` for the login page: the page with the largest headers gets through nginx.

Share images are cached at Cloudflare: request one twice and the second answer says
`cf-cache-status: HIT`.

```bash
curl -sI https://tedem.dev/og/posts/EFRGPX.png | grep -iE 'cf-cache-status|set-cookie'
```

On the VM, renewals should still pass, and the access log should show visitors' own
addresses rather than Cloudflare's (`104.x`, `172.6x.x`, `162.158.x`, ...):

```bash
sudo certbot renew --dry-run
sudo tail -5 /var/log/nginx/access.log
```

### Turning the proxy off

Turn both clouds grey; nothing on the server changes, and the dashboard settings above
only apply to proxied traffic, so they can stay as they are. Keep the UDP 443 firewall rule
from step 1: without Cloudflare, HTTP/3 comes from nginx itself.

Logs: `storage/logs/` for the app, `journalctl -u tedem-ssr` for SSR,
`/var/log/nginx/error.log` for nginx.
