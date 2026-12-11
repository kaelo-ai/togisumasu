# 10. Pricing and cost per user

*What Togi costs today, what a learner costs at scale, how to get paid in South Africa, and whether R59 a month works. 11 December 2026 (SAST). All prices read from official pages on this date unless marked otherwise.*

*Added to the handover pack on 11 December 2026 as the pricing and cost study announced in `09` §2. The study is reproduced below as written, including its assumptions, sources, recommendations and unverified items; the only change is that references to `model.py` now point to [`assets/pricing-model.py`](assets/pricing-model.py), reprinted in the appendix. **Status: the study is done, but the price is not decided by Kaelo.** Its recommendation is to keep R59/month as the headline price, with term and annual passes (§5.5). The open decisions for Kaelo are listed in §5.6.*

# Summary

- **Cost is not the risk. Collecting money and converting free users are.** Hosting, email and AI together cost about **R0.09 to R0.56 per active learner per month** (R0.09 at 100k users, R0.56 at 100 users). A paid learner using 40 AI explanations a month costs about **R0.61 in AI** on the model Togi uses today.
- **Togi today costs almost nothing.** The Fly machine is a 256 MB shared-cpu-1x in Johannesburg, about **R50 a month at most** if it never stopped, with a 1 GB volume. His personal Fly organisation also gets $5 of free usage a month. His actual Fly invoice isn't visible to me, so that is an estimate.
- **R59 a month works.** At a realistic payment mix, Kaelo keeps about **R54 of each R59** (about 91%) after payment fees and AI. At 5% and 10% conversion, the margin after infrastructure is **72% to 90% of gross** from 100 to 100k users (table 5).
- **Break-even is tiny.** About **1 paid user at 100 users, 4 at 1k, 19 at 10k, and 170 at 100k.** That equals 0.2% to 1% conversion.
- **Fees depend heavily on the rail.** Card via PayFast is 7.6% of R59. Pay-by-bank or Capitec Pay via Ozow is 1.9%. Store billing is 15% of the ex-VAT price. Weekly or daily micro-payments are only viable on bank or airtime rails, not cards (a R15 card payment loses 19% to fees).
- **R59 sits at the low end of the market.** Competing matric apps charge R49 to R150 a month, and Siyavula Practice and Mindset are free.
- **Recommendation:** keep **R59/month** as the headline, with cheaper effective rates for term and annual passes. Launch on PayFast plus Ozow (Capitec Pay recurring) plus Google Play Billing (which supports airtime). Don't build direct carrier billing or M-Pesa yet. Details in sections 5 and 6.

