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
7. **GA4 → Admin → Custom definitions**: create event-scoped custom dimensions for `cta`, `language`, `cta_location`, `outbound_type`, `click_location`, `language_to`, `tier`, `faq_id`, `section_id`, `page_language`, `social_network`. Create a custom metric for `hashrate_ths`.

## Events

Event names and parameters of the original letithash.emcd.io landing are kept (it sent `sign_up_click` to the same GA4), so reports continue without a break.

| Event | When | Parameters |
|---|---|---|
| `page_view` | automatic (GA4) | UTM, referrer, device, geo — GA4 collects these itself |
| `sign_up_click` | click on any registration button | `cta` (header, hero, prizes, how_it_works, footer_cta, mobile_sticky, terms — same naming as the original), `language`, `link_url`, `cta_location`, `cta_text` |
| `outbound_click` | other links leaving the site (social etc.) | `link_url`, `link_domain`, `outbound_type` = `social` / `emcd` / `external`, `social_network` |
| `terms_click` | click on the T&C link | `click_location` (faq / footer), `language` |
| `language_select` | language switch | `language_from`, `language_to` |
| `promo_code_copy` | click on Copy | `click_location` (hero / footer / sticky) |
| `tier_calculator` | calculator use (once, 0.8 s after the slider stops) | `hashrate_ths`, `tier`, `method` (slider / example) |
| `faq_open` | an FAQ question is opened | `faq_id` |
| `nav_click` | menu anchor click | `nav_target` |
| `section_view` | a section is ≥35% visible, once per page view | `section_id` |

Every event also carries `campaign_id` and `page_language`. One click = one event (a registration click sends only `sign_up_click`).

`sign_up_click` is a click, not a registration, promo activation or participation — those come from EMCD (emcd.io GA4 events and product analytics by promo code `LETITHASH`).

## UTM and attribution to EMCD

Same scheme as the original landing (`config/site.config.json` → `analytics.utm`):

| Parameter | Value |
|---|---|
| `promo` | `LETITHASH` |
| `utm_source` | visitor's own `utm_source`, otherwise `landing` |
| `utm_medium` | visitor's own `utm_medium`, otherwise `website` |
| `utm_campaign` | always `let_it_hash_2026` |
| `utm_content` | button (`hero`, `header`, `prizes`, …); if the visitor arrived with `utm_content`, it is appended: `hero__tg_ru_launch` |
| `utm_term`, `utm_id`, `ref`, `gclid`, `fbclid`, `yclid` | passed through |

The visitor's tags are remembered for the whole session (also after changing language or opening T&C).
Cross-domain: same GA4 property as emcd.io — add `letithash.com` and `emcd.io` in the emcd.io stream → Configure tag settings → Configure your domains; add `letithash.com` to List unwanted referrals.

## Consent (Consent Mode v2)

- The defaults live in `config/site.config.json` → `consent`.
- In the countries listed in `denied_regions` (EU/EEA, UK, CH), analytics cookies stay off until the visitor clicks Accept. GA4 still receives cookieless pings and models the data.
- Everywhere else, analytics is on by default. The banner still lets the visitor decline (`banner: "all"`). Set `banner: "none"` to hide the banner.
- **The final choice is for EMCD Legal.** Also add the privacy policy link to `consent.privacy_policy_url`.
