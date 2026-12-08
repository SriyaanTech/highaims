# High AIMS Training Center website

This project has three parts:

- **React + Vite**: the website and the admin panel, in `client/`.
- **Node.js + Express**: the API that handles logins, photo uploads and forms, in `server/`.
- **MySQL / MariaDB**: the database. You manage it with **phpMyAdmin**. The tables are created by `database/schema.sql`.

What the admin can do:

- **Passed students:** upload images (for example result or congratulations posters). You can upload up to 20 at once by choosing or dragging them in. Each image keeps its original shape. Switch each one **on or off for the home page** (the slider shows the latest 12), replace it, or delete it.
- **Blog:** write posts with a title, short summary, cover image and formatted text (headings, bold, lists, links). Save a post as a draft or publish it. Published posts appear at `/blog`, and the latest 3 appear on the home page.
- **Enquiries:** read the messages sent from the two forms, the **hero form** and the **contact form**. You can filter them, mark them read and export them to CSV.

The home page banner is a **slider** with 3 slides. To change their text or photos, edit `HERO_SLIDES` in `client/src/data/site.js`.

---

## 1. What you need

- **Node.js 22 LTS** (from nodejs.org). Node 20.19 or newer also works; older versions will not start the website.
- **MySQL with phpMyAdmin**. The easiest way on Windows is **XAMPP**. Install it, then start **Apache** and **MySQL** in the XAMPP Control Panel. phpMyAdmin is then at http://localhost/phpmyadmin

## 2. Create the database in phpMyAdmin

1. Open phpMyAdmin and click **New**.
2. Enter the database name `highaims`, choose the collation `utf8mb4_unicode_ci` and click **Create**.
3. With `highaims` selected, open the **Import** tab and choose `database/schema.sql`. Click **Import** (or **Go**).
4. You should now see 3 tables: `admins`, `students` and `enquiries`.
5. **Optional: add sample data.** Import `database/sample-data.sql` the same way. It adds 12 example passed-student images, 6 example enquiries and 3 example blog posts, so the site isn't empty while you try it. (You can also run `npm run seed` inside `server/` instead.)

### Already set up the database before the blog update?

You only need to import **`database/update-2026-12-blog.sql`** once in phpMyAdmin. It adds the blog table and makes passed students image-only, and it keeps your existing data. To get the 3 sample blog posts as well, import `database/sample-blog.sql` (or run `npm run seed` in `server/`).

   ⚠ The sample students are not real people who passed. Delete them in the admin panel before the site goes live.

## 3. Configure the server

```bash
cd server
copy .env.example .env      # on Mac/Linux use: cp .env.example .env
```

Open `server/.env` and set the following:

- `DB_USER` / `DB_PASSWORD`: the same login you use for phpMyAdmin. On XAMPP the default is `root` with an empty password.
- `JWT_SECRET`: any long random text. You can generate one with:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## 4. Run it (development)

From the main folder:

```bash
npm run install-all     # first time only
npm run dev
```

- Website: http://localhost:5173
- Admin panel: http://localhost:5173/admin

Log in with username **admin** and password **Admin@12345**. You'll be asked to choose a new password straight away.

When the server starts, the terminal should show `✓ Connected to MySQL database "highaims"`. If it doesn't, the message there tells you what to fix.

## 5. Go live (production)

```bash
npm run build          # builds the React app into client/dist
npm start              # the Node server now serves the website + API on PORT (default 5000)
```

Before going live, set `NODE_ENV=production` and a real `JWT_SECRET` in `server/.env`. Then use the right option for your hosting:

- **VPS** (DigitalOcean, AWS, Hostinger VPS…): run it with `pm2 start server/src/index.js --name hatc`, and put Nginx in front for your domain and HTTPS.
- **cPanel with "Setup Node.js App"**: set the application root to `server` and the startup file to `src/index.js`, add the `.env` values as environment variables, and upload `client/dist`. Create the MySQL database and import `schema.sql` through cPanel's phpMyAdmin.

The site must be served over **HTTPS** in production, because the admin login cookie is marked secure.

## Editing content

- **Contact details** (phone, email, address, hours, WhatsApp): `client/src/data/site.js`
- **Course text:** `client/src/data/courses.js`. If you add a course, also add it in `server/src/config.js`.
- **Logo:** `client/public/logo.png`
- **Colours and fonts:** variables at the top of `client/src/styles/site.css`
- **Stock photos (Unsplash):** the IDs in `client/src/data/site.js`

## Useful commands

```bash
# Create another admin, or reset a forgotten password
cd server
npm run create-admin -- yourname YourNewPassword123
```

## Email alerts for enquiries

Every enquiry from the hero form and the contact form is saved in the admin panel. It is also emailed from **hatctraining2020@gmail.com** to:

- hatctraining2020@gmail.com
- ramakant@sriyaan.com

The settings are in `server/.env` (`SMTP_…` and `NOTIFY_EMAIL`). To add or remove people, edit `NOTIFY_EMAIL` (separate the addresses with commas) and restart the server.

To check that it works, run `npm run test-email` inside `server/`. This sends one test email to everyone on the list. When the server starts, the terminal also shows `✓ Email alerts on` or explains what is wrong.

## Security

The project includes the following protections:

- **Passwords** are hashed with bcrypt, and the default password must be changed on first login.
- **Admin login** uses an httpOnly, SameSite=strict cookie that expires after 8 hours, and allows 5 failed attempts per 15 minutes.
- **Forms** are validated on the server and include a hidden spam trap. Each connection can send at most 5 enquiries per hour.
- **Uploaded photos** are checked to be real images and re-saved as 600×600 JPGs.
- **Database queries** are parameterised. Security headers are set with Helmet.
