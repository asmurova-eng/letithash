# Analytics: GTM + GA4

## How it works

```
page → window.dataLayer → Google Tag Manager → GA4
```

- The site never calls GA4 directly. Every event goes into `dataLayer` once, and GTM forwards it to GA4. This prevents duplicate events.
- The GTM ID is set in `config/site.config.json` → `analytics.gtm_id`. While it is `GTM-XXXXXXX`, GTM does not load. Events are still written to `dataLayer`, so you can see them in the browser console with `dataLayer`.
- The GA4 Measurement ID (`G-…`) lives **inside GTM**, in the variable `GA4 Measurement ID`. It is not stored in the repository.

## Current setup
- GTM container: `GTM-NKNVW2N2` (created for this campaign)
- GA4: property **emcd.io web**, stream **emcd.io**, Measurement ID `G-TK6M5N27DJ` — the same property as emcd.io, so the landing → registration path is one journey.
- Filter landing traffic in GA4 reports by **Hostname = letithash.com**.
- Do NOT change Enhanced measurement on the emcd.io stream (it affects the main site). The landing sends its own event names, so nothing is double-counted.
- Cross-domain (GA4 admin): stream emcd.io → Configure tag settings → Configure your domains: `letithash.com`, `emcd.io`; List unwanted referrals: `letithash.com`.

## Setup (once)

1. **GA4**: create a Web data stream for `https://letithash.com`. Copy the Measurement ID `G-XXXXXXXXXX`.
2. **GA4 → Data streams → Enhanced measurement**: turn **off** *Outbound clicks* and *Form interactions*. The site already sends `outbound_click` with more detail, so leaving them on would count each click twice. Keep *Page views* and *Scrolls* on.
3. **GTM**: create a Web container for `letithash.com`. Then go to Admin → Import Container, choose `analytics/gtm-container.json`, workspace *Default*, and select **Merge → Rename conflicting**.
4. In GTM → Variables → `GA4 Measurement ID`, replace `G-XXXXXXXXXX` with your real ID.
5. Copy the container ID (`GTM-XXXXXXX`) into `config/site.config.json` → `analytics.gtm_id`, then commit. You can also set it as a repository Variable named `GTM_ID`.
6. Test with GTM **Preview** on `https://letithash.com` and GA4 **DebugView**. Then click **Submit / Publish** in GTM.
7. **GA4 → Admin → Custom definitions**: create event-scoped custom dimensions for `cta_id`, `cta_location`, `outbound_type`, `click_location`, `language_to`, `tier`, `faq_id`, `section_id`, `page_language`, `social_network`. Create a custom metric for `hashrate_ths`.

## Events

| Event | When | Parameters |
|---|---|---|
| `page_view` | automatic (GA4) | UTM, referrer, device, geo — GA4 collects these itself |
| `cta_click` | click on a CTA button | `cta_id` (header_join, hero_start_mining, prizes_create_account, how_join_campaign, footer_join, mobile_sticky_join, terms_join), `cta_text`, `cta_location`, `link_url` |
| `outbound_click` | any link leaving the site | `link_url`, `link_domain`, `outbound_type` = `emcd_registration` / `emcd` / `social` / `external`, `social_network` (telegram / x / linkedin) |
| `terms_click` | click on the T&C link | `click_location` (faq / footer), `terms_language` |
| `language_select` | language switch | `language_from`, `language_to` |
| `promo_code_copy` | click on Copy | `click_location` (hero / footer / sticky) |
| `tier_calculator` | calculator use (once, 0.8 s after the slider stops) | `hashrate_ths`, `tier`, `method` (slider / example) |
| `faq_open` | an FAQ question is opened | `faq_id` |
| `nav_click` | menu anchor click | `nav_target` |
| `section_view` | a section is ≥35% visible, once per page view | `section_id` (hero, prizes, calculator, how_to_join, timeline, faq, footer) |

Every event also carries `campaign_id` and `page_language`.

A click on a CTA that leads to emcd.io sends **one** `cta_click` (which button was clicked) and **one** `outbound_click` (that the visitor left for EMCD). These are two different measurements, not a duplicate. Count registration clicks by `outbound_type = emcd_registration`, and count clicks per button by `cta_id`.

## What is not a conversion

`cta_click` and `outbound_click` only show **intent**: the person clicked a button. They do not mean the person registered, activated the promo code, or connected hashrate. Do not mark them as campaign conversions.

You can mark `outbound_click` with `outbound_type = emcd_registration` as a GA4 key event, but call it something like "Registration intent".

Real campaign results come from **EMCD product analytics**: promo code activations of `LETITHASH`, connected TH/s, and the 14-day qualification. You can join them to this site's traffic through the UTM tags (see below).

## UTM and attribution to EMCD

- When a visitor arrives, the site saves their UTM tags and click IDs (`gclid`, `fbclid`, `yclid`) for the session. It then adds them to every link to `emcd.io`. The `promo=LETITHASH` parameter is kept.
- If the visitor arrived without UTM tags, the links get the defaults from `analytics.utm_defaults`: `utm_source=letithash.com&utm_medium=referral&utm_campaign=let_it_hash`. EMCD analytics will then see that the traffic came from this site.
- **Cross-domain (optional)**: this only works if emcd.io uses **the same** GA4 property. In that case, go to GA4 → Data stream → Configure tag settings → Configure your domains and add `letithash.com` and `emcd.io`. gtag will then add `_gl` to the links, and the session will continue on emcd.io. If emcd.io uses a different GA4 property, the UTM tags above do the job.
- **Check with EMCD's product/BI team**: does emcd.io keep `utm_*` and `promo` through registration, and does it save them to the user account? Without that, nobody can link a registration to its traffic source.

## Consent (Consent Mode v2)

- The defaults live in `config/site.config.json` → `consent`.
- In the countries listed in `denied_regions` (EU/EEA, UK, CH), analytics cookies stay off until the visitor clicks Accept. GA4 still receives cookieless pings and models the data.
- Everywhere else, analytics is on by default. The banner still lets the visitor decline (`banner: "all"`). Set `banner: "none"` to hide the banner.
- **The final choice is for EMCD Legal.** Also add the privacy policy link to `consent.privacy_policy_url`.
