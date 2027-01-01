# Deploying tedem.dev

This guide takes tedem.dev from an empty cloud server to a live site, and keeps it running
afterward. It covers two starting points:

- **A server of its own**: a new VM with nothing on it. Do [Part 1](#part-1-the-server),
  then [Part 2](#part-2-the-site).
- **Next to another site**: a VM that already runs a site set up the same way (settiny.com's
  guide, for example). Part 1 is done; [check the server](#16-checking-a-server-that-already-runs-a-site),
  then do Part 2. tedem.dev keeps to its own folder, database, PHP-FPM pool, SSR port, and
  service, and changes nothing of the other site's.

Part 1 is everything a server needs once, whatever runs on it; Part 2 is everything one site
needs, and is the same in both cases. The site starts empty: Posts, comments, and statuses are
written again in the admin area, or come from a backup ([Backups](#backups)).

## Contents

- [Overview](#overview)
- [Before you start](#before-you-start)
- [Part 1: the server](#part-1-the-server)
- [Part 2: the site](#part-2-the-site)
- [Part 3: going live](#part-3-going-live)
- [Updating](#updating)
- [Operations](#operations)
- [Troubleshooting](#troubleshooting)
- [Removing the site](#removing-the-site)

## Overview

### The stack

| Layer       | What                                                                    |
| ----------- | ----------------------------------------------------------------------- |
| Server      | Google Cloud Compute Engine VM, Debian 13 (trixie)                      |
| Edge        | Cloudflare proxy: DNS, TLS to visitors, HTTP/3, caching of static files |
| Web server  | nginx with Brotli and HTTP/3, TLS certificate from Let's Encrypt        |
| Application | Laravel 13 on PHP 8.6-FPM                                               |
| Rendering   | Inertia server-side rendering on Node.js 24                             |
| Database    | PostgreSQL 17, on the same server, localhost only                       |
| Jobs        | none: Queued jobs run in the request (`QUEUE_CONNECTION=sync`)          |
| Code        | GitHub (`tedem/tedem.dev`), read-only deploy key                        |

A request goes:

```text
visitor ──HTTP/3──▶ Cloudflare ──HTTPS──▶ nginx ─┬─▶ public/build (files)
                                                  └─▶ PHP-FPM (tedem pool) ──▶ PostgreSQL
                                                         ├─▶ SSR server (127.0.0.1:13714)
                                                         └─▶ node (share images, first request)
```

Cloudflare is the first plan, not a requirement: nginx compresses with Brotli and speaks
HTTP/3 itself, so with the proxy turned off visitors reach the VM directly and lose nothing
but Cloudflare's cache ([Turning the proxy off](#turning-the-proxy-off)).

There is no queue worker and no scheduler: The one daily job, deleting what is out of date, runs
after the first request of the day (`app/Support/DailyCleanup.php`). Mail goes out
through Resend over SMTP, while the request runs or right after its answer
([Contact form and WhatsApp](#contact-form-and-whatsapp) lists what is sent).

### What the site owns on the server

Everything tedem.dev needs has its own name, so it can share a server without touching what
another site has:

| What        | tedem.dev                                                      |
| ----------- | -------------------------------------------------------------- |
| Code        | `/var/www/tedem.dev`, its `.env` and `storage/`                |
| Database    | database and role `tedem`                                      |
| PHP         | PHP-FPM pool `tedem`, socket `/run/php/php8.6-fpm-tedem.sock`  |
| SSR         | `127.0.0.1:13714`                                              |
| Services    | `tedem-ssr`                                                    |
| GitHub      | deploy key `~/.ssh/github-tedem`, SSH host name `github-tedem` |
| Certificate | `/etc/letsencrypt/live/tedem.dev/`                             |
| nginx       | `/etc/nginx/sites-available/tedem.dev`                         |

### Sites on one server

Sites that share a server each take their own SSR port and names. Inertia's default port,
13714, is the first site's; each one after it takes the next:

| Site        | SSR port | Pool, database, services prefix |
| ----------- | -------- | ------------------------------- |
| tedem.dev   | 13714    | `tedem`                         |
| settiny.com | 13715    | `settiny`                       |
| next site   | 13716    | its own short name              |

tedem.dev keeps Inertia's default, so its port is set in one place, `config/inertia.php`
(`ssr.url`).

### Files in this folder

| File                      | Goes to                                    |
| ------------------------- | ------------------------------------------ |
| `nginx.conf`              | `/etc/nginx/sites-available/tedem.dev`     |
| `php-fpm.conf`            | `/etc/php/8.6/fpm/pool.d/tedem.conf`       |
| `tedem-ssr.service`       | `/etc/systemd/system/tedem-ssr.service`    |
| `.env.production.example` | `/var/www/tedem.dev/.env` (then filled in) |

Each file starts with a comment on what it does and where it goes.

### Releases

New versions go out from GitHub: Push to `main`, then run `php artisan deploy:update` on the
server ([Updating](#updating)). Tests aren't run on the server: The pre-push hook runs them
on your machine before `main` reaches GitHub, and builds the assets once, so a build that fails
does so there and not while the site is down.

## Before you start

Have these at hand:

- **Google Cloud**: a project with Compute Engine enabled, and the rights to create VMs and
  firewall rules; next to another site, SSH access to that VM with a sudo account
- **Cloudflare**: access to the `tedem.dev` zone (DNS and settings)
- **GitHub**: admin rights on `tedem/tedem.dev`, to add a deploy key
- **Optional**: a GitHub token for the projects page ([Token](#token)); without one the site works, but without the contribution calendar.
- **Your machine**: an SSH key and `scp`

Conventions in this guide:

- Commands run on the VM as **your own sudo user**, unless the step says **as `deploy`**
  (`sudo -iu deploy` opens its shell; `exit` leaves it). `deploy` has no sudo rights.
- `SERVER_IP` is the VM's static IP; `your-user` is your sudo account on it.
- A command that prints a secret (a password, a key) prints it once: Keep it in your
  password manager, never in a chat or a commit.

## Part 1: the server

Once per server. **Next to another site, skip to
[1.6](#16-checking-a-server-that-already-runs-a-site).**

### 1.1 Create the VM

Google Cloud → **Compute Engine → VM instances → Create instance**:

| Setting          | Value                                              | Why                                                                                                    |
| ---------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Region**       | a `europe-west` region (near most visitors)        | Latency to the origin; Cloudflare covers the rest.                                                     |
| **Machine type** | **e2-medium** (2 vCPU, 4 GB) or larger             | A deploy runs `npm ci` and two Vite builds (about 1 GB at peak) beside PHP-FPM, PostgreSQL, and SSR.   |
| **Boot disk**    | **Debian 13 (trixie)**, balanced, 20 GB+           | The site itself needs a few GB (`node_modules`, builds, logs); the rest leaves room for a second site. |
| **Firewall**     | **Allow HTTP traffic** and **Allow HTTPS traffic** | Opens TCP 80 and 443. SSH (22) is open by default. UDP 443 for HTTP/3 comes next.                      |

Two sites on one server need 4 GB at least; a third, 8 GB (e2-standard-2).

The HTTPS box opens TCP only. HTTP/3 runs over UDP, which nginx needs when the Cloudflare proxy
is off ([Turning the proxy off](#turning-the-proxy-off)); open it once per server, in Cloud Shell:

```bash
gcloud compute firewall-rules create allow-https-udp --network=default \
  --allow=udp:443 --target-tags=https-server --source-ranges=0.0.0.0/0
```

Behind the proxy nothing reaches it; it stays open so plan B needs no change on the server.

### 1.2 Static IP

**VPC network → IP addresses → Reserve external static IP address**, attached to the VM. An
ephemeral IP changes when the VM stops, and the DNS records would point nowhere.

Don't change DNS yet: tedem.dev moves here at [the switch](#33-the-switch).

### 1.3 First login and updates

Connect (**Compute Engine → SSH**, or `ssh your-user@SERVER_IP` with your key in the project's
metadata), then bring the system up to date and let it install security updates on its own:

```bash
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades     # answer "Yes"
timedatectl                                         # Time zone: Etc/UTC (the app sets its own: Europe/Istanbul)
```

Debian's security updates then install every day; `sudo reboot` after a kernel update
(`/var/run/reboot-required` exists then). The services below start again on their own.

### 1.4 Swap

Google's Debian images come without swap. A little keeps an unusual peak (a build beside a
busy hour) from ending in the kernel killing PostgreSQL or the build; low swappiness keeps it
for emergencies only:

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swappiness.conf && sudo sysctl --system
free -h                                             # Swap: 2.0Gi
```

### 1.5 Packages and the deploy user

```bash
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

# The user the code, PHP-FPM, and SSR run as. In www-data, so nginx can read public files.
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG www-data deploy

# Debian's welcome page: Every site brings its own server block.
sudo rm /etc/nginx/sites-enabled/default
```

In its place goes a default site that belongs to no site. It closes the connection for names
no site serves, so the server never shows one site under another's or a stranger's name. It
also holds `reuseport` for HTTP/3: QUIC needs it for nginx's workers to share UDP 443, and it
may appear only once per address and port on the whole server, so no site's own file carries
it. The self-signed certificate (Debian's `ssl-cert` package) is there only because an HTTPS
listener needs one:

```bash
sudo apt install -y ssl-cert
sudo tee /etc/nginx/sites-available/00-default >/dev/null <<'NGINX'
# Default site: Names no site serves get their connection closed. Holds the server's one
# `reuseport` for HTTP/3; sites' own files listen on 443 quic without it.
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    listen 443 ssl default_server;
    listen [::]:443 ssl default_server;
    listen 443 quic reuseport default_server;
    listen [::]:443 quic reuseport default_server;
    server_name _;

    ssl_certificate /etc/ssl/certs/ssl-cert-snakeoil.pem;
    ssl_certificate_key /etc/ssl/private/ssl-cert-snakeoil.key;

    # Let's Encrypt's file check for a name whose site isn't set up yet.
    location ^~ /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    location / {
        return 444;
    }
}
NGINX
sudo ln -s /etc/nginx/sites-available/00-default /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Debian 13's `postgresql` is PostgreSQL 17. It listens on localhost only, which is all the
sites need, and brings `pg_dump` for backups. Node.js also draws the posts' share images at
run time, not only at build time. The Let's Encrypt check needs `/var/www/html` to exist (it
does: nginx's package makes it), and each site's nginx file answers it from there.

The server is ready. Continue with [Part 2](#part-2-the-site).

### 1.6 Checking a server that already runs a site

Next to another site, check that its setup left what tedem.dev needs. Each line should print
what its comment says:

```bash
cat /etc/debian_version                             # 13.x
free -h                                             # Mem: 3.8Gi or more, Swap: 2.0Gi
php -v | head -1                                    # PHP 8.6
php -m | grep -ciE '^(pdo_pgsql|intl|zip|bcmath|mbstring)$'   # 5
node -v                                             # v24
composer --version                                  # Composer 2
psql --version                                      # 17
id deploy                                           # ... groups=...,33(www-data)
ss -ltn | grep -E ':1371[0-9]'                      # port 13714 isn't in the list
ls /etc/nginx/sites-enabled/                        # no "default"
grep -Rl 'quic reuseport' /etc/nginx/sites-enabled/ # exactly one file (-R: the entries are links)
```

In Cloud Shell, `gcloud compute firewall-rules list` should list a rule allowing `udp:443`.

What is missing:

- **Less than 4 GB**: Stop the VM, change **Machine type** under **Edit**, and start it again (the static IP stays).
- **No swap**: [1.4](#14-swap)
- **A PHP extension**, for example:
  `sudo apt install -y php8.6-intl && sudo systemctl reload php8.6-fpm`
- **No `deploy` user**: the two `deploy` lines of [1.5](#15-packages-and-the-deploy-user)
- **No file with `quic reuseport`**: the default site of [1.5](#15-packages-and-the-deploy-user).
  When another site's own file has it (an older setup), leave it there and add no second
  one: `nginx -t` would refuse it.
- **No UDP 443 rule**: the `gcloud` command of [1.1](#11-create-the-vm)
- **13714 taken**: Another site already uses Inertia's default port. Give tedem.dev the next
  free one in `config/inertia.php` (`ssr.url`) and in `vite.config.ts`
  (`port` under `ssr`; `host` stays `127.0.0.1`), and update the tables above, before Part 2.

Deploy one site at a time: Two builds at once can run the server out of memory.

## Part 2: the site

Once per site, the same on a new server and next to another site.

### 2.1 Database

```bash
DB_PASSWORD="$(openssl rand -hex 24)"; echo "$DB_PASSWORD"   # keep it for .env
sudo -u postgres psql -v ON_ERROR_STOP=1 \
  -c "CREATE ROLE tedem LOGIN PASSWORD '$DB_PASSWORD';" \
  -c "CREATE DATABASE tedem OWNER tedem ENCODING 'UTF8' TEMPLATE template0;"
PGPASSWORD="$DB_PASSWORD" psql -h 127.0.0.1 -U tedem -d tedem -c 'select version();'
```

The `tedem` role owns its database and nothing else. The last line logs in the way the app
does.

That keeps the sites' databases apart, not the sites: All of them run as `deploy`, which can
read every site's folder, and with it the database password in `.env`. Whoever breaks into one
site has the others too, so put only sites you trust equally on one server.

### 2.2 Folder, deploy key, and code

As your sudo user (`deploy` can't write in `/var/www`):

```bash
sudo install -d -o deploy -g www-data -m 750 /var/www/tedem.dev
```

As `deploy`, make a key that can read this one repository. GitHub accepts a deploy key for
one repository only, so each site's key gets its own SSH host name, here `github-tedem`;
another site's key on the same user stays as it is:

```bash
ssh-keygen -t ed25519 -C "tedem.dev server" -f ~/.ssh/github-tedem -N ""
printf 'Host github-tedem\n  HostName github.com\n  IdentityFile ~/.ssh/github-tedem\n  IdentitiesOnly yes\n' >> ~/.ssh/config
cat ~/.ssh/github-tedem.pub
```

On GitHub: tedem/tedem.dev → **Settings → Deploy keys → Add deploy key**, paste the public
key, and leave **Allow write access** off. Then, still as `deploy`:

```bash
git clone git@github-tedem:tedem/tedem.dev.git /var/www/tedem.dev
```

When `git clone` asks about GitHub's host key, compare it with
[GitHub's published fingerprints](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)
before answering yes (next to another site it has usually been accepted already).

A server set up from an earlier version of this guide has the key as `~/.ssh/github` under
`Host github.com` and clones from `git@github.com:`. It keeps working as it is; before
another site's key is added to the same user, move it to the host name above
(`git remote set-url origin git@github-tedem:tedem/tedem.dev.git`), or `github.com` would
answer with tedem.dev's key for every repository.

### 2.3 Environment

As `deploy`, in `/var/www/tedem.dev`:

```bash
cp deploy/.env.production.example .env
chmod 600 .env
nano .env
```

Fill in:

| Variable           | Value                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| `APP_URL`          | `https://tedem.dev` (already in the file)                                                                      |
| `DB_PASSWORD`      | from [2.1](#21-database)                                                                                       |
| `GITHUB_TOKEN`     | optional: adds the contribution calendar to the projects page and raises GitHub's rate limit ([Token](#token)) |
| `MAIL_PASSWORD`    | a Resend API key; the contact form needs it ([Contact form and WhatsApp](#contact-form-and-whatsapp))          |
| `CONTACT_WHATSAPP` | optional: the WhatsApp number, digits only (`905xxxxxxxxx`); empty hides the button                            |

Leave `APP_KEY` empty: `deploy:install` generates it. Then install the PHP dependencies once,
since Artisan needs `vendor/` to start:

```bash
composer install --no-dev --optimize-autoloader
```

### 2.4 Install

As `deploy`, in `/var/www/tedem.dev`:

```bash
php artisan deploy:install
php artisan admin:create       # asks for a name, an email address, and a password
```

`deploy:install` generates the app key, installs the dependencies, runs the migrations, builds
the client and SSR bundles, and caches the config. It says that no SSR server was stopped: That
comes next. It's safe to run again.

Copy `APP_KEY` from `.env` to your password manager now. It encrypts the sessions and the
admins' two-factor secrets in the database: A backup restored under another key loses them.

`admin:create` makes an admin whose email address counts as verified, so it works before
mail is set up. The site has no sign-up; `php artisan admin:grant you@example.com` gives an
existing account admin rights (`--revoke` takes them away).

### 2.5 PHP-FPM and SSR

As your sudo user. Your user can't enter `/var/www/tedem.dev` (it's `deploy`'s, mode 750),
so the files are copied by full path, which `sudo` can read:

```bash
sudo cp /var/www/tedem.dev/deploy/php-fpm.conf /etc/php/8.6/fpm/pool.d/tedem.conf
sudo php-fpm8.6 -t && sudo systemctl reload php8.6-fpm

sudo cp /var/www/tedem.dev/deploy/tedem-ssr.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now tedem-ssr
systemctl is-active tedem-ssr                       # active
```

The pool starts PHP workers on demand, at most eight, and stops them after 30 idle seconds, so an
idle site costs next to no memory, and a busy one can't take every PHP process on a shared
server. A request that takes longer than 120 seconds is ended, with what it does after the answer, so
one that hangs doesn't keep its worker. `/var/log/php8.6-fpm.log` says when, but not on which page.

### 2.6 Certificate

The certificate comes from Let's Encrypt through certbot. Let's Encrypt checks that a name is
yours before it signs, usually by fetching a file over HTTP (`--webroot`). Until the switch
tedem.dev doesn't point at this server, so that check wouldn't reach it: The first
certificate is checked by DNS instead. certbot asks for TXT records, which you add in
Cloudflare:

```bash
sudo certbot certonly --manual --preferred-challenges dns \
  -d tedem.dev -d www.tedem.dev
```

For each of the two names, one at a time:

1. Cloudflare → **DNS → Records**: Add a **TXT** record with the name certbot shows
   (`_acme-challenge`, then `_acme-challenge.www`) and its value.
2. From another terminal, wait until it shows:
   `dig +short TXT _acme-challenge.tedem.dev @1.1.1.1` (`_acme-challenge.www.tedem.dev` for the second).
3. Press Enter in certbot.

certbot prints where the certificate is (`/etc/letsencrypt/live/tedem.dev/`) and when it
expires (90 days). A certificate checked by hand doesn't renew on its own:
[3.4](#34-after-the-switch) moves it to the file check, which does.

### 2.7 nginx

```bash
sudo cp /var/www/tedem.dev/deploy/nginx.conf /etc/nginx/sites-available/tedem.dev
sudo ln -s /etc/nginx/sites-available/tedem.dev /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

`nginx -t` checks every site together; on an error nothing changes, and another site on the
server keeps running as it was.

nginx speaks HTTP/1.1, HTTP/2, and HTTP/3 and compresses with Brotli (gzip for clients
without it), so the site needs Cloudflare for none of them. Its `listen 443 quic` lines carry
no `reuseport`: The default site holds it for the whole server.

A server set up from an earlier version of this guide has no default site, and tedem.dev's
own file holds `reuseport`. Move it over in one go, so `nginx -t` never sees it twice: Copy
the new `nginx.conf` to `sites-available` (first line above), run the `ssl-cert`, `tee`, and
`ln -s` lines of the default site in [1.5](#15-packages-and-the-deploy-user), then
`sudo nginx -t && sudo systemctl reload nginx` once for both.

### 2.8 Check the site on the server

Before any DNS change, ask nginx for the site directly on the VM:

```bash
curl -sk --resolve tedem.dev:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://tedem.dev/up
curl -sk --resolve tedem.dev:443:127.0.0.1 https://tedem.dev/ | grep -c '<h1'
curl -sk --resolve tedem.dev:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://tedem.dev/admin/login
curl -sk --resolve tedem.dev:443:127.0.0.1 https://tedem.dev/up/server; echo
curl -skI --resolve tedem.dev:443:127.0.0.1 -H 'Accept-Encoding: br' https://tedem.dev/ | grep -iE '^(content-encoding|alt-svc)'
curl -sk --resolve unknown.example:443:127.0.0.1 https://unknown.example/; echo "exit $?"
```

- `200`: nginx, PHP-FPM, and the app answer.
- `1`: The home page arrives rendered, heading and all (without SSR it has none until
  JavaScript runs).
- `200` for the login page: The page with the largest headers gets through nginx (a `502`
  here is the header-size limit, see [Troubleshooting](#troubleshooting)).
- `OK`: The SSR server answers on 13714, and the certificate is the site's own and good for more
  than 10 days. Otherwise, each line names what is wrong.
- `content-encoding: br` and `alt-svc: h3=":443"; ma=86400`: nginx compresses with Brotli and
  offers HTTP/3.
- `exit 52` (empty reply) or `exit 56` (connection reset), depending on how TLS closes: The
  default site drops the connection for a name no site serves, without a page.

## Part 3: going live

### 3.1 Cloudflare

Check these settings once before the switch; a new zone starts with some of them wrong, and
the checks in [3.4](#34-after-the-switch) confirm them. Paths are as of November 2026; if one
has moved, Cloudflare's docs name the current place.

| Where                                                   | Setting                       | Value             | Why                                                                                                                                |
| ------------------------------------------------------- | ----------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **SSL/TLS → Overview**                                  | **Encryption mode**           | **Full (strict)** | Encrypted to the VM and its certificate checked. The default **Automatic** may pick less; **Flexible** talks plain HTTP and loops. |
| **SSL/TLS → Edge Certificates**                         | **Always Use HTTPS**          | **On**            | Cloudflare redirects `http://` itself, without a trip to the VM.                                                                   |
| **Security → Settings** (filter: **Client-side abuse**) | **Email Address Obfuscation** | **Off**           | On by default. Rewrites `mailto:` links and adds a script, which no longer matches what React rendered.                            |
| **Security → Settings** (filter: **Bot traffic**)       | **Bot Fight Mode**            | **Off**           | Challenges link-preview bots (X, LinkedIn, WhatsApp), so shared posts lose their image.                                            |
| **Speed → Settings → Content Optimization**             | **Rocket Loader**             | **Off**           | Reorders scripts and breaks React/Inertia.                                                                                         |
| **Speed → Settings → Protocol Optimization**            | **HTTP/3**                    | **On**            | Visitors speak HTTP/3 to Cloudflare; nginx's own is for plan B.                                                                    |
| **Analytics & Logs → Web Analytics**                    | **Automatic setup**           | **On**            | Cookieless visit counts; Cloudflare adds the beacon to every page, so the app carries no token or script.                          |
| **DNS → Records**                                       | `tedem.dev` and `www` (A)     | **Proxied**       | The orange cloud.                                                                                                                  |

Leave these off:

- **Cache Everything** (a cache rule for HTML): Pages carry the session and CSRF cookies, so
  one visitor's page and token would be handed to others. Cloudflare already caches `/build/`
  and the share images; pages stay `DYNAMIC`.
- **HSTS**: The app sends the header (`AddSecurityHeaders`); both would send it twice.

Two more, once, against someone who takes the domain's name without touching the server:

- **DNSSEC**, so nobody can answer for the domain with other addresses: **DNS → Settings →
  Enable DNSSEC**. With a domain registered elsewhere, copy the DS record that Cloudflare shows
  to the registrar; with Cloudflare as the registrar, it does that itself. Before you ever
  move the nameservers away, turn it off and wait a day: With an old DS record, the domain
  stops resolving.
- **CAA**, so only the certificate authorities in use may issue for the domain. Under
  **DNS → Records**, add a CAA record for `tedem.dev` with the tag **Only allow specific
  hostnames** and the value `letsencrypt.org` (the server's own certificate). Cloudflare adds
  the ones its edge certificates need by itself; the check below shows them.

Check both an hour later; neither answer is empty, and `letsencrypt.org` is in the second:

```bash
dig +short DS tedem.dev
```

```bash
dig +short CAA tedem.dev
```

The privacy policy (`resources/js/i18n/legal/`, Turkish and English) names Cloudflare and
what it does for the site. If Cloudflare starts doing more (a setting above, a new feature),
update both languages and their `updated` date.

nginx trusts `CF-Connecting-IP` only from Cloudflare's address ranges, listed in `nginx.conf`
from <https://www.cloudflare.com/ips/>, so rate limits, read counts, and logs see real
visitors. If Cloudflare ever changes the ranges, update the `set_real_ip_from` lines.

### 3.2 Trying the server before the switch

Until the switch tedem.dev points elsewhere (an older server, or nowhere); there is no second
name. To try the new server under the real one, point `tedem.dev` at it on your own machine
only, through the hosts file. Nothing changes for visitors, and the certificate of
[2.6](#26-certificate) is valid for the name.

1. On the VM, have its own requests to tedem.dev reach its nginx, then check every page in
   both languages, and the feeds, sitemap, and robots file, through nginx, PHP-FPM, and SSR:

   ```bash
   echo '127.0.0.1 tedem.dev www.tedem.dev' | sudo tee -a /etc/hosts
   for path in / /about /projects /projects/settiny /projects/alpine /posts /ask /workshop /contact /terms-of-service /privacy-policy /feed.xml \
     /en /en/about /en/projects /en/projects/settiny /en/projects/alpine /en/posts /en/ask /en/workshop /en/contact /en/terms-of-service /en/privacy-policy /en/feed.xml \
     /sitemap.xml /robots.txt /up /up/server; do
     curl -s -o /dev/null -w "%{http_code} $path\n" "https://tedem.dev$path"
   done
   sudo sed -i '/ tedem.dev www.tedem.dev$/d' /etc/hosts
   ```

   Every line starts with `200`.

2. On your Mac, send your browser straight to the VM:

   ```bash
   echo 'SERVER_IP tedem.dev www.tedem.dev' | sudo tee -a /etc/hosts
   sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder
   curl -sI -H 'Accept-Encoding: br' https://tedem.dev/ | grep -iE '^(server|alt-svc|content-encoding)'
   ```

   `server: nginx` (not `cloudflare`), `alt-svc: h3=":443"`, and `content-encoding: br`: the
   site exactly as visitors get it with the proxy off. In the browser's **Network** panel the
   **Protocol** column shows `h3` from the second load on (the first learns of it from
   `alt-svc`); `h2` means UDP 443 is closed ([1.1](#11-create-the-vm)).

3. By hand: Open the home page, `/projects` (the GitHub list), `/posts`, `/ask`, `/workshop`,
   `/about`, `/contact`, and a legal page in both languages; sign in at `/admin/login`, write a
   post, approve a comment, answer a question, and set a status; open the post's share image
   (`/og/posts/<public-id>.png`).
4. Take the line out again, or the switch will be invisible to you:

   ```bash
   sudo sed -i '' '/ tedem.dev www.tedem.dev$/d' /etc/hosts
   sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder
   ```

What you write while trying stays in the server's database: Delete test posts, comments, and
questions in the admin area before the switch.

### 3.3 The switch

Cloudflare → **DNS → Records**: Point the **A** records of `tedem.dev` and `www` at `SERVER_IP`,
proxied. With the proxy on, the change reaches visitors within a minute.

When an older server ran the site, going back is moving the two records back; what was
written on the new server since the switch stays there.

### 3.4 After the switch

Once tedem.dev points here, move the certificate to the file check, which certbot renews on
its own (its systemd timer):

```bash
sudo certbot certonly --webroot -w /var/www/html --cert-name tedem.dev \
  -d tedem.dev -d www.tedem.dev --deploy-hook "systemctl reload nginx"
sudo certbot renew --dry-run
```

When certbot says a certificate exists, choose **Renew & replace**: From then on it renews
with the file check. The check comes in through Cloudflare, over HTTP or HTTPS, and
`nginx.conf` answers it from `/var/www/html` either way. Then:

- Delete the two `_acme-challenge` TXT records in Cloudflare.
- Add `https://tedem.dev/up` and `https://tedem.dev/up/server` to an uptime monitor
  ([Monitoring](#monitoring)).
- Run the checks below.

```bash
curl -sI -H 'Accept-Encoding: br' https://tedem.dev/ | grep -iE '^server|cf-ray|content-encoding'
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://www.tedem.dev/
curl -s https://tedem.dev/ | grep -cE 'email-protection|rocket-loader'
curl -sI https://tedem.dev/admin/login | head -1
```

- `server: cloudflare`, a `cf-ray` header, and `content-encoding: br`: The proxy is on and
  compresses.
- `301 https://tedem.dev/`: `www` moves to the bare name.
- `0`: no email obfuscation or Rocket Loader in the page
- `HTTP/2 200` for the login page: Its large headers get through nginx.

Share images are cached at Cloudflare: Request one twice (any post's
`/og/posts/<public-id>.png`), and the second answer says `cf-cache-status: HIT`.

On the VM, `sudo tail -5 /var/log/nginx/access.log` should show visitors' own addresses, not
Cloudflare's (`104.x`, `172.6x.x`, `162.158.x`, ...).

### Turning the proxy off

Plan B, for when Cloudflare is down, misbehaves, or has to go: Turn the orange clouds of
`tedem.dev` and `www` gray in Cloudflare → **DNS → Records**. DNS still answers from Cloudflare,
but visitors connect to this server directly. Nothing on the server changes: It already does
everything the proxy did for the site. If Cloudflare's DNS itself is down, move the domain's
name servers to another DNS provider with the same two A records to `SERVER_IP`.

| What                   | With the proxy                    | Without it                                  |
| ---------------------- | --------------------------------- | ------------------------------------------- |
| HTTPS certificate      | Cloudflare's, at the edge         | Let's Encrypt's, from nginx                 |
| HTTP/3                 | Cloudflare                        | nginx (UDP 443, [1.1](#11-create-the-vm))   |
| Brotli                 | Cloudflare                        | nginx                                       |
| `http://` → `https://` | Cloudflare (**Always Use HTTPS**) | nginx                                       |
| Static files cached    | at the edge and in the browser    | in the browser (`Cache-Control` from nginx) |
| Share images cached    | at the edge                       | in `storage/app/og/` on the server          |
| Visitors' IP addresses | from `CF-Connecting-IP`           | the connection's own                        |
| Certificate renewals   | file check through Cloudflare     | file check straight to nginx                |

What goes: Cloudflare's DDoS protection and edge cache, and the server's IP becomes public
in DNS. The security headers, HSTS among them, come from the app either way. The dashboard
settings of [3.1](#31-cloudflare) apply to proxied traffic only, so they can stay as they
are. Check it from any machine:

```bash
dig +short tedem.dev                         # SERVER_IP, no longer Cloudflare's addresses
curl -sI -H 'Accept-Encoding: br' https://tedem.dev/ | grep -iE '^(server|alt-svc|content-encoding)'
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://tedem.dev/
```

`server: nginx`, `alt-svc: h3=":443"`, and `content-encoding: br`, then
`301 https://tedem.dev/` from nginx itself. Turning the clouds orange again goes back the
same way, within a minute.

## Updating

After pushing to `main`, as `deploy` in `/var/www/tedem.dev`:

```bash
php artisan deploy:update
```

Or in one go from your own machine:

```bash
ssh your-user@SERVER_IP 'sudo -iu deploy sh -c "cd /var/www/tedem.dev && php artisan deploy:update"'
```

It:

1. fetches `main` from GitHub (the site stays up if this fails)
2. puts the site into maintenance mode (a static page, `resources/views/maintenance.blade.php`)
3. checks out the new commit and runs `composer install`
4. hands over to the new version's own steps (`deploy:build`): `npm ci`, the migrations,
   `optimize:clear --except=cache` (what the app itself cached stays, the GitHub list among it),
   `cache:prune-expired` (deletes the form limits that are over, with their IP addresses, as the
   privacy policy says), the client and SSR builds, and `optimize`
5. restarts the SSR server, waits until it answers (about 30 seconds at most), and brings the site back
   up

If a step after 2 fails, the site stays in maintenance mode instead of serving half-updated
code. Fix the cause and run the command again; `php artisan up` brings the site back as it
is. `--branch=name` deploys another branch.

### Rolling back

Revert the commit on your machine (`git revert`), push, and run `deploy:update` again. The
migrations only go forward in production: A release that changed the database is undone with
a new migration, or, as a last resort, by restoring a backup ([Backups](#backups)).

### When a file in `deploy/` changes

`deploy:update` only changes the code. Copy a changed file to where it goes
([Files in this folder](#files-in-this-folder)) as your sudo user, check it, then reload:

| File                      | After copying                                                              |
| ------------------------- | -------------------------------------------------------------------------- |
| `nginx.conf`              | `sudo nginx -t && sudo systemctl reload nginx`                             |
| `php-fpm.conf`            | `sudo php-fpm8.6 -t && sudo systemctl reload php8.6-fpm`                   |
| `tedem-ssr.service`       | `sudo systemctl daemon-reload && sudo systemctl restart tedem-ssr`         |
| `.env.production.example` | add the new variables to `.env`, then `php artisan optimize` (as `deploy`) |

## Operations

### Services and logs

| Part        | Status                                                        | Logs                                                            |
| ----------- | ------------------------------------------------------------- | --------------------------------------------------------------- |
| App         | `curl -s -o /dev/null -w '%{http_code}' https://tedem.dev/up` | `/var/www/tedem.dev/storage/logs/laravel-*.log` (14 days)       |
| SSR         | `systemctl status tedem-ssr`                                  | `journalctl -u tedem-ssr`                                       |
| PHP-FPM     | `systemctl status php8.6-fpm`                                 | `/var/log/php8.6-fpm.log` (shared by every site)                |
| nginx       | `systemctl status nginx`                                      | `/var/log/nginx/error.log`, `access.log` (shared by every site) |
| PostgreSQL  | `systemctl status postgresql`                                 | `/var/log/postgresql/`                                          |
| Certificate | `sudo certbot certificates`                                   | `/var/log/letsencrypt/`                                         |

`php artisan` commands run as `deploy` in `/var/www/tedem.dev`. The app logs warnings and
errors only (`LOG_LEVEL=warning`), one file a day.

The privacy policy promises that logs with IP addresses are gone after 14 days. The app deletes
its own; nginx needs this once per server. Debian keeps 14 old files beside today's, and it skips
empty ones, so a quiet `error.log` would stay for months:

```bash
sudo sed -i 's/rotate 14$/rotate 13/; s/notifempty/ifempty/' /etc/logrotate.d/nginx
grep -E 'daily|rotate 13|ifempty' /etc/logrotate.d/nginx
```

The second command shows three lines: `daily`, `rotate 13`, and `ifempty`.

Posts' share images (the picture in link previews) are drawn on first request with Node
(`resources/og/post-image.mjs`) and kept in `storage/app/og/`, one per version of a post.
Deleting the folder just has them drawn again. When a post is deleted or taken back, its image
goes with it, and Cloudflare lets go of its copy within a day.

### GitHub repositories

The projects page (`/projects`) and the home page list the public repositories of the
GitHub account in `GITHUB_USERNAME` (`tedem` by default), read from GitHub's API by the
server (`app/Support/GitHubRepositories.php`). Visitors' browsers never talk to GitHub.

The list is cached: For an hour it's served as is, and after that it's still served while a
new copy is fetched once the response has gone out, so visitors don't wait on GitHub. If
GitHub can't be reached, the last list it returned is shown, and a warning goes to the log.
A deploy leaves the list alone.

Each repository comes with its social preview image (on GitHub: the repository's **Settings →
General → Social preview**), copied to `storage/app/og/repositories/` when the list is
fetched and served from here (`app/Support/GitHubSocialImages.php`). A repository without one
gets a colored cover drawn by the page. After uploading an image, it shows within the hour;
`php artisan cache:forget github.repositories` shows it at once. Deleting the folder is safe:
The covers show until the list is next fetched.

To list another account's repositories, set `GITHUB_USERNAME`, then run
`php artisan optimize` and `php artisan cache:forget github.repositories`. Forks, archived
repositories, and the profile repository (the one named after the account) are never listed.

Above the list, the page draws the account's contribution calendar for the last year, the
green squares of a GitHub profile (`app/Support/GitHubContributions.php`). It comes from
GitHub's GraphQL API, which answers only with a token, so without `GITHUB_TOKEN` the page
leaves it out. It's cached the same way, under `github.contributions`.

#### Token

A token is optional, but the contribution calendar needs one. Without it GitHub also allows
only 60 requests an hour from the server's IP address, which the cache keeps well clear of.
To add one:

1. On GitHub, open **Settings → Developer settings → Personal access tokens →
   Fine-grained tokens** and choose **Generate new token**.
2. Name it after its use (for example `tedem.dev projects page`) and pick an expiration;
   note the date, since the list stops updating when it passes (see below).
3. Under **Repository access** choose **Public repositories**. Add no permissions: Reading
   public repositories needs none, so the token can do nothing else even if it leaks.
4. Generate it and copy it (it starts with `github_pat_`); GitHub shows it only once.

As `deploy`, in `/var/www/tedem.dev`, put it in `.env` (`GITHUB_TOKEN=github_pat_...`), then
cache the config again (the site reads the cached copy, not `.env`) and drop the cached
list and calendar, so the next visit fetches them with the token:

```bash
php artisan optimize
php artisan cache:forget github.repositories
php artisan cache:forget github.contributions
```

Then open `/projects`: The calendar shows above the repositories, with the year's total.

When the token expires or is revoked, GitHub turns down every request made with it, even
for public data: The page keeps showing the last list and calendar it fetched, and the log
gets "GitHub repositories couldn't be fetched." and "GitHub contributions couldn't be
fetched." on every refresh. Generate a new token and repeat the steps, or empty
`GITHUB_TOKEN=` to go back to requests without one.

### Contact form and WhatsApp

The form on `/contact` mails each message to `CONTACT_RECIPIENT` (`MAIL_FROM_ADDRESS` when
empty), with the sender as `Reply-To`, so replying answers them. Nothing is stored: A message
that can't be sent is reported to the log, and the visitor is asked to email instead. Spam is
kept out with a hidden honeypot field and a limit of two messages a minute and
five a day per IP address; with IPv6, per /64 network, since one connection has a whole one,
and five times as many per /48. From everyone together it takes 50 a day; after that, the
visitor is asked to email instead.

The same address hears of each new comment and question that waits in the admin area, with a
link to it and none of its text: at most 20 emails a day.

Mail also goes to others, always from `MAIL_FROM_ADDRESS`:

- **Who asked a question** on `/ask` and left an address: one email once it's answered
- **Who waits for a project** on `/workshop`: a link to confirm the address, then one email when
  the project is out, sent from the admin area
- **Admins**: password resets, the link that verifies an address, and a note to the old address
  when it changes

A mail server that doesn't answer is given up on after 10 seconds (`config/mail.php`).

To set up mail:

1. On resend.com, add `tedem.dev` under **Domains** and add the DNS records it lists in
   Cloudflare (**DNS only**, gray cloud). Wait until it shows **Verified**.
2. Under **API Keys**, create a key with **Sending access** for `tedem.dev` only.
3. As `deploy`, put it in `.env` as `MAIL_PASSWORD`, then run `php artisan optimize`.
4. Send yourself a message through the form and check that it arrives and that replying
   goes to the address you typed.

The WhatsApp button appears only when `CONTACT_WHATSAPP` is set. The number is never in a
page: The button posts to `/contact/whatsapp` (CSRF-protected, 10 a minute per IP), and only
that answer carries the `wa.me` link. After changing it, run `php artisan optimize`.

### Backups

There are two, for different troubles:

- **Snapshots of the disk**, every night, taken by Google Cloud. They bring the whole server
  back after a lost disk or a broken system. They have to be switched on once.
- **Dumps of the database**, taken by hand. They bring back the content alone, and work on any
  server.

What is worth keeping is the database (posts, comments, questions, statuses, accounts) and
`APP_KEY`, already in your password manager ([2.4](#24-install)); `storage/` holds only logs
and share images, which are drawn again.

#### Nightly snapshots

Once per server, in Cloud Shell. Look up the disk's name and zone first; a boot disk usually
has the name of its VM:

```bash
gcloud compute disks list
```

Create a schedule in the disk's region (the zone without its last letter: `europe-west3` for
`europe-west3-a`) and put the disk on it. The time is in UTC, on the hour:

```bash
gcloud compute resource-policies create snapshot-schedule nightly --region=REGION \
  --daily-schedule --start-time=00:00 --max-retention-days=14 \
  --on-source-disk-delete=apply-retention-policy --storage-location=eu
```

```bash
gcloud compute disks add-resource-policies DISK_NAME --resource-policies=nightly --zone=ZONE
```

The next day, check that the first one is there:

```bash
gcloud compute snapshots list
```

Each snapshot is kept for 14 days and holds only what changed since the one before, so
together they cost little more than one copy of the disk. The site stays up while one is taken.
It catches the disk as a power cut would, and PostgreSQL recovers from that on its own when it
starts. Snapshots hold the personal data in the database too, for as long as they're kept: names
and email addresses of commenters, those of people whose question isn't answered yet, and the
addresses of those who wait for a project.
So what is deleted on the site stays in them for up to 14 more days, as the privacy policy says:
If you change `--max-retention-days`, change it there too.

**Going back to a snapshot** loses everything since that night, on every site of the server.
In Cloud Shell, make a disk from it, then start the VM from that disk:

```bash
gcloud compute disks create tedem-restored --source-snapshot=SNAPSHOT_NAME --type=pd-balanced --zone=ZONE
gcloud compute instances stop VM_NAME --zone=ZONE
gcloud compute instances detach-disk VM_NAME --disk=DISK_NAME --zone=ZONE
gcloud compute instances attach-disk VM_NAME --disk=tedem-restored --boot --zone=ZONE
gcloud compute instances start VM_NAME --zone=ZONE
```

Put the new disk on the schedule as above, since it isn't on one yet. The old disk stays,
detached: Delete it once the site is fine.

#### Dumps

Take one before a release that changes the database, and now and then, as your sudo user,
then copy it off the server from your own machine:

```bash
(umask 077; sudo -u postgres pg_dump -Fc tedem > ~/tedem-$(date +%F).dump)
```

```bash
scp your-user@SERVER_IP:tedem-YYYY-MM-DD.dump ~/Backups/
ssh your-user@SERVER_IP 'rm tedem-YYYY-MM-DD.dump'
```

`umask 077` makes a file that only you can read, and it isn't in `/tmp`, which every user of the
server sees and Debian 13 keeps in memory. The dump holds the same personal data as a snapshot:
Keep it somewhere private, and delete it within 14 days, as the privacy policy promises for
backups.

#### Restoring a dump

The database is replaced as a whole: Restoring over the old one would leave the tables that are
newer than the dump, and the migrations would then stop at them.

1. Send the dump up from your own machine:

   ```bash
   scp ~/Backups/tedem-YYYY-MM-DD.dump your-user@SERVER_IP:
   ssh your-user@SERVER_IP 'chmod 600 tedem-YYYY-MM-DD.dump'
   ```

2. Take the site down, as `deploy` in `/var/www/tedem.dev`:

   ```bash
   php artisan down --render=maintenance --refresh=15
   ```

3. As your sudo user, keep what is there now, then start with an empty database. Go on only if
   the first command printed no error:

   ```bash
   (umask 077; sudo -u postgres pg_dump -Fc tedem > ~/tedem-before-restore.dump)
   ```

   ```bash
   sudo -u postgres psql -v ON_ERROR_STOP=1 \
     -c "DROP DATABASE tedem WITH (FORCE);" \
     -c "CREATE DATABASE tedem OWNER tedem ENCODING 'UTF8' TEMPLATE template0;"
   ```

4. Still as your sudo user, restore the dump. It asks for the password (`DB_PASSWORD` in
   `.env`):

   ```bash
   pg_restore -h 127.0.0.1 -U tedem -d tedem --no-owner --no-privileges --single-transaction ~/tedem-YYYY-MM-DD.dump
   ```

   All of it goes in, or, after an error, none of it. Go on only once it has worked.

5. As `deploy` in `/var/www/tedem.dev`, bring the tables up to the code, which may be newer than
   the dump, and the site back up:

   ```bash
   php artisan migrate --force && php artisan optimize:clear && php artisan optimize && php artisan up
   ```

6. Check the site. Then delete the uploaded dump, and `~/tedem-before-restore.dump` once
   you're sure you don't need it.

`--no-owner` gives every table to `tedem`, whoever made the dump. `pg_restore` must not be older
than the `pg_dump` that wrote the file (both PostgreSQL 17 here). `APP_KEY` must be the one the
dump was made under, or sessions end and admins' two-factor sign-in stops working. Try a restore
on a scratch database now and then: A backup that was never restored isn't known to work.

### Monitoring

- **Uptime**: `https://tedem.dev/up` answers `200` when the app works and its database
  answers, and `500` when it doesn't. Add it to an uptime monitor (UptimeRobot, Better Stack)
  that alerts you.
- **What visitors don't report**: `https://tedem.dev/up/server` answers `200` while all is well
  and `503` with a line for each problem otherwise. Add it as a second monitor, with an alert after
  two failed checks in a row, a minute or more apart, since the SSR server is away for seconds
  when it restarts. It watches two things:
  - **SSR**: Without it, pages still work, but arrive without their content, also for search
    engines. The log has a line for it too, at most one an hour.
  - **Certificate**: the server's own, which certbot renews well before it expires. The alarm goes
    off when 10 days are left, so renewals have been failing by then; Let's Encrypt no longer
    mails. A monitor's own certificate check doesn't help here: It sees Cloudflare's certificate,
    not the server's.
- **Errors**: `storage/logs/laravel-*.log`; there is no error tracker.
- **GitHub list**: the warning "GitHub repositories couldn't be fetched." in the log
  ([Token](#token))
- **Disk**: `df -h /` now and then; logs and dumps left on the server are what grows.

### Server upkeep

- Security updates install on their own ([1.3](#13-first-login-and-updates)). Reboot when
  `/var/run/reboot-required` exists; every service comes back by itself.
- Other updates, PHP's patch releases among them: `sudo apt update && sudo apt upgrade`, then
  check the site.
- New major versions of Node.js and new minor ones of PHP change with the code (`composer.json`, `package.json`):
  Install the new one next to the old, move the pool and unit over, deploy, then remove it.

## Troubleshooting

| Symptom                                       | Likely cause                                         | What to do                                                                                           |
| --------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Cloudflare error 521 or 522                   | nginx down, or the firewall closes 443               | `systemctl status nginx`; the VM's HTTPS firewall box                                                |
| Cloudflare error 526                          | the certificate expired or doesn't cover the name    | `sudo certbot certificates`; renew ([3.4](#34-after-the-switch))                                     |
| 502 Bad Gateway                               | PHP-FPM pool down, or headers too large              | `systemctl status php8.6-fpm`; `/var/log/nginx/error.log` names the cause                            |
| 504 Gateway Timeout                           | a request took longer than 60 seconds                | "upstream timed out" in `/var/log/nginx/error.log` names the page                                    |
| 429 on any page                               | over 10 requests a second from one visitor           | "limiting requests" in `/var/log/nginx/error.log`; `limit_req` in `deploy/nginx.conf`                |
| A form is closed until the next day           | its limit for the day is used up                     | the log's "A form reached its limit for the day." line names it; [lift it](#lifting-a-limit)         |
| "Too many attempts" when you ask for a link   | someone used up the 20 links a day for your address  | sign in with your password or a passkey, or lift it as [below](#lifting-a-limit)                     |
| The maintenance page stays                    | a `deploy:update` step failed                        | read its output, fix, run it again; `php artisan up` brings the site back as it is                   |
| Pages arrive empty until JavaScript runs      | the SSR server is down                               | `systemctl status tedem-ssr`, `journalctl -u tedem-ssr`; `sudo systemctl restart tedem-ssr`          |
| No password-reset or contact form email       | mail isn't set up, or Resend refused it              | check `storage/logs/laravel-*.log`; [Contact form and WhatsApp](#contact-form-and-whatsapp)          |
| A `.env` change does nothing                  | the config is cached                                 | `php artisan optimize`                                                                               |
| "Permission denied" in `storage/`             | a command ran as root or your user                   | run Artisan as `deploy`; `sudo chown -R deploy:www-data /var/www/tedem.dev/storage`                  |
| Share images fail (`500` on `/og/posts/...`)  | `node` missing, or `storage/app/og` not writable     | `node -v` as `deploy`; the permissions line above                                                    |
| The projects page shows an old list           | GitHub unreachable, rate limited, or token expired   | the log's "GitHub repositories couldn't be fetched." line ([Token](#token))                          |
| No contribution calendar on the projects page | no `GITHUB_TOKEN`, or GitHub never answered with it  | set the token ([Token](#token)); the log's "GitHub contributions couldn't be fetched." line says why |
| Browser stays on `h2` with the proxy off      | UDP 443 closed, or no `quic reuseport` on the server | the firewall rule of [1.1](#11-create-the-vm); `grep -Rl 'quic reuseport' /etc/nginx/sites-enabled/` |
| A deploy is killed (exit code 137)            | out of memory during the build                       | `free -h`: Add swap ([1.4](#14-swap)) or a larger machine; deploy one site at a time                 |
| `git fetch` asks for a password or fails      | the deploy key or `~/.ssh/config` entry is missing   | `ssh -T git@github-tedem` as `deploy` should greet you by repository                                 |

### Lifting a limit

As `deploy` in `/var/www/tedem.dev`:

```bash
php artisan cache:forget 'contact|everyone'    # opens the contact form again
php artisan cache:forget 'releases|everyone'   # opens the form on /workshop again
php artisan cache:clear                        # lifts every limit
```

The last one empties the whole cache: The limits for signing in start anew too, the projects page has no
GitHub list until GitHub answers, and someone who reads a post again that day counts again.

## Removing the site

To take tedem.dev off a server it shares, without touching the other site:

```bash
sudo systemctl disable --now tedem-ssr
sudo rm /etc/systemd/system/tedem-ssr.service
sudo systemctl daemon-reload
sudo rm /etc/nginx/sites-enabled/tedem.dev /etc/nginx/sites-available/tedem.dev
sudo nginx -t && sudo systemctl reload nginx
sudo rm /etc/php/8.6/fpm/pool.d/tedem.conf && sudo systemctl reload php8.6-fpm
sudo certbot delete --cert-name tedem.dev
```

The default site `00-default` belongs to the server, not to tedem.dev: Leave it for the
other sites. Then, after a last dump has been copied off the server ([Backups](#backups)), the database
(`sudo -u postgres dropdb tedem && sudo -u postgres dropuser tedem`), the folder
(`sudo rm -rf /var/www/tedem.dev`), the `github-tedem` lines in `deploy`'s `~/.ssh/config`
with its key, and the deploy key on GitHub.