All rand figures use **US$1 = R17.56** (reference rate 11 Dec 2026, [EBNewsDaily](https://www.ebnewsdaily.co.za/2026/12/11/rand-exchange-rates-today-usd-gbp-eur-and-aud-on-11-december-2026/)).

# 1. Togi's real cost structure today

What I checked (read-only): `fly.toml`, `ai.js`, `email.js`, `server.js` in the repo on the Mac. I also ran `fly status`, `fly scale show`, `fly machine list`, `fly volumes list`, `fly secrets list` (names only) and `fly logs --no-tail` for app `togisumasu`. I didn't deploy, restart or change anything, and I printed no secret values.

| Item | What it is | Monthly cost |
|---|---|---|
| App server | One Fly Machine, `shared-cpu-1x`, **256 MB**, region `jnb`, plus 512 MB swap. Running, version 44. `auto_stop_machines = "stop"` and `min_machines_running = 0`, so it sleeps when idle. | Fly's list price is $2.19/month at 256 MB in its cheapest regions. Fly's own region table puts Johannesburg at **1.30×** that, so **about $2.85 (R50)** if it ran all month. It costs less when it sleeps. |
| Database | **SQLite** (`node:sqlite`) on one **1 GB encrypted volume** (`togisumasu_data`, mounted at `/data`). Only one machine can write to it. The local dev DB file is about 5 MB. | Volume: **$0.15 (R3)**. Snapshots: the first 10 GB are free. |
| Bandwidth | Fly charges for traffic leaving Africa at **$0.12/GB**, six times North America. The server sets no compression: the home page is 95 KB uncompressed, and the whole `public/` folder is about 0.92 MB. | A few cents at today's traffic. |
| Email | **Resend** HTTP API for verify, reset and welcome emails. | Free plan: **$0**, 3,000 emails a month, 100 a day. |
| AI tutor | "Explain my mistake". **Live provider: DeepSeek, model `deepseek-flash`**, with a limit of 30 per user per day. This comes from the startup log line, not from any secret. `LLM_MAX_TOKENS` and `LLM_DAILY_LIMIT` aren't set, so the code defaults apply: **700 max output tokens**, **30 per user per day**, 30 s timeout. | Pay-as-you-go. A typical explanation costs about **R0.015**. |
| Domain | `kaelom.xyz` | Not visible to me. |

**Fly's Free plan:** Fly's pricing page says a personal organisation gets $5 of usage a month once a card is on file. Kaelo's organisation is "personal", so the invoice is probably **$0**. I can't see his billing page, so this is an estimate from published prices. The `fly.toml` comment says the same.

**The AI prompt:**

- **System prompt:** 2,939 characters (522 words), about **750 tokens**.
- **User message:** course, topic, learner state, prerequisites, examiner-reported errors, the question (up to 1,500 characters), the answer, the worked solution (up to 2,500 characters) and the student's answer. About 700 tokens typically.
- **Output:** the prompt asks for under 170 words with LaTeX, so about 350 tokens. The cap is 700.

The live DB logs real token counts per call (`input_tokens`, `output_tokens` in `ai_explanations`), but it is admin-only and I didn't read it. The local dev DB has no AI rows. **Replace my token estimate with Togi's real averages from the admin AI log.**

| Profile | Input tokens | Output tokens |
|---|---|---|
| Typical (my estimate) | 1,500 | 350 |
| Heavy (long question and solution, answer cut at the cap) | 2,500 | 700 |

**Three findings worth acting on:**

1. **Thinking-mode risk.** The code only turns DeepSeek's thinking mode off when the base URL is the `/anthropic` one. If the live `LLM_BASE_URL` is plain `https://api.deepseek.com`, the model may "think" and burn output tokens, up to the 700 cap. I can't see the URL, since it's a secret. The admin log's `output_tokens` column shows whether this is happening.
2. **No compression.** Cheap-phone users on R63 to R76 per GB of data pay for every uncompressed kilobyte, and Fly charges Kaelo $0.12/GB at the other end. Compression, caching and offline support (a service worker) are the cheapest wins for Dipalo.
3. **Daily AI cap only.** A 30-per-day limit allows 900 explanations a month. With a premium model that exceeds the price of a subscription (section 2). Dipalo needs a **monthly** cap too.

# 2. Cost per user model

## 2.1 AI cost per explanation

All prices per 1M tokens, read 11 Dec 2026.

| Model | Input | Output | Typical (1,500 in, 350 out) | Heavy (2,500 in, 700 out) |
|---|---|---|---|---|
| **DeepSeek Flash (live)**, peak hours, no cache | $0.30 | $1.20 | **R0.015** | R0.028 |
| DeepSeek Flash, off-peak (half price) | $0.15 | $0.60 | R0.008 | R0.014 |
| Gemini 3.5 Flash-Lite | $0.30 | $2.50 | R0.023 | R0.044 |
| Claude Haiku 5.5 * | $0.10 | $0.50 | R0.007 | R0.014 |
| Claude Haiku 4.5 (the repo's `anthropic` default) | $1.00 | $5.00 | R0.057 | R0.105 |
| Claude Sonnet 5.5 * | $2.00 | $10.00 | R0.148 | R0.274 |

\* Anthropic says models from 4.7 onward produce about 30% more tokens for the same text. I added 30% to the token counts for these two.

Sources: [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing) (cache hits are about 50 times cheaper, and the 750-token system prompt is identical every time, so real input cost should be lower), [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing). Gemini 3.8 Flash is $0.75 in and $3.75 out until 31 Dec 2026, then doubles. I left it out. OpenAI's pricing page was in the fetch but its tier tabs didn't render clearly, so I didn't use any OpenAI figures.

**AI cost per paid user per month, on the live model (DeepSeek Flash, peak):**

| Explanations per month | Cost |
|---|---|
| 15 | R0.23 |
| **40 (my base case)** | **R0.61** |
| 100 | R1.53 |
| 900 (30 a day, every day, a hard ceiling) | R13.75 |

The 40-a-month base case is my assumption, not data. On Haiku 4.5 it is R2.28, and on Sonnet 5.5 it is R5.94. Even at 900 heavy explanations a month, DeepSeek costs R25. So AI only breaks the margin if a premium model is combined with a loose usage cap.

## 2.2 Infrastructure per scenario

**Assumptions** (not measured):

- "Users" means monthly active learners.
- Fly compute prices are the published list prices multiplied by Fly's Johannesburg markup of 1.30× (from Fly's own region table).
- Traffic is **15 MB per active user a month** at $0.12/GB (Africa egress). This is my guess for today's uncompressed app, and compression would cut it a lot.
- **1.5 emails per user per month** (signups, resets, receipts).
- The database stays on SQLite on one machine up to 10k users. At 100k users it moves to **Fly Managed Postgres Starter** ($72/month plus $0.28/GB) and two `performance-2x` app machines. That choice is my assumption for headroom. I haven't tested the load.

| Users | App and database | Email (Resend) | Bandwidth | **Total per month** | Per active user |
|---|---|---|---|---|---|
| 100 | 256 MB machine + 1 GB volume: $3.00 | $0 (free) | $0.18 | **$3.18 (R56)** | R0.56 |
| 1,000 | 1 GB machine ($6.70 × 1.30) + volume: $8.88 | $0 (free) | $1.80 | **$10.68 (R188)** | R0.19 |
| 10,000 | `shared-cpu-2x` 2 GB ($13.39 × 1.30) + 5 GB volume: $18.20 | $20 (Pro, 50k emails) | $18 | **$56.20 (R987)** | R0.10 |
| 100,000 | 2 × `performance-2x` + Managed Postgres Starter + 50 GB: $258 | $80 (Pro $35 + overage at $0.90 per 1,000) | $180 | **$518 (R9,096)** | R0.09 |

Sources: [Fly pricing](https://fly.io/docs/about/pricing/), [Fly Managed Postgres](https://fly.io/docs/mpg/), [Resend pricing](https://resend.com/pricing?product=transactional) (Free 3,000 a month and 100 a day, Pro $20 for 50,000, Pro $35 for 100,000, overage $0.90 per 1,000; confirmed against Resend's pricing text and quota docs).

**Bandwidth is the biggest line at 100k users.** It costs more than the compute. Compression and a CDN would cut it. For comparison, 15 MB costs a learner about R1 of mobile data (section 4), so data cost matters more to the learner than to Kaelo.

**Other costs I left out:** app-store developer fees, domain, support time, Kaelo's own time, marketing, legal and company registration, and chargebacks. None of these are infrastructure, but at small scale they can easily exceed it.

## 2.3 App-store fees

These matter only if Dipalo ships through Google Play or the App Store.

- **Google Play, South Africa today:** 15% on auto-renewing subscriptions. Non-gaming apps can also offer user-choice billing, which cuts that by 4 points to **11%** ([Play Console help](https://support.google.com/googleplay/android-developer/answer/13821247)).
- **Change on 31 Dec 2026:** Google's new fee structure reaches South Africa then. Recurring subscriptions would be **10% plus a billing fee**. The billing fee is 5% in the markets already launched, and the South African figure isn't announced ([Google](https://support.google.com/googleplay/android-developer/answer/16954621?hl=en), [Airbridge summary](https://www.airbridge.io/en/app-pricing-guide/south-africa)). Plan for 15%.
- **Apple:** 15% under the Small Business Program (up to $1M of proceeds a year). Otherwise 30% in a subscriber's first paid year and 15% after.
- **Google Play carrier billing:** Google lists direct carrier billing in South Africa for **Vodacom, MTN and Telkom** (not Cell C) ([Google Play Help](https://support.google.com/googleplay/answer/2651410?co=GENIE.CountryCode%3DZA&hl=en), [Vodacom](https://www.vodacom.co.za/vodacom/shopping/v/pay-with-google-play)). Learners with no card can pay for a subscription from airtime or a phone bill, and Google handles the operator.
- **A web app (PWA) avoids store fees** but also loses store billing, including the airtime option.

## 2.4 VAT

South Africa's compulsory VAT registration threshold rose to **R2.3 million** of annual turnover from 1 April 2026 ([SARS](https://www.sars.gov.za/faq/what-is-the-new-threshold-for-vat-registration/)).

- At R59 a month, Kaelo crosses it only at around 3,300 paid users.
- **In my scenarios, only the 100k users case (5,000 or 10,000 paid) needs VAT.** I treat the R59 as VAT-inclusive from there, so each R59 becomes R51.30 before fees.
- Below the threshold, he keeps the full R59 minus fees. He can register voluntarily (a SARS search summary gives R120,000 of prior-year turnover as the voluntary threshold; I didn't open that page), but he'd then owe VAT on every sale. A VAT-registered company can claim VAT back on its costs, including the 15% VAT on fees.
- I count the VAT on payment fees as a cost.

# 3. Payment rails for South Africa and wider Africa

All fees are as published, **excluding VAT** (add 15% on the fee). Checked 11 Dec 2026.

| Rail | Fees | Recurring subscriptions | Card needed? | Fit for learners without cards |
|---|---|---|---|---|
| **PayFast** ([fees](https://payfast.io/fees/)) | Card 3.2% + R2. Instant EFT 2% (min R2). Capitec Pay 2% (min R2). SnapScan and Zapper 3.5% / 3.2% + R2. MukuruPay (cash) 3.5% + R6. Immediate payout 0.8% (min R14). Pays out to a SA bank account. | Yes, **card only** (subscriptions and tokenisation, daily to annual, minimum R5). **Instant EFT and Capitec Pay are one-off only** ([PayFast docs](https://developers.payfast.co.za/)). | For subscriptions, yes. | Medium. One-off bank payments work, but renewing means the learner pays again each time. |
| **Yoco** ([fees](https://support.yoco.help/en/articles/270145-all-about-yoco-plans-and-fees)) | Online card 2.95% + R2 (2.75% above R50k a month). R199 one-off sign-up if no card machine. | **No.** Yoco's own FAQ says its gateway doesn't support subscriptions ([JWD summary](https://www.jwd.co.za/recurring-payments-subscriptions-south-africa/)). Payment links are single use. | Yes | Poor for Dipalo. Fine for one-off sales. |
| **Peach Payments** ([fees](https://www.peachpayments.com/fees/)) | Local 3-D Secure card 2.95% + R1.50. Recurring or non-3DS card 3.5% + R1.50. Pay by Bank and Capitec Pay 1.5% + R1.50. No monthly fee on Growth. **Card storage for subscriptions costs R200 a month plus R3 per card** ([review](https://paymentreview.com/reviews/peach-payments/)). | Yes (card tokens). | For subscriptions, yes. | Medium. The R200 monthly fee is more than all revenue at the smallest scale. |
| **Paystack** ([SA fees](https://paystack.com/za/pricing)) | Local cards 2.9% + R1 (R1 waived under R10). Capitec Pay and Ozow EFT 2%, no flat fee. International 3.1% + R1. No monthly fee. Payout in 2 working days. | Yes for cards. **Ozow EFT and Capitec Pay are one-off only** ([letsgetpaid](https://letsgetpaid.co.za/blog/instant-eft-cards-highlevel)). Also covers Nigeria, Ghana, Kenya and more. | For subscriptions, yes. | Medium. It is the natural choice if Dipalo expands in Africa. |
| **Ozow** ([pricing](https://www.ozow.com/pricing)) | Card 2.85%, min R1. **Pay by Bank, Capitec Pay, Nedbank, Absa Pay and PayShap 1.5% (min R1).** **Capitec Pay variable recurring payments 1.5% (min R1).** Vouchers 4.5% (low risk) or 6% (high risk). Buy now pay later 4.99% + R4. Next-day settlement. | **Yes, via Capitec Pay recurring**, with no card. Other bank payments are one-off. | **No** | **Best.** Cheapest fees, and Capitec is the bank most learners and parents already use. I'd confirm onboarding rules, limits and the recurring approval flow with Ozow. |
| **SnapScan** ([merchant](https://www.snapscan.co.za/merchant)), **Zapper** ([pricing](https://www.zapper.com/pricing/)) | SnapScan about 2.55% to 2.95%. Zapper Basic 2.9%, Business 2.5% plus R220 a month. (From search summaries of those pages, not opened individually.) | No (QR, one-off). | No (linked to a bank account) | Good for one-off or in-store payments. |
| **Airtime or carrier billing, direct (DOB)** | **Not published.** Operators keep a negotiated share of each charge. Old Vodacom terms kept 24.5% of prepaid content charges ([MyBroadband](https://mybroadband.co.za/news/cellular/361559-how-much-mobile-networks-make-from-wasp-sms-charges.html)). Current premium SMS examples show operators keeping 85% to 97%. I couldn't find a current subscription rate. | Yes, but you need a WASP or aggregator, WASPA membership and operator-confirmed double opt-in ([WASPA](https://waspa.org.za/press_release/mtncell-c-launch-double-opt-in-system-for-wasps/)). | **No** | Excellent for access, but slow and costly to set up, with high consumer-protection scrutiny. **Use Google Play's version first.** |
| **Vouchers** | **Ozow** voucher redemption 4.5% (low risk). **1Voucher via Flash 2.5%** ([Flash](https://flash.co.za/news/customers-can-use-1voucher-as-payment)). OTT's merchant rate wasn't published in what I found. 1Voucher is a 16-digit PIN bought with cash at retail ([Netcash](https://netcash.co.za/services/payment-gateway/payment-methods/flash-1voucher/)). | **No.** Each voucher is a prepayment, so it fits term and weekly passes. | **No** | **Very good for cash-only households.** It needs a retail point and a voucher PIN screen, but costs more per sale than Capitec Pay. |
| **Google Play Billing** | 15% today. 11% with user-choice billing. Roughly 10% + billing fee after 31 Dec 2026 (see 2.3). | Yes | No: supports **airtime on Vodacom, MTN and Telkom**, as well as cards and gift cards. | **Best way to reach card-less Android learners** and it handles tax and refunds. Costs the most per sale. |
| **Apple App Store** | 15% (Small Business Program). | Yes | Yes, usually. | Low priority for this audience. |
| **M-Pesa and other mobile money (later markets)** | Paystack Kenya M-Pesa 1.5% ([Paystack](https://support.paystack.com/en/articles/2130306)). Safaricom's own Lipa na M-Pesa Buy Goods rate is 0.55% (capped at KES 200) above KES 500, and free below ([Safaricom](https://www.safaricom.co.ke/personal/voice/pata-more/pata-more-na-pochi-la-biashara), [Tuko](https://www.tuko.co.ke/business-economy/634864-safaricom-cuts-m-pesa-transaction-charges-businesses-august-2026/)). Ghana 1.95%, Nigeria cards 1.5% + NGN100 (waived under NGN2,500, capped at NGN2,000). | Mostly push-and-approve each time, not true auto-renew. | No | Essential in East and West Africa, not relevant for South Africa. Paystack covers most of it with one integration. |

**Fee per R59 payment, including VAT on the fee:**

| Rail | Fee | % of R59 |
|---|---|---|
| Ozow Capitec Pay or Pay by Bank | R1.15 | 1.9% |
| Paystack Capitec Pay or Ozow EFT | R1.36 | 2.3% |
| Flash 1Voucher | R1.70 | 2.9% |
| SnapScan / Zapper | about R2.00 | 3.4% |
| PayFast Instant EFT | R2.30 | 3.9% |
| Peach Pay by Bank | R2.74 | 4.6% |
| Ozow voucher | R3.05 | 5.2% |
| Paystack card | R3.12 | 5.3% |
| Peach card (recurring) | R4.10 | 6.9% |
| Yoco card | R4.30 | 7.3% |
| PayFast card | R4.47 | 7.6% |
| Google Play (15% of the ex-VAT price) | about R7.69 | 13% |

**The fixed fee decides weekly or daily plans.** A R15 payment loses **7.7%** on Ozow Capitec Pay, 13.2% on Peach Pay by Bank, and **19%** on a PayFast card. A R5 payment loses 23% on Ozow and 50% on a PayFast card. Daily or weekly micro-payments only make sense on bank rails, vouchers (prepaid in bigger amounts), or airtime.

**Recommended mix**

1. **Launch (web or PWA):**
   - **PayFast** for card subscriptions and one-off Instant EFT. It is the easiest to integrate and has no monthly fee.
   - **Ozow Capitec Pay recurring** for card-less monthly renewals, the cheapest fees. Verify onboarding before relying on it.
   - **Vouchers** (1Voucher or Ozow) for cash households, sold as term or exam-season passes rather than monthly.
2. **Android app:** **Google Play Billing**, mainly because it unlocks airtime billing for card-less learners. Price it so that the 15% fee still leaves a margin (it does, section 5).
3. **Later:**
   - **Paystack** when Dipalo reaches Kenya, Nigeria or Ghana.
   - **Direct carrier billing** only when volume justifies an aggregator.
   - **Peach** if volume grows and card storage at R200 a month stops mattering.
4. **Skip:** Yoco (no recurring), and Apple unless there's iOS demand.

My assumed launch mix for the margin calculations: **40% bank pay (Ozow), 30% card (PayFast), 15% vouchers (Ozow), 15% store billing**. That gives a blended net of **R54.43 per R59** when not VAT-registered and **R47.89** when VAT-registered. This mix is an assumption. A real mix is only known after launch.

# 4. Price benchmarks and affordability context

**What South African learners and parents pay for comparable products** (checked 11 Dec 2026):

| Product | Price | Source and note |
|---|---|---|
| **Siyavula Practice** | **Free for learners.** Teachers pay R2,050 (Essentials) or R6,199 (Advanced) a year, excl. VAT, per teacher and subject. | [Siyavula](https://www.siyavula.com/pricing/teachers) |
| **Mindset Learn** | Free | Via a search summary only. |
| **Vodacom e-School** | Free, zero-rated on Vodacom. Siyavula is zero-rated on MTN and Cell C. | [Vodacom](https://now.vodacom.co.za/brand-with-a-purpose/mobile-education-for-the-nation/), [Siyavula help](https://help.siyavula.com/en/article/understanding-zero-rated-access-to-siyavula-1uzpw2f/) |
| **Hlayiso** | from **R49/month** | [hlayiso.com](https://www.hlayiso.com/faq), via a search summary. I couldn't open the price myself. |
| **FUNDA** | R100/month for 2 subjects, **R150/month unlimited**. 5 free days, no card. | [fundafun.com](https://www.fundafun.com/) (I read this on the page) |
| **ExamAce (AI tutor)** | **R150/month** per subject. R190 for all three subjects as a promo. | [examace.co.za](https://www.examace.co.za/) (read on the page) |
| **Matric360 Learn** | Free tier. **R149/month** for 1 subject, R249 for 2, R300 for 3. | [matric360learn.co.za](https://matric360learn.co.za/) (read on the page) |
| NBM Maths Grade 12 | Snippet said R50/month. The page I opened showed an R499 payment reference. **Unclear**, treat as unverified. | [nbmmaths.co.za](https://nbmmaths.co.za/grade12-app/) |
| **Eduvate** | R299/month standard, R499 premium. | Search summary only. |
| **Brainline** (full online school) | **R49,850 a year** for Grade 12, or R7,850 a year per subject. | [Brainline](https://www.brainline.com/grades/grade-12-comprehensive) |
| **Snapplify** | Students aren't priced publicly. Engage Basic is free, Enterprise R250 per user a year. | [Snapplify](https://education.snapplify.com/engage-pricing/) |
| **Khanmigo** | **$4 a month ($44 a year)**, about R70 and R770. Free for teachers. A US price. I didn't confirm a South African price. | [Khanmigo](https://www.khanmigo.ai/pricing) |
| **Duolingo Super (South Africa)** | **Conflicting.** Price trackers say R179.99 ([itscheaper](https://itscheaper.in/duolingo/south-africa/)) and R99.99 ([regionpricing](https://regionpricing.com/duolingo/south-africa/)). | Third-party trackers, not Duolingo. Check in the app. |
| **Photomath Plus** | R79.99/month | [regiongap](https://regiongap.com/education-pricing/photomath/south-africa/), third-party tracker. |
| **Brilliant Premium** | R219.99/month | [App Price Atlas](https://apppriceatlas.com/subscriptions/brilliant-learn-math-coding-brilliant-premium-monthly/countries/za/), third-party tracker. |
| **GoMyCode-type apps** | **Not verified.** I found no public price. | Gap. |

**Reading the table:** paid SA matric apps charge R49 to R150 a month, usually per subject. Practice-heavy maths is also free (Siyavula, Mindset, e-School), so the paid case must be mastery, exam readiness, offline use and explanations. R59 for the whole platform is **below** most of this. Per subject, ExamAce and Matric360 are 2.5 times higher.

**Affordability context**

- **Data:** the ICASA State of the ICT Sector report (March 2026) puts the 2 GB mobile data basket at **R152 a month, R76 per GB** ([ICASA PDF](https://www.icasa.org.za/uploads/files/The-State-of-the-ICT-Sector-Report-of-South-Africa-31-March-2026.pdf), I checked the line). Current 30-day prepaid examples are R63 to R74 per GB (MTN 1.2 GB for R89, Vodacom 1.5 GB for R95; search summary of an ICASA tariff notification). **R59 buys less than one GB.**
- **Grants:** the child support grant is **R580 per child per month** from April 2026 ([Parliament](https://www.parliament.gov.za/news/social-grants-boosted-government-prioritises-welfare-and-security-r267-trillion-budget)). R59 is about 10% of it.
- **Incomes and jobs:** median household income was about **R7,981 a month** in the Stats SA 2022/23 survey ([Stats SA](https://www.statssa.gov.za/publications/P0100/P01002022.pdf), via a search summary, so not current). Youth unemployment (15 to 24) was **63.6%** in Q3 2026 ([randdesk](https://randdesk.co.za/economy-and-policy/youth-unemployment-third-quarter-2026-what-it-means/), third-party summary).
- **Phones and payments:** prepaid dominates. One survey found 76% of South Africans on prepaid ([GeoPoll](https://www.geopoll.com/resources/south-africa-smartphone-internet-usage/)), and another found many buy data in R50 amounts or less and run low-storage phones (a Medium article, **unverified**). That points to small, frequent, cash or bank-based payments and a small offline-first app.
- **Togi itself:** the home page is about 0.92 MB uncompressed, and 15 MB a month of use is about R1 of data. Compression and offline caching are worth doing before adding features.

# 5. Verdict on R59 a month

## 5.1 Margin by scenario

**Assumptions:** R59 a month, VAT-inclusive. 40 AI explanations per paid user a month, on DeepSeek Flash at the typical token profile. The payment mix is the one in section 3 (R54.43 net per paid user, R47.89 once VAT-registered). Infrastructure and email as in section 2.2. Free users never use the AI. The AI cost covers paid users only.

| Users | Conversion | Paid users | Gross revenue (R/month) | After payment fees and VAT | AI | Infra, email, bandwidth | **Margin** | Margin % of gross |
|---|---|---|---|---|---|---|---|---|
| 100 | 5% | 5 | 295 | 272 | 3 | 56 | **R213** | 72% |
| 100 | 10% | 10 | 590 | 544 | 6 | 56 | **R482** | 82% |
| 1,000 | 5% | 50 | 2,950 | 2,722 | 31 | 188 | **R2,504** | 85% |
| 1,000 | 10% | 100 | 5,900 | 5,443 | 61 | 188 | **R5,195** | 88% |
| 10,000 | 5% | 500 | 29,500 | 27,216 | 306 | 987 | **R25,924** | 88% |
| 10,000 | 10% | 1,000 | 59,000 | 54,432 | 611 | 987 | **R52,834** | 90% |
| 100,000 | 5% | 5,000 | 295,000 | 239,453 (VAT-registered) | 3,055 | 9,096 | **R227,302** | 77% |
| 100,000 | 10% | 10,000 | 590,000 | 478,907 (VAT-registered) | 6,111 | 9,096 | **R463,700** | 79% |

**If the AI runs on a pricier model:** the 10,000 users at 5% case falls from R25,924 to R25,088 on Haiku 4.5 and to R23,262 on Sonnet 5.5. At 100k users at 10%, Sonnet 5.5 would cost R59,353 a month in AI, against R6,111 on DeepSeek. Model choice moves the margin by only a few points, but it matters more at 100k.

**Not in these numbers:** Kaelo's time, marketing, support, failed or reversed payments, refunds, the R200 Peach card fee, and the free users' share of the app's costs beyond infra. Real take-home will be lower. This is a **gross contribution margin**, not profit.

## 5.2 Break-even

Fixed monthly costs divided by about R53.82 contribution per paid user (R54.43 net less R0.61 AI):

| Users | Fixed monthly cost | Break-even paid users | Break-even conversion |
|---|---|---|---|
| 100 | R56 | 1 | 1.0% |
| 1,000 | R188 | 4 | 0.35% |
| 10,000 | R987 | 19 | 0.18% |
| 100,000 | R9,096 | 170 | 0.17% |

At today's scale, **one paying user covers the whole bill.**

## 5.3 Price sensitivity

Blended net after fees and 40 AI explanations, not VAT-registered (same mix):

| Price | Net per paid user | Share of price kept |
|---|---|---|
| R29 | R25.56 | 88% |
| R39 | R34.98 | 90% |
| R49 | R44.40 | 91% |
| **R59** | **R53.82** | **91%** |
| R79 | R72.58 | 92% |
| R99 | R91.28 | 92% |

Unit costs allow almost any price from R29 up. **The price should be set by what learners and parents will pay, not by cost.**

## 5.4 Alternatives to a monthly R59

| Plan | Idea | Fee drag (Ozow Capitec Pay / PayFast card) | Comment |
|---|---|---|---|
| **Daily R3** | Airtime or voucher only | 38% / 80% | Not viable on bank or card. Only airtime or store billing, where the operator's share isn't published. |
| **Weekly R15** | About R65 a month | 7.7% / 19% | Good for cash flow. Only on Ozow, vouchers or airtime. Costs more per month than R59, which is a trade for flexibility. |
| **Monthly R59** | Headline | 1.9% / 7.6% | Auto-renews on Capitec Pay or card. |
| **Term pass R149** | 3 months, about R50 a month | 1.7% / 5.2% | Fits the school year, one prepayment, works with vouchers. |
| **Annual R399 to R499** | About R33 to R42 a month | 1.7% / 4.1% to 4.3% | Cheapest to collect. Hard for households that live week to week. |
| **Family plan** | e.g. R99 for up to 3 learners | Similar to monthly | Siblings and cousins share a phone or data. It lowers revenue per learner but raises reach. Untested. |
| **Exam-season pass** | e.g. Aug to Nov | As term pass | Matric demand peaks before prelims and finals. An idea, not researched. |

If operator billing keeps half, a R59 airtime payment nets R29.50. That is my illustration, not a published rate. Check the real share with an aggregator before pricing airtime plans.

## 5.5 Recommendation

1. **Keep R59 a month as the headline price.** It is below most paid competitors and covers costs at tiny scale. It also leaves room for discounts.
2. **Add a term pass (about R149) and an annual pass (about R399 to R499)** for households that can pay in bulk or with vouchers. These are the cheapest to collect.
3. **Test a weekly price (about R15) on bank, voucher or airtime rails only** to see if it lifts conversion among cash-flow-constrained families. Never on card.
4. **Launch on PayFast (cards and Instant EFT), Ozow (Capitec Pay recurring), vouchers and Google Play Billing.** Skip Yoco. Add Paystack when entering other African markets.
5. **Cap AI per paid user per month** (for example 100 to 150 explanations), keep the AI on a cheap model, and log tokens per call. Don't allow 30 a day on an expensive model.
6. **Fix the data cost first:** compression, caching and offline support. They matter more to learners than anything on the infrastructure bill.

## 5.6 Open decisions for Kaelo

1. **Is R59 per month, per platform, the final headline?** And which discounts: term pass, annual pass, family plan?
2. **Is R59 VAT-inclusive?** Matters only once turnover nears R2.3m a year.
3. **Which launch rails:** the PayFast, Ozow, voucher and Google Play mix above, or something simpler first (for example PayFast only)?
4. **Is Dipalo a web app (PWA), a Play Store app, or both?** This decides whether card-less airtime billing and the 15% store fee apply. Also whether iOS matters.
5. **AI model and cap:** stay on DeepSeek Flash, and set a monthly cap per paid user. Confirm the live `LLM_BASE_URL` and thinking-mode setting.
6. **Weekly or daily plans:** worth a pilot on bank, voucher or airtime rails only?
7. **Airtime billing:** worth pursuing through an aggregator after launch? Needs a rate quote first.
8. **Who is the paying customer?** Parent or learner. This changes the rails (Capitec Pay consent, card on a parent's account) and the marketing.
9. **Research participants and offline subscription validity:** still open from the freemium decisions (he said "not sure" and "AGY will figure it out"). They don't change these numbers.

# 6. Gaps and things I couldn't verify

- **Kaelo's actual Fly bill.** Not visible. Estimated from published prices. I also don't know his domain cost.
- **Real tokens per AI explanation.** Estimated from the prompt. The live admin AI log has the real numbers (and shows if thinking mode inflates output).
- **Live `LLM_BASE_URL`, `LLM_MAX_TOKENS`.** Secrets, values not read. Correction (11 Dec 2026): `fly secrets list` shows `LLM_BASE_URL` and `LLM_MODEL` **are** set (alongside `LLM_PROVIDER` and `LLM_API_KEY`), so the base URL may or may not be the `/anthropic` one; only `LLM_MAX_TOKENS`, `LLM_DAILY_LIMIT` and `LLM_TIMEOUT_MS` are absent, so those use the code defaults (700, 30, 30000). An earlier draft said no such names existed; that was wrong.
- **Usage, bandwidth and conversion assumptions** (40 explanations, 15 MB, 1.5 emails, payment mix, 5% to 10% conversion) are mine. Change them in `assets/pricing-model.py` to re-run.
- **Fly Johannesburg markup of 1.30×** comes from Fly's own pricing page data. Managed Postgres isn't marked up in my numbers, and I'm not sure whether it should be.
- **Direct carrier billing share, OTT voucher merchant rate, Google Play's new South African billing fee, SnapScan and Zapper rates (summaries only), GoMyCode price, Hlayiso and Eduvate prices, Mindset's current zero-rating:** not verified from primary sources.
- **Third-party price trackers** (Duolingo, Photomath, Brilliant) conflict or may lag. Treat as rough.
- **Ozow Capitec Pay recurring:** the fee is published, but I didn't confirm onboarding requirements, per-customer limits or approval flow.
- I didn't verify OpenAI model prices (the tier labels didn't render).


# Appendix: pricing model (`assets/pricing-model.py`)

*The Python model used for the study's calculations, reprinted unchanged. Run it with `python3 assets/pricing-model.py` to reproduce the figures or change the assumptions.*

```python
FX=17.56
J=1.302884615  # jnb markup over iad (Fly pricing page region table)
# ---- LLM per explanation
models={ # name: (in $/M, out $/M, token_factor)
 'DeepSeek Flash (live) peak, cache miss':(0.30,1.20,1.0),
 'DeepSeek Flash off-peak':(0.15,0.60,1.0),
 'Gemini 3.5 Flash-Lite':(0.30,2.50,1.0),
 'Claude Haiku 5.5':(0.10,0.50,1.3),
 'Claude Haiku 4.5 (repo default)':(1.00,5.00,1.0),
 'Claude Sonnet 5.5':(2.00,10.00,1.3),
}
prof={'typical':(1500,350),'heavy':(2500,700)}
print('LLM cost per explanation (USD / ZAR cents)')
llm={}
for m,(i,o,f) in models.items():
    row=[]
    for p,(ti,to) in prof.items():
        usd=(ti*f*i+to*f*o)/1e6
        llm[(m,p)]=usd
        row.append(f'{p}: ${usd:.5f} = {usd*FX*100:.2f}c')
    print(f'{m:40s}',' | '.join(row))
# ---- infra
def infra(n):
    if n==100: return 2.19*J+0.15
    if n==1000: return 6.70*J+0.15
    if n==10000: return 13.39*J+5*0.15
    if n==100000: return 2*66*J+72+50*0.28
def email(n,per=1.5):
    e=n*per
    if e<=3000: return 0
    if e<=50000: return 20
    if e<=100000: return 35
    return 35+ (e-100000)/1000*0.90
def bw(n,mb=15): return n*mb/1000*0.12
print('\nINFRA USD/mo')
for n in (100,1000,10000,100000):
    print(n, 'compute+db %.2f'%infra(n),'email %.2f'%email(n),'bandwidth(15MB) %.2f'%bw(n), 'total %.2f = R%.0f'%(infra(n)+email(n)+bw(n),(infra(n)+email(n)+bw(n))*FX))
# ---- payments per R59
P=59
def fee(kind,price=P):
    v=1.15
    if kind=='PayFast card': return (0.032*price+2)*v
    if kind=='PayFast EFT': return max(0.02*price,2)*v
    if kind=='Peach card recurring': return (0.035*price+1.5)*v
    if kind=='Peach pay-by-bank/Capitec': return (0.015*price+1.5)*v
    if kind=='Paystack card': return (0.029*price+1)*v
    if kind=='Paystack Ozow/Capitec': return 0.02*price*v
    if kind=='Ozow Capitec/PayByBank': return max(0.015*price,1)*v
    if kind=='Ozow voucher': return 0.045*price*v
    if kind=='Flash 1Voucher': return 0.025*price*v
    if kind=='Yoco card (no recurring)': return (0.0295*price+2)*v
    if kind=='SnapScan': return (0.0295*price)*v
    if kind=='Zapper basic': return 0.029*price*v
kinds=['PayFast card','PayFast EFT','Peach card recurring','Peach pay-by-bank/Capitec','Paystack card','Paystack Ozow/Capitec','Ozow Capitec/PayByBank','Ozow voucher','Flash 1Voucher','Yoco card (no recurring)','SnapScan','Zapper basic']
print('\nPayment fee per R59 txn (incl VAT on fee)')
for k in kinds: print(f'{k:28s} R{fee(k):.2f} {fee(k)/P*100:.1f}%')
print('store 15%% of ex-VAT: dev gets R%.2f ; 11%%: R%.2f ; 10%%: R%.2f'%(P/1.15*0.85,P/1.15*0.89,P/1.15*0.90))
print('\nFee drag by price point')
for price in (5,15,29,59,149,199,499):
    print(price, ' | '.join(f'{k} {fee(k,price)/price*100:.1f}%' for k in ['PayFast card','Ozow Capitec/PayByBank','Peach pay-by-bank/Capitec','Paystack card']))
# ---- scenarios
# mix: 40% bank-pay (Ozow Capitec Pay VRP/PayByBank), 30% card (PayFast/Peach avg), 15% voucher (Ozow), 15% store billing (Google Play 11-15%)
def blended_net(price=P, vat_reg=False):
    base = price/1.15 if vat_reg else price
    mix=[(0.40,base-fee('Ozow Capitec/PayByBank')),(0.30,base-fee('PayFast card')),(0.15,base-fee('Ozow voucher')),(0.15,price/1.15*0.85)]
    return sum(w*v for w,v in mix)
print('\nblended net per paid user/mo  not-VAT-reg R%.2f ; VAT-reg R%.2f'%(blended_net(),blended_net(vat_reg=True)))
expl=40
print('\nSCENARIOS (R/month)  expl/paid/mo=%d  typical tokens'%expl)
for conv in (0.05,0.10):
  for n in (100,1000,10000,100000):
    paid=n*conv
    annual_rev=paid*P*12
    vatreg = annual_rev>2_300_000
    net=blended_net(vat_reg=vatreg)
    rev_net=paid*net
    for mname in ['DeepSeek Flash (live) peak, cache miss','Claude Haiku 4.5 (repo default)','Claude Sonnet 5.5']:
        llmc=paid*expl*llm[(mname,'typical')]*FX
        fixed=(infra(n)+email(n)+bw(n))*FX
        margin=rev_net-llmc-fixed
        print(f'conv {conv:.0%} N={n:>6} paid={paid:>6.0f} VATreg={vatreg!s:5} gross R{paid*P:>9.0f} net-after-fees R{rev_net:>9.0f} LLM[{mname[:12]}] R{llmc:>7.0f} infra+email+bw R{fixed:>6.0f} margin R{margin:>9.0f} ({margin/(paid*P)*100:5.1f}% of gross)')
# break-even
print('\nBREAK-EVEN paid users (DeepSeek, 40 expl, not VAT-reg)')
for n in (100,1000,10000,100000):
    fixed=(infra(n)+email(n)+bw(n))*FX
    contrib=blended_net()-expl*llm[('DeepSeek Flash (live) peak, cache miss','typical')]*FX
    print(n, 'fixed R%.0f'%fixed, 'contrib/paid R%.2f'%contrib, 'break-even paid %.1f'%(fixed/contrib))
# per-paid-user LLM budget
print('\nLLM per paid user per month at various usage (R)')
for mname in models:
    print(mname,[ '%d:R%.2f'%(e,e*llm[(mname,'typical')]*FX) for e in (15,40,100,900)])
# worst case daily cap 30/day*30=900 heavy
print('\nWorst case 900 heavy expl/mo')
for mname in models: print(mname,'R%.1f'%(900*llm[(mname,'heavy')]*FX))
# price point for alt plans: net after fee
print('\nAlt plans net (Ozow Capitec / PayFast card)')
for name,price in [('daily R3',3),('weekly R15',15),('monthly R59',59),('term R149',149),('annual R399',399),('annual R499',499)]:
    print(name, 'Ozow net R%.2f (%.1f%%)  PayFast card net R%.2f (%.1f%%)'%(price-fee('Ozow Capitec/PayByBank',price),fee('Ozow Capitec/PayByBank',price)/price*100,price-fee('PayFast card',price),fee('PayFast card',price)/price*100))
# cost per user per month, infra only free users
print('\nper-MAU infra+email+bw R:',[ '%d:R%.3f'%(n,(infra(n)+email(n)+bw(n))*FX/n) for n in (100,1000,10000,100000)])
print('data cost of 15MB at R63-76/GB: R%.2f-R%.2f'%(15/1000*63.33,15/1000*76))
print('Togi first load ~0.92MB uncompressed => R%.3f of data'%(0.92/1000*70))
```
