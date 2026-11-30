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

- Point an `A` record for `tedem.dev` (and `www.tedem.dev`) at that IP.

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

## Checking compression and HTTP/3

From any machine:

```bash
curl -sI -H 'Accept-Encoding: br' https://tedem.dev/ | grep -iE 'content-encoding|alt-svc'
```

It should print `content-encoding: br` and `alt-svc: h3=":443"; ma=86400`. In the browser,
the Network panel's Protocol column shows `h3` from the second page load on (the first one
learns about HTTP/3 from `alt-svc`). If it stays at `h2`, UDP 443 is closed: check the
firewall rule in step 1.

## Cloudflare proxy (optional)

DNS is on Cloudflare with the proxy off (grey cloud): visitors connect straight to the VM.
With the proxy on (orange cloud), they connect to a nearby Cloudflare server, which serves
static files from its cache and forwards the rest. `nginx.conf` is already ready for both:

- Let's Encrypt's renewal check is answered over HTTPS too, so renewals keep working when
  Cloudflare upgrades the check to HTTPS ("Always Use HTTPS").
- For requests from Cloudflare's addresses, the visitor's IP comes from `CF-Connecting-IP`,
  so rate limits, read counts and logs see real visitors, not Cloudflare. Cloudflare
  publishes the ranges at <https://www.cloudflare.com/ips/>; if they ever change, update the
  `set_real_ip_from` lines.

To turn it on, in the Cloudflare dashboard:

1. SSL/TLS → Overview: **Full (strict)**. Not Flexible: Cloudflare would then talk plain
   HTTP to the server, which redirects to HTTPS, and the site loops forever.
2. SSL/TLS → Edge Certificates: **Always Use HTTPS** on.
3. DNS → Records: turn the cloud orange for `tedem.dev` and `www`.

Then check on the VM that renewals still pass, and that the access log shows visitors' own
addresses rather than Cloudflare's (`104.x`, `172.6x.x`, `162.158.x`, ...):

```bash
sudo certbot renew --dry-run
sudo tail -5 /var/log/nginx/access.log
```

To turn it off, turn the clouds grey again; nothing on the server changes.

Logs: `storage/logs/` for the app, `journalctl -u tedem-ssr` for SSR,
`/var/log/nginx/error.log` for nginx.
