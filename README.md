# Saigon Photo Shoot

The website that organises photo shoots in Ho Chi Minh City. Repository: `saigonphotoshoot`. Its companion, the photo-map app, lives in `StreetEye`.

## WHY

Photographers look for models and places, models look for portfolio pictures, and groups of friends look for someone to photograph them well. Today they piece it together in Facebook groups and chat threads, or ask an AI assistant, which can suggest a plan but cannot take the booking.

| Same request: "Photos in áo dài for 4 friends in Saigon" | General AI assistant | Saigon Photo Shoot |
|---|---|---|
| Price | A guess or a range | 1,600,000 ₫ with dresses, from fixed prices |
| Place | Names that may be closed or wrong | 48 listed places with address, map pin and an "approximate" label where the exact door is unchecked |
| Photographers | General advice on finding some | The organiser receives the request and finds them |
| Afterwards | Nothing | A shoot page naming the place, models and photographer |

The assistant column describes typical behaviour, not a measured test.

## WHAT

- **Website** in six languages, chosen from a flag menu (Vietnamese, English, French, Chinese, Japanese, Korean; texts in `public/app.js` and `public/i18n/*.json`, e-mails in Vietnamese or English): shoots, events, venues, booking request. Venues are sorted by district and type; customers can also type their own address.
- **Two kinds of event**: professional shoots (photographers and models) and friends' shoots (we find the photographers).
- **Price**: 300,000 ₫ per person, plus 100,000 ₫ to rent a dress.
- **The eye**: a camera shutter, drawn as an eye, that closes on one photo and opens on the next, in the header and on the home page.
- **Duration:** a shoot lasts 3 hours, included. Each extra hour adds 100,000 ₫ per paying customer, on private requests and on public events (the organiser chooses the duration when creating the event). For a special event the admin shows that amount and the organiser decides the price. Half of it goes to the paid photographers or models, half to the organiser.
- **Special events** (`/special`): weddings, birthdays or any other request, without a fixed price. The organiser types a price in the admin; the customer accepts or cancels it on the booking page.
- **Members**: models and photographers create an account (phone or email, password, 5 photos, Instagram). A model needs the account and all 5 photos to join a professional event, and receives at least 500,000 ₫. Photographers and guests join without an account and say how many they are. Every new event is announced to them, with a reminder three days before each date, in their account and as a phone alert if they turned alerts on. No email or Zalo is sent.
- **Phones**: the menu is a bar at the bottom; while scrolling only the radio line stays on top (last block of `public/style.css`, up to 860 px wide).
- **Install the app**: on phones a bar above the menu offers it (`offer()` in `public/app.js`); closed, it comes back the next day. Android opens the browser's install window, by itself at the first tap; iPhone shows the steps; inside Zalo, Facebook and the like the button opens Chrome (`/?install`).
- **Admin shortcut**: three quick taps on the eye open `/admin`, which asks for the password.
- **Radio**: it starts by itself when the site opens, always with Cherry Radio (`PREMIERE` in `public/radio.mjs`), and tries the next station if it doesn't answer; when the browser forbids sound before a gesture, it starts at the first tap, click or key. Pause lasts for the visit, and one tab plays at a time.
- **Pricing tab in the admin**: the organiser changes every price (both tables with their group sizes, extras, dress, included hours, pay of models and photographers) and sees what each line leaves. An empty box shows “Contact me”: the request comes without a price and the organiser sends one. Saved in `store.json`, online at once. A booking keeps the prices it was made with; a customer whose form was open sees the new total and has to send again.
- **First prices** (`public/price.mjs`, one file for the server and the forms; used until the organiser saves their own): friendly shooting per person with one photographer: 500,000 ₫ for 2 people, 400,000 ₫ for 3, 300,000 ₫ for 4–6, 250,000 ₫ from 7; a table gives each group size its own price for 1, 2 and 3 photographers (first prices: +100,000 ₫ per person for each one), and one amount covers each photographer after the third; model shoot, a table by number of photographers and 1, 2 or 3 models, per photographer with one model: 1,200,000 ₫ with 1 photographer, 600,000 ₫ with 2, 400,000 ₫ with 3, 300,000 ₫ with 4, 280,000 ₫ with 5–6, 260,000 ₫ with 7–8, 240,000 ₫ from 9, +200,000 ₫ per photographer for each extra model; dress 100,000 ₫. Paid out: 500,000 ₫ per model, 300,000 ₫ per photographer on a friends' shoot. The admin's **Sales** tab shows, per event and request, what customers pay, what models or photographers receive and what the organiser keeps.
- **Payment and last-minute rules:** customers pay two days before (the admin marks payments as received; there is no online payment yet). On public pro events the price goes down for everyone as photographers join, until the payment day. With fewer than 4 photographers, each one is asked three days before: accept the new price or cancel for free, on their own `/booking/…` page. After the payment day only events with enough people take more, at +50,000 ₫; booking closes 24 hours before the start. At most 6 photographers per model: a seventh asks to join, everyone already booked (models too) is told, and the person is added only when all say yes.
- **Emails** (`mail.mjs`): sent from the owner's own mailbox once it is entered in Admin, Sales (sending address, app password, address for the owner's alerts). Without it, people get phone alerts if they turned them on, and the admin has ready messages to copy.
- **Terms for models** (`/terms`): photos only, no nudity, no other service. Accepted at registration, with the date kept. A lawyer should review them.
- **Model photoshoot** (`/model-shoot`): anyone chooses models from their photos and sends a request, without an account. Each model gets an invitation and answers yes or no; the organiser sees the answer, and so does the person who asked if they were signed in. Models' names, photos and Instagram are public, never their phone or email.
- **My last shoot**: a self-scrolling carousel that credits the place, photographer and models. Demo entries have blurred names; each real shoot takes the place of one.
- **Organiser's page** (`/admin`): requests, sign-ups, events, photo upload from a phone, replacing any picture on the website, choosing the photos inside the eye, and choosing the home design (V1 with the big gold eye and a background that changes with each shutter cycle, V2 without, V3 with a woman's black eye, a light-blue shutter and a background that changes with each shutter cycle).

