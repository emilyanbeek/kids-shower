# Kids Shower with Stripe: how to put it online

This folder is the whole website. When someone pays through Stripe, the website updates by itself. You do not paste any payment link into the code.

## How it works

1. A visitor clicks "Chip in" or "Donate any amount" and types an amount.
2. The website asks a small server program (`netlify/functions/checkout.mjs`) for a payment page. The program asks Stripe, and Stripe sends back a secure link.
3. The visitor pays on Stripe's page, by card, Apple Pay or Google Pay, or TWINT if you have switched it on.
4. When the payment goes through, Stripe sends a message to your site (`netlify/functions/stripe-webhook.mjs`). The program checks the message really came from Stripe, then saves the gift.
5. The website reads the saved gifts (`netlify/functions/gifts.mjs`) and redraws the progress bars. It refreshes by itself every minute.

Gifts are saved in Netlify Blobs, a small database built into Netlify. A gift is saved under its Stripe payment id, so a repeated message can never count twice.

## What you need (all have free starting plans)

| Website | What it is for |
|---|---|
| stripe.com | Takes the payments and pays out to your bank account |
| github.com | Holds your project files |
| netlify.com | Runs the website and the small server programs |

I recommend Netlify because the website, the server programs and the database all live in one place. Check Stripe's and Netlify's current pricing and limits yourself before you launch.

## Step 1: Test locally in Stripe test mode

Stripe has a test mode where no real money moves. Use it until everything works.

1. Create a Stripe account at stripe.com and stay in **Test mode** (switch at the top of the dashboard).
2. Go to **Developers > API keys** and copy the **Secret key**. It starts with `sk_test_`.

## Step 2: Put the files on GitHub

1. Create a free account on github.com and click **New repository**. Name it `kids-shower`.
2. Click **uploading an existing file** and drag in everything from this folder: `public`, `netlify`, `package.json`, `netlify.toml` and `.env.example`. Commit the upload.

Never upload real keys. Keys go into Netlify in step 4, not into any file.

## Step 3: Create the site on Netlify

1. Create a free account on netlify.com (you can sign in with GitHub).
2. Click **Add new site > Import an existing project**, choose GitHub and pick `kids-shower`.
3. Leave the settings as they are (the `netlify.toml` file already contains them) and click **Deploy**.

After a minute you get an address like `https://something.netlify.app`.

## Step 4: Give Netlify your Stripe keys

In Netlify open **Site configuration > Environment variables** and add:

- `STRIPE_SECRET_KEY` with your `sk_test_...` key.
- `STRIPE_WEBHOOK_SECRET` with the value from step 5 (add it once you have it).

Then open **Deploys > Trigger deploy > Deploy site** so the site picks the keys up.

## Step 5: Connect Stripe to your site (this is the "link")

1. In Stripe go to **Developers > Webhooks > Add endpoint**.
2. As the endpoint URL enter your site address followed by `/api/stripe-webhook`, for example:
   `https://something.netlify.app/api/stripe-webhook`
3. Select these two events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
4. Save, then click **Reveal** under **Signing secret**. It starts with `whsec_`. Copy it into the Netlify variable `STRIPE_WEBHOOK_SECRET` from step 4 and redeploy.

## Step 6: Try a test payment

1. Open your site, click "Donate any amount", enter 10 and continue.
2. Pay with the test card `4242 4242 4242 4242`, any future expiry date and any three digits.
3. You return to the site with a thank-you note. Within a minute the total and the "Recent gifts" list show your CHF 10.

If nothing appears, look in Stripe under **Developers > Webhooks** at your endpoint. Each delivery shows whether your site accepted it, and an error there tells you what went wrong.

## Step 7: Go live

1. Finish Stripe's account activation (identity and bank account) and switch the dashboard to **Live mode**.
2. Copy the live **Secret key** (`sk_live_...`) and create a new live webhook endpoint with the same URL and events. It has its own `whsec_...` secret.
3. Replace both variables in Netlify with the live values and redeploy.
4. Make one small real payment yourself to check, and refund it in the Stripe dashboard if you like.

Test gifts that were saved during testing stay in the list. To clear them, in Netlify open **Blobs**, choose the `gifts` store and delete the entries.

## Turn on TWINT (optional)

In Stripe open **Settings > Payment methods** and request TWINT. TWINT works for payers in Switzerland, in CHF, from CHF 0.50 up to CHF 5,000. Stripe approves it only after checking your site. Your website must be public, show prices in CHF, and show your legal name, legal form, address, terms and a contact email or phone number. Fill these in `public/items.json` under `"legal"`:

    "legal": {
      "name": "Your name or organisation",
      "form": "Private individuals / Association / ...",
      "address": "Street 1, 8000 Zurich",
      "email": "you@example.com",
      "terms": "Gifts are collected for the schools named on this page."
    }

They appear in a "Legal notice" box at the bottom of the page. If you leave them empty, the box stays hidden.

Whether a private fundraiser can use Stripe, and whose bank account should receive the money, is something to ask Stripe support or your school. I cannot answer that for you.

## Your own web address (optional)

Buy a name such as `kidsshower.ch` from any domain seller. In Netlify open **Domain management > Add a domain** and follow the steps. Then add a variable `SITE_URL` with your address (for example `https://kidsshower.ch`) and redeploy. The webhook URL in Stripe should use the new address too.

## Changing things later

- **Items and prices:** edit `public/items.json`. Each item has an `id`, a `name`, a `desc` and a price `chf`. Keep the ids unchanged for items that already received gifts.
- **Gifts paid another way** (bank transfer, cash): add a line to `public/manual-gifts.json`, for example:

      [
        { "itemId": "h-netballs", "amount": 50, "name": "Anna", "date": "2026-12-14" }
      ]

- **Text on the page:** edit `public/index.html`.

After any change in GitHub, Netlify rebuilds the site by itself.

## Item ids

Hope School: h-goals, h-goals-s, h-xc, h-chess, h-hoops, h-balls, h-netballs, h-cones, h-aid, h-ropes

African Angels School: a-stat, a-netballs, a-jerseys, a-boots, a-balls, a-shin, a-toys

iThemba Home: m-bedding, m-wheel, m-care, m-blankets, m-cutlery, m-sensory

Onwaba Drop-in Center: k-fund (open food fund), k-staples, k-veg, k-gas, k-pots, k-plates

General donation: general

## What was tested and what was not

Tested here: the signature check on Stripe messages, saving and counting gifts, the rule that a gift can never exceed what is still needed, the amount sent to Stripe in cents and CHF, and the page in a browser with sample data.

Not tested here: a real deployment on Netlify, a real Stripe account and a real payment. Always do the test payment in step 6 before you share the link.