It is not a payment system: nobody pays online yet. The events, shoots and profiles marked "Sample" are illustrations.

## SO WHAT

*Draft, to be validated.*

- Photographers get models, places and portfolio work for one entry price.
- Models and venues are named and linked, so they promote themselves when they share.
- Friends get an organised day without having to find anyone.

Business model options are in [docs/PLAN.md](docs/PLAN.md).

## HOW

- `server.mjs`: Node.js, no dependencies. Prices are decided here (`PRICE`).
- `public/app.js`, `public/style.css`: the pages and all texts in both languages.
- `public/admin.html`: the organiser's page.
- `public/sound.mjs`: the shutter sound on the home page (`public/shutter.wav`, a real SLR recorded by Smial, Wikimedia Commons, CC0; it starts after the visitor's first click, and has a mute button).
- `public/eye.mjs`: the eye and its shutter. Preview a home design with `/?ui=v1`, `v2` or `v3`.
- `public/sw.js`: phone alerts (Web Push, no outside account). The keys are made on first start in `data/push-key.json` and `data/member-secret.txt`: keep them in the backup, or members must turn alerts on and sign in again.
- `public/slots.mjs`: every picture spot on the site. The admin's replacements are kept in `data/`, so a deploy never overwrites them.
- `public/data/venues.json`: the venues. `public/data/photos.json`: photo credits.
- `data/`: requests, sign-ups, uploaded photos and the password. Never committed. Back it up.
- Admin login: `echo 'password' | node server.mjs set-admin <username>`. Stored hashed in `data/admin.json`, never in the code.
- Settings: `PORT`, `HOST`, `DATA_DIR`, `ADMIN_PASSWORD`.
- Map: Leaflet with OpenStreetMap tiles. Fonts: Phudu and Be Vietnam Pro, both open licence.

**Limitations**

- New requests appear on the organiser's page; no e-mail or Zalo alert is sent yet.
- Many cafés have no photo, because none with a free licence was found.
- Nhâm's photos (@nham.coffee) belong to the café. They are not in this repository nor online until it gives permission.
- Hours, permissions and venue fees must be confirmed with each venue.
- OpenStreetMap's free tiles suit light traffic. A busy site needs a paid tile provider.

**Scale-up plan (draft)**: Ho Chi Minh City first, then Hà Nội, Hội An and Đà Lạt with a local organiser in each.

**Online**: https://saigonphotoshoot.15-237-116-247.sslip.io on the Paris server, beside MamaBoon but separate from it.

- `./deploy-paris.sh` tests, installs the new version in the free slot (4401 or 4402), checks it, then switches. The site never goes offline.
- `./deploy-paris.sh rollback` returns to the previous version.
- Data: `/var/lib/saigon-photo-shoot`, backed up at each deploy in `/var/backups/saigon-photo-shoot`.
- Nhâm's photos are left out online until the café agrees. After that: `WITH_NHAM=1 ./deploy-paris.sh`.

## WHAT NOW

Requirements: Node.js 20 or newer.

```bash
git clone git@github.com:Sherlock2019/saigonphotoshoot.git
cd saigonphotoshoot
./start.sh          # http://localhost:4400
./start.sh stop
node test.mjs       # tests
```

First things to try: request a shoot for four friends with dresses, open `/admin` (user `admin`, password in `data/admin-password.txt`), confirm it, then upload a photo.

Investors: *amount and use of funds to be defined.*

## WHAT NEXT

- **Now**: first real events and photos.
- **Next**: member accounts, online payment (deposit), alerts to the organiser.
- **Later**: the photo map of Vietnam in StreetEye, sharing the same members and venues.

Build it with us: we need photographers, a Vietnamese-speaking organiser and a mobile developer. *Contact link to be added.*
