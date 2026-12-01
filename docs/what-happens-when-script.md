# Emblet Co. ERP: "What happens when…?" Narration script

**Video:** `teaching-video/emblet-what-happens-when.mp4` (12 min 10 s, 23 slides, animated step by step).

**Where the numbers come from.** Every example was performed on an exact copy of our live database, taken on Nov 30, 2026 at about 5:40 pm. The real actions included a POS sale, transfers, a damage write-off, a cycle count, the Red Cliffs order, three returns, completing MO-00171, receiving PO-00241 and the full Cabin Cocoa day. All the before and after numbers are what the system actually produced; none are made up. The live database itself was **not** changed.

> **Numbers will drift.** The nightly simulation adds a business day every night, and a **reset** rebuilds the history for that day. Before the demo, practice with whatever the app shows that day. The *steps, timing and rules* in this script stay the same; only the amounts change.

Each capability follows the same pattern:
1. **Story**: a real example.
2. **Trigger**: the screen and the click.
3. **What happens immediately**: every change, in order.
4. **Before → After**: real numbers.
5. **Ripple effect**: what else updates.
6. **Why**: the business reason.
7. **When it does not happen**: the timing.

Anything the team should fix or explain is marked **⚠ Check this**.


## 0:00 · What happens, and when

**Narration**

This video shows what happens, and when, as someone works in the Emblet Co. E R P, using our real products, locations and numbers from November thirtieth. Each capability gets a story, the click, the changes in order, the numbers before and after, the ripple effects, the reason, and what does not happen yet. Anything to fix before the demo is flagged: check this.

## 0:22 · 1 · Point of Sale · A storefront sale

**Narration**

One. Point of sale. A customer at the Provo storefront buys two Ezra's Embers candles and one Liz's Lavender soap, with ten percent off.

The cashier scans the items and clicks Charge.

The system prices the cart: fifty six dollars, minus five sixty, plus tax, fifty four oh five.

It takes the three units out of the storefront and records their cost at weighted average: ten fifty four.

Then it posts cash, revenue, the discount, sales tax owed, and cost of goods sold. The receipt prints.

Today's sales jump from three fifty to four hundred, and November's gross profit rises about forty dollars.

**On screen**

```text
Story: A customer at the Provo storefront buys 2 Ezra's Embers ($24) and 1 Liz's Lavender soap ($8), with 10% off the order, paid by card.
[TRIGGER] Point of Sale: Scan or tap items → 10% order discount → Charge
— WHAT HAPPENS IMMEDIATELY
1. Prices the cart: $56.00 − $5.60 discount = $50.40, + 7.25% tax $3.65 = $54.05
2. Takes stock out of the Storefront: Ezra 41 → 39 · Liz 25 → 24
3. Records cost at weighted average: Ezra $4.4258 × 2 + Liz $1.6946 = $10.54
4. Posts the money: Cash +$54.05 · Revenue $56 · Discounts $5.60 · Tax owed $3.65 · COGS $10.54 / Finished goods −$10.54
5. Prints receipt R-07196: with the return policy
— BEFORE → AFTER
Before After
Ezra's Embers · Storefront 41 → 39
Liz's Lavender · Storefront 25 → 24
Today's net sales $349.75 → $400.15
Transactions today 12 → 13
Month-to-date net sales $34,554.56 → $34,604.96
Month-to-date gross profit $26,406.07 → $26,445.93
```

## 0:59 · 1 · Point of Sale · Ripple, why, and timing

**Narration**

The ripple: every screen showing storefront stock updates, and Reorder Review still flags the soap as review soon.

Why weighted average? Units on the shelf were made at slightly different costs, so the sale uses the running average, and the receipt freezes it so a return can reverse it exactly.

Nothing is saved until Charge. And if any line would push stock below zero, the whole sale is refused.

**On screen**

```text
— ↯ RIPPLE EFFECT
• Dashboard: today's sales and transactions
• Storefront stock on every POS, Inventory and Sales Orders screen
• Profit & loss and Reports
• Reorder Review: Liz’s Lavender stays “Review soon” (24 vs reorder point 16)
• Returns screen can now find R-07196
[WHY] Each candle on the shelf may have cost slightly more or less to make, so the sale is costed at the running average of everything we hold. The receipt freezes that cost so a later return can reverse it exactly.
[WHEN IT DOES NOT HAPPEN] Nothing is saved until Charge: scanning only fills the cart. If any line would push storefront stock below zero, the whole sale is refused and nothing changes.
```

## 1:23 · 2 · Inventory · Moving, counting and writing off stock

**Narration**

Two. Inventory. Every item is tracked at four locations: the workshop, the warehouse, the Provo storefront, and Q A hold.

The clerk transfers twelve Ezra's Embers to the storefront. Stock moves, value doesn't, so no money is posted.

A Mallow Mal jar is dropped. The adjustment needs a reason code, damaged, so four forty nine goes to write off expense.

The cycle count finds about three pounds less soy wax than the system, and posts the six twenty two difference.

Backorders compare open orders to stock at that location. Summit Ridge wants twenty Cozy Cabin Kits; the storefront has thirteen, so seven are short.

**On screen**

```text
Story: Morning at the shop: the shelf needs 12 more Ezra's Embers, a Mallow Mal jar is dropped, and the monthly count finds 1,068 lb of soy wax.
[TRIGGER] Inventory: Tabs: Transfer · Adjust (reason code) · Cycle count
— WHAT HAPPENS IMMEDIATELY
1. Transfer Workshop → Storefront: Two movements at the same cost · no money posted
2. Damage adjustment, reason DAMAGED: Storefront −1 · write-off expense $4.49
3. Cycle count: system 1,070.96 lb, counted 1,068 → variance −2.96 lb · adjustment $6.22
4. Backorder check (Sales Orders → Backorders): open qty − on hand at that location = short, plus an estimated available date
— BEFORE → AFTER
Before After
Ezra's Embers · Workshop 93 → 81
Ezra's Embers · Storefront 39 → 51
Mallow Mal · Storefront 48 → 47
Soy wax · Workshop (lb) 1,070.96 → 1,068
Write-offs + adjustments (Nov) $881.29 → $891.99
Summit Ridge: Cozy Cabin Kit need 20 → 13 on hand · 7 short
```

## 2:00 · 2 · Inventory · Ripple, why, and timing

**Narration**

The ripple: the profit and loss shows the write off and adjustment, and valuation updates by location.

Why reason codes? Every lost unit becomes an explainable expense, so shrink and breakage are reported separately.

A transfer never changes profit. The estimated date comes from the earliest open purchase or production order, or else today plus lead time.

Check this: the estimate ignores stock at other locations, and it can point to a production order that can't actually start.

**On screen**

```text
— ↯ RIPPLE EFFECT
• Storefront count on POS updates live
• Write-offs and inventory adjustments lines in the P&L
• Inventory valuation by location
• Reorder status uses total on hand, but excludes QA Hold
• MRP ignores QA Hold
[WHY] A reason code turns every lost unit into an explainable expense. Damage is a write-off, a count difference is an adjustment, so the manager can see shrink separately from breakage.
[WHEN IT DOES NOT HAPPEN] A transfer never changes profit or total value. The estimated available date is the earliest open purchase or production order for the item, otherwise today plus its lead time.
[⚠ CHECK THIS] The estimate ignores stock at other locations, assumes production can start today even if no order exists, and can point to an order that can’t start. Red Cliffs’ Mallow Mal shows Dec 1 from a production order that is blocked by the wick shortage.
```

## 2:29 · 3 · Barcode · One scan, three different results

**Narration**

Three. Barcodes. Every item has a Code 128 label. A U S B scanner types the code; the phone camera reads the same label.

At point of sale, a scan adds one to the cart. Scan again and it's two. Raw materials are refused.

At receiving, each scan adds one to the quantity received on that purchase order line.

In Inventory, a scan just selects the item. At Returns, it finds the receipt.

In every case the scan itself changes nothing. Stock and money only change when you click Charge or Post.

**On screen**

```text
Story: Every item has a Code 128 label, for example EMB20001 = Ezra's Embers and EMB10043 = 4 oz tin. A USB scanner types the code and presses Enter; the phone camera reads the same label.
[TRIGGER] Labels → print · any scan box: Scan at POS, at receiving, or in Inventory
— WHAT THE SCAN DOES
1. Scanned at Point of Sale: finds the item by barcode or SKU → adds 1 to the cart (scan again = 2). Raw materials are refused.
2. Scanned at Purchasing → Scan to receive: adds 1 to “receiving now” on that PO line; an item not on the PO is rejected
3. Scanned in Inventory (transfer, adjust, count): selects the item; you then enter the quantity
4. Scanned at Returns: finds the receipt, e.g. R-07196
— BEFORE → AFTER THE SCAN
Stock unchanged
Money unchanged
Saved records none
Changes happen only at Charge, Post receipt or Post.
```

## 3:02 · 4 · Sales Orders · Placed → Fulfilled → Closed

**Narration**

Four. Sales orders. Red Cliffs Gift Company ordered five products at wholesale prices. At Order Placed, only the order is saved: no stock and no money moves.

The clerk clicks Fulfill, but the warehouse is empty, so the system refuses until stock is transferred in.

Now Fulfill ships the Mallow Mal and Oatmeal soap, and four eighty five twenty eight is invoiced to the account, due in thirty days, with no sales tax.

The other lines stay backordered. When the manager clicks Close, the backorders are dropped and nothing else changes.

Cancel only works if nothing shipped, like Jake's pickup order. Open orders fall from nine to seven.

**On screen**

```text
Story: Red Cliffs Gift Co. ordered 24 Mallow Mal, 24 Cabin Cocoa, 36 Oatmeal Hearth, 12 Fresh Start Sets and 24 Ezra’s mini tins at wholesale prices (55% of retail), for the Warehouse.
[TRIGGER] Sales Orders: Open order → Fulfill / ship → later Close
— WHAT HAPPENS IMMEDIATELY
1. Order Placed: only the order is saved · no stock or money moves
2. Fulfill tried: Warehouse has 0: “Nothing on hand at WHS to ship”. Staff transfer 24 Mallow + 36 Oatmeal from the Workshop
3. Fulfilled (partially): ships what is there · Warehouse stock out · invoice INV-00266 $485.28, no tax (resale)
4. Charged to the account: Accounts receivable +$485.28, due Dec 30 (Net 30) · COGS $177.50
5. Partially Fulfilled → Closed: remaining 60 units stop being backorders · nothing else changes
6. Cancelled (Jake’s pickup): allowed only if nothing shipped · no stock or money ever moved
— BEFORE → AFTER
Before After
Mallow Mal · Workshop 260 → 236
Mallow Mal · Warehouse 0 → 24 → 0
Oatmeal Hearth · Warehouse 0 → 36 → 0
Accounts receivable open $4,085.52 → $4,570.80
Month-to-date net sales $34,604.96 → $35,090.24
Open sales orders 9 → 7
```

## 3:40 · 4 · Sales Orders · Ripple, why, and timing

**Narration**

The ripple: receivables, the profit and loss, the backorders list, and M R P, because open orders are its demand.

Why only at fulfillment? Revenue is earned when goods change hands, so that's when inventory and money move.

So: placing moves nothing, fulfilling moves stock and money, and closing just ends the backorder.

**On screen**

```text
— ↯ RIPPLE EFFECT
• Accounts receivable aging (Sales Orders → A/R)
• Revenue and COGS on the day it ships, not the day it was ordered
• MRP: open orders are its demand; a closed or cancelled order disappears from the next run
• Backorders tab and the dashboard’s open-orders queue
• The customer’s My Orders status
[WHY] Revenue is earned when goods change hands, so inventory and revenue move at fulfillment, while the order itself only reserves our attention and drives planning.
[WHEN IT DOES NOT HAPPEN]
• Placing an order: no stock, no money, no invoice.
• Fulfilling: stock drops, revenue and cost post, invoice created.
• Closing: no stock or money, it just cancels the backorder.
```

## 4:00 · 5 · Returns & Exchanges · Three returns from receipt R-07196

**Narration**

Five. Returns and exchanges. The customer from story one comes back with all three items.

The soap is a normal return. Restock puts it back on the shelf at the cost it originally sold for, and refunds seven seventy two.

One candle is exchanged for Ethan's Evergreen. That's a return plus a new sale, and because the discount isn't repeated, the customer pays two fifty seven.

The other candle tunneled: a quality failure. It goes to Q A hold, not the shelf, until inspection passes it or scraps it.

**On screen**

```text
Story: The customer from story 1 comes back: the soap (changed mind), one Ezra's Embers swapped for Ethan's Evergreen (wrong scent), and the other Ezra’s tunneled.
[TRIGGER] Returns & Exchanges: Find receipt → pick line → reason code + disposition
— WHAT HAPPENS IMMEDIATELY
1. Normal return: RESTOCK: Storefront +1 at the cost it sold for ($1.69) · refund $7.72 · returns $7.20
2. Exchange: return Ezra ($21.60 after discount + tax = $23.17) and sell Ethan ($25.74) → customer pays $2.57
3. Quality failure: TUNNELING → QA HOLD: goes to QA Hold, not the shelf · refund $23.16 · cost back to inventory $4.43
4. Later, at QA inspection: pass → transfer to the shelf · fail → scrap = write-off expense
— BEFORE → AFTER
Before After
Liz’s Lavender · Storefront 24 → 25
Ezra’s · Storefront / Ethan’s · Storefront 51 / 50 → 52 / 49
Ezra’s · QA Hold 0 → 1
Returns & allowances (Nov) $687.41 → $737.81
Month-to-date net sales $35,090.24 → $35,063.84
Cost of goods sold (Nov) $8,336.53 → $8,330.40
```

## 4:30 · 5 · Returns & Exchanges · Ripple, why, and timing

**Narration**

The ripple: returns and allowances grow, the returns report counts tunneling as a quality failure, and Q A hold goes from sixty to sixty one.

Why put cost back? The cost is reversed at what the item cost us when sold, so profit is undone exactly.

Restock is sellable now. Q A hold is counted in value but not sellable. Scrap becomes an expense.

Check this: the thirty day return window is only a warning on screen, not enforced.

**On screen**

```text
— ↯ RIPPLE EFFECT
• Returns & allowances line (revenue is reduced, not erased)
• Reports → Returns by reason: TUNNELING counts as a quality failure
• Dashboard QA Hold units 60 → 61
• QA Hold stock is not sellable and not counted by MRP or reorder
• Cash refund on the card
[WHY] The cost goes back into inventory at what the item cost us when sold, so profit is reversed exactly; a quality failure is quarantined first, and only becomes an expense if inspection scraps it.
[WHEN IT DOES NOT HAPPEN]
• Restock: sellable right away.
• QA Hold: in inventory value, but not sellable or planned.
• Scrap: never back in stock, cost becomes write-off (see the full-day story).
[⚠ CHECK THIS] The return window (30 days in Settings) is only a warning on the Returns screen; the system doesn’t block an older receipt.
```

## 4:56 · 6 · Production · Issue, complete, scrap

**Narration**

Six. Production. This morning the team issued an order for one hundred forty four Babbling Brooke soaps. Issue takes the components out of the workshop and moves their cost, two twenty nine, into work in process.

Tonight they complete it: a hundred forty good, four with air bubbles. The cost is divided over good units only: one sixty four each, about three percent over standard.

That cost blends into the soap's weighted average, and a lot record is saved.

Next they try to issue Mallow Mal. It needs a hundred forty four wicks and there are sixty, so the issue is refused and nothing is consumed.

The production report is built from this history. This order finished late, so ninety day on time slips to sixty two and a half percent.

**On screen**

```text
Story: This morning the soap team started 144 Babbling Brooke soaps (MO-00171). Tonight 140 are good and 4 have air bubbles.
[TRIGGER] Production: Issue (morning) → Complete with good, scrap, reason
— WHAT HAPPENS IMMEDIATELY
1. Issue: components consumed: soap base 38.88 lb, eucalyptus oil 21.6 oz, colorant, 144 wraps, 144 labels leave the Workshop
2. Cost moves into work in process: raw materials −$229.39 → WIP +$229.39
3. Complete: good units received: 140 soaps into the Workshop · WIP → finished goods $229.39
4. Rolled-up cost: $229.39 ÷ 140 good = $1.6385 each (standard $1.593, +2.9%)
5. New weighted average: 225 at $1.6397 + 140 at $1.6385 → $1.6392 · lot recorded
6. Issue refused: Mallow Mal MO-00173: needs 144 wicks, only 60 · nothing consumed
— BEFORE → AFTER
Before After
Babbling Brooke · Workshop 199 → 339
Work in process $460.94 → $231.55
Finished goods value $10,218.79 → $10,448.17
90-day on-time production 63.8% → 62.5%
90-day first-pass yield / scrap 96.5% / 3.5% → 96.5% / 3.5%
Throughput (units / hr) 21.5 → 21.2
```

## 5:38 · 6 · Production · Ripple, why, and timing

**Narration**

The ripple: valuation moves from raw materials to work in process to finished goods, but profit doesn't change until the soap is sold.

Why let good units carry scrap? It's a cost of making them, which is what makes the variance a warning sign.

Planned moves nothing, issue consumes components, and complete receives finished goods.

Check this: rework isn't tracked separately from scrap, and cure dates aren't enforced at the register.

**On screen**

```text
— ↯ RIPPLE EFFECT
• Production report: orders, first-pass yield, scrap rate and reasons, on-time, cycle time, throughput, cost variance
• Valuation: raw materials → WIP → finished goods
• Dashboard: production running / planned
• MRP: open production orders are scheduled receipts
• Profit & loss: no change until the soap is sold
[WHY] Scrap is a cost of making the good units, so the good units carry it; that’s what makes the variance against standard cost a real warning sign.
[WHEN IT DOES NOT HAPPEN]
• Planned: nothing moves.
• Issue: components leave, cost goes to WIP.
• Complete: finished goods arrive at the rolled-up cost.
[⚠ CHECK THIS] Rework isn’t tracked separately: there is one “scrapped / rework” quantity and no rework order. Cure dates are recorded on the lot, but the register doesn’t stop uncured candles from being sold.
```

## 6:03 · 7 · Purchase Orders & Suppliers · Sent → Received → Closed

**Narration**

Seven. Purchasing. Great Basin was sent an order for six hundred forty eight tins on November sixteenth. Its quoted lead time is fourteen days, so it's expected today. Sending moves no stock or money, but the tins count as on order.

Only four hundred eighty arrive. Posting the receipt adds them to the warehouse, updates average cost, and creates a four hundred eight dollar bill, due in forty five days.

The rest won't come, so the buyer closes the order.

The scorecard recalculates: on time improves, fill rate slips, and the score rises to sixty four. Still Replace.

**On screen**

```text
Story: Great Basin Glass & Tin was sent PO-00241 for 648 tins on Nov 16. Quoted lead time 14 days → expected Nov 30. Today only 480 arrive.
[TRIGGER] Purchasing: Scan to receive → Post receipt → Close
— WHAT HAPPENS IMMEDIATELY
1. Order Sent (Nov 16): expected date = order date + quoted lead time · no stock, no money, but counted as “on order”
2. Receive 480 at the Warehouse: stock +480 at $0.85 · average cost updated · on time (0 days late)
3. Supplier invoice created: raw materials +$408 · accounts payable +$408, due Jan 14 (Net 45)
4. Partially Received → Closed: the missing 168 will never come, so closing stops waiting for them
5. Scorecard recalculates: on-time, fill rate and lead-time accuracy from every receipt
— BEFORE → AFTER
Before After
4 oz tins · Warehouse 0 → 480
Accounts payable open $15,022.11 → $15,430.11
Great Basin on-time % 41.9 → 43.8
Fill rate % 76.9 → 76.8
Lead-time accuracy % 77.4 → 78.1
Score · rating 63.1 · Replace → 64.0 · Replace
```

## 6:37 · 7 · Purchase Orders & Suppliers · When to order and how much: the 8 oz wick

**Narration**

How does the system decide when and how much? The wick is used at about twenty seven a day, with a five day lead time.

The reorder point is usage during the lead time plus safety stock: two hundred five.

The economic order quantity balances ordering cost against holding cost: four thousand four hundred eleven wicks.

Once the order is sent, on hand is still sixty, but the position counts what's on order, so the alert clears.

Check this: sent is set the moment the order is created. The system doesn't email the supplier, and there's no approval step.

**On screen**

```text
Story: Reorder Review shows 8 oz wicks Below reorder point: 60 on hand, order by today. The manager orders the suggested quantity from Red Butte Wick.
[TRIGGER] Reorder Review: Select → Create PO
— THE CALCULATION
1. Reorder point: usage 26.6/day × 5-day lead + safety stock 72 = 205
2. How much: EOQ: √(2 × 9,725/yr × $45 per order ÷ $0.045 holding) = 4,411
3. PO-00253 sent: 4,411 × $0.18 = $793.98 · expected Dec 5 (5-day lead)
— BEFORE → AFTER
Before After
Wicks on hand 60 → 60
On order 0 → 4,411
Inventory position 60 → 4,471
Status Below ROP → OK
Next order-by date Nov 30 → May 9
[⚠ CHECK THIS] Order Sent is set the moment the PO is created; the system doesn’t email it to the supplier or have a draft/approval step.
```

## 7:10 · 8 · MRP · From confirmed orders to an order-by date

**Narration**

Eight. M R P. Six confirmed customer orders need Cabin Cocoa, directly or inside Cozy Cabin Kits.

Gross requirements fall in the week each customer asked for: one hundred nineteen in week one, seventy five in week two.

MRP subtracts on hand and open orders. Only the thirty seven at the storefront count, not the fifty six on Q A hold, so it plans eighty two, then seventy five.

The order by date is the need date minus the two day lead time: November twenty eighth, already past due.

Then it explodes the candles into components: ninety four ounces of cocoa oil, minus seven on hand, means buy eighty eight ounces by November twentieth.

After the wick order is sent, a rerun shows the wicks covered. MRP only suggests; Convert turns suggestions into real orders.

**On screen**

```text
Story: Six customer orders need Cabin Cocoa, directly or inside Cozy Cabin Kits: Main Street, Cache Valley, Red Cliffs, Summit Ridge, Hannah and Jake.
[TRIGGER] MRP: Run MRP (4 weeks, lot-for-lot)
Run again after the wick PO: 4,411 wicks arrive in week 1 → wick planned order disappears.
— MRP, LEVEL BY LEVEL
1. Gross requirement: confirmed orders by requested week: 119 (wk 1), 75 (wk 2)
2. Minus on hand and open orders: 37 at the Storefront · the 56 on QA Hold don’t count · no open production
3. Net → planned order: wk 1: 119 − 37 = 82 · wk 2: 75
4. Order-by date: need week − 2-day lead → Nov 28, past due
5. Explode to components: 0.6 oz oil each: (82 + 75) × 0.6 = 94.2 oz − 7 on hand → 88 oz, order by Nov 20 (10-day lead) · wicks 301 − 60 → 241
— REQUIREMENT → SUGGESTION
Before After
Cabin Cocoa wk 1 need 119 → plan 82
Cabin Cocoa wk 2 need 75 → plan 75
Cocoa oil (oz) need 94.2 → buy 88
8 oz wicks need 301 → buy 241
Wicks after the PO buy 241 → buy 0
```

## 7:58 · 9 · Financial Reporting · How the day flows into the books

**Narration**

Nine. Financial reporting. Every action in stories one to seven was posted when it happened, so the reports just add them up.

Sales and fulfillments raise revenue and cost of goods sold; returns reduce them. November net sales rose five hundred sixty eight dollars.

The dropped jar and the count difference show as write offs and adjustments. Net income ends the day at ten thousand two fifty six.

The tin receipt and the soap production never touch profit. They only move value between raw materials, work in process and finished goods.

Turnover is cost of goods used divided by average inventory: two point nine turns, about a hundred twenty six days of stock.

**On screen**

```text
Story: Everything from stories 1 to 7 happened on Nov 30. Here is where each one landed.
Action Lands in
Sales, fulfillments, pickups Revenue, discounts, COGS
Returns Returns & allowances, COGS back
Damage / count Write-offs / adjustments
PO receipt Raw inventory + payables · not P&L
Production Raw → WIP → finished · not P&L
— PROFIT & LOSS, NOVEMBER
Before After
Gross sales $35,763.82 → $36,388.10
− discounts − returns $1,209.26 → $1,265.26
Net sales $34,554.56 → $35,122.84
Cost of goods sold $8,148.49 → $8,346.60
Gross profit $26,406.07 → $26,776.24
Write-offs + adjustments $881.29 → $891.99
Net income (Nov) $9,896.90 → $10,256.36
— VALUATION & TURNOVER
Before After
Raw materials $12,873.20 → $13,274.99
Work in process $460.94 → $231.55
Finished goods $10,405.20 → $10,431.97
Turnover (12 months) 2.90 turns → 2.90 turns
Days on hand 125.9 → 125.7
```

## 8:37 · 10 · Manager Reports · What each report shows, and what moves it

**Narration**

Ten. Manager reports. The dashboard and reports are calculated live from the same records every time they open. Nothing is typed in.

Over our example day, today's sales went from three fifty to nine eighteen, and month to date passed thirty five thousand.

The wick order cleared one low stock item, closing and cancelling removed two open orders, and receivables and payables grew by the wholesale invoice and the tin receipt.

**On screen**

```text
Report Changed by
Dashboard tiles every sale, return, order, PO, production run
Sales by period / location / channel sales, fulfillments, returns
Top sellers & slow movers sales; stock levels
Profit by scent family sales, returns, average cost
Low stock (order-by) usage, stock, open POs, Settings
Supplier performance PO receipts
Returns by reason returns + reason codes
Production report completed production orders
— DASHBOARD, START OF THE EXAMPLES → END OF THE DAY
Before After
Today's net sales $349.75 → $918.03
Month-to-date net sales $34,554.56 → $35,122.84
Items below reorder point 5 → 4
Open sales orders · pickups 9 · 4 → 7 · 3
Accounts receivable / payable open $4,086 / $15,022 → $4,571 / $15,430
Production running · QA Hold units 2 · 60 → 1 · 61
Inventory value $23,278 → $23,707
```

## 9:02 · 11 · Customer Portal · A pickup order from the website

**Narration**

Eleven. The customer portal. Hannah signs in and sees products, prices and availability by location, but never costs or other customers.

She orders a Cozy Cabin Kit and two soaps for pickup. The order is placed, staff get a pop-up and the pickup queue grows, but stock isn't reduced yet.

When she picks up, the cashier fulfills it, which works exactly like a sale, and her My Orders page shows picked up with the receipt.

**On screen**

```text
Story: Hannah Whitaker signs in, sees Cozy Cabin Kit “13 at Storefront”, and orders 1 kit + 2 Oatmeal Hearth for pickup tomorrow.
[TRIGGER] Shop → Pickup bag: Place pickup order (Sundays refused)
— WHAT HAPPENS IMMEDIATELY
1. What she sees: products, prices, availability by location · never costs or other customers
2. Order Placed: SO-00269: Online pickup at the Storefront · stock not reduced yet
3. Staff screens: pop-up “New pickup order” · pickup queue +1
4. Cashier fulfills at pickup: stock out, $59 + $4.28 tax = $63.28 card · cost $16.20
5. My Orders → “Picked up”: with her receipt
— BEFORE → AFTER
Before After
Cozy Cabin Kit · Storefront 13 → 13
Open pickups 3 → 4
Cozy Cabin Kit · Storefront (picked up) 13 → 12
Oatmeal Hearth · Storefront 22 → 20
Order status Placed → Fulfilled
```

## 9:26 · 11 · Customer Portal · Why, and what to check

**Narration**

Why not reduce stock right away? A pickup order is a promise, not a sale.

Check this: the shop's availability doesn't update live for customers until they reload, and the no Sundays rule is only checked by the page.

**On screen**

```text
[WHY] A pickup order is a promise, not a sale: stock and revenue move only when the goods are handed over, the same rule as every sales order.
[⚠ CHECK THIS] Availability on the shop doesn’t update live for customers (security hides stock changes from them); it updates when they reload. The no-Sunday rule is checked by the page only.
```

## 9:39 · 12 · Multi-user · One user sells, everyone sees it

**Narration**

Twelve. Multi user. Casey rings up the sale while Morgan has the dashboard open.

The moment the sale is saved, the database announces the change to every screen allowed to see it.

Each open screen reloads its numbers in about a second. Morgan's today's sales tile goes from three forty nine seventy five to four hundred fifteen.

This covers the dashboard, stock on every point of sale, orders, reorder, production, purchasing, financials, and a customer's My Orders.

And if two cashiers sell the last unit at the same moment, the second sale is refused, so nothing is ever oversold.

**On screen**

```text
Story: Casey rings up receipt R-07196 at the storefront while Morgan, the manager, has the Dashboard open in the back office.
[TRIGGER] Any screen: nothing to click: updates arrive by themselves
— LIVE UPDATES
1. The sale is saved: stock, sales and money change in the database
2. The database announces the change: to every signed-in screen allowed to see it
3. Each open screen reloads its numbers: in about one second · the green “● Live” dot shows the connection
4. Who updates: Dashboard, POS stock, Inventory, Sales Orders, Reorder, Production, Purchasing, Financials, Reports, a customer’s My Orders
— BEFORE → AFTER
Before After
Morgan's Dashboard: today's sales $349.75 → $400.15
Transactions today 12 → 13
Another cashier's POS: Ezra's at the Storefront 41 → 39
Two cashiers selling the last unit at once: the database handles them one at a time, so the second sale is refused, never oversold.
```

## 10:14 · A full day · One item, one day: Cabin Cocoa

**Narration**

Now one full day with Cabin Cocoa. At the start, the cocoa oil is below its reorder point, and MRP says buy eighty eight ounces.

The buyer sends the order. Nothing in stock or the books changes, but the oil counts as on order, so the alert clears.

The oil arrives: ninety five ounces on hand, raw materials up one seventy one sixty, and a bill to pay.

Production issues sixty candles. Oil and all sixty wicks leave stock, and their cost moves into work in process. The oil drops to fifty nine ounces: review soon.

Fifty eight come out good, two have wet spots, so each costs four forty three, pulling the average down from four fifty three to four forty nine.

Two Cabin Cocoa sell at the storefront for fifty two dollars, costed at the new average.

One comes back tunneled and is scrapped: the sale is reversed, and its cost becomes a write off.

Rerunning M R P and reorder: customers still need twenty six more candles, so two hundred forty five wicks and a little more oil. Wicks are below their reorder point, and the cycle starts again.

Notice that profit only moved at the sale and the return. Everything else moved value between raw materials, work in process and finished goods.

**On screen**

```text
Step Cocoa candles · oil · wicks Cocoa avg cost Raw value Finished value Net sales (Nov) Gross profit (Nov) Flags
Start 37 · 7 oz · 60 $4.5312 $12,873 $10,405 $34,554.56 $26,406.07 Oil: Below ROP · MRP: buy 88 oz
PO sent (88 oz, Sage & Ember) 37 · 7 · 60 $4.5312 $12,873 $10,405 $34,554.56 $26,406.07 Oil: OK (on order)
PO received 37 · 95 · 60 $4.5312 $13,045 $10,405 $34,554.56 $26,406.07 Payable +$171.60
Production issued (60) 37 · 59 · 0 $4.5312 $12,788 $10,405 (+$257 WIP) $34,554.56 $26,406.07 Oil: Review soon
Completed: 58 good, 2 wet spots 95 · 59 · 0 $4.4926 $12,788 $10,662 $34,554.56 $26,406.07 unit cost $4.4307
POS: 2 Cabin Cocoa 93 · 59 · 0 $4.4926 $12,788 $10,653 $34,606.56 $26,449.08 COGS $8.99
Return: tunneling → scrap 93 · 59 · 0 $4.4926 $12,788 $10,653 $34,580.56 $26,427.57 write-off $4.49
MRP + reorder rerun 93 · 59 · 0 MRP: make 26 more Cocoa, buy 245 wicks + 2 oz oil · Oil: Review soon · Wicks: Below ROP
Candles counted at the Workshop + Storefront; the 56 on QA Hold stay in value but not in planning. In our test the oil was received the same day, so it counted as early.
```

## 11:23 · Wrap-up · Cheat sheet: action → what changes → when

**Narration**

Here's the cheat sheet: for each capability, the action, what changes, and when. Pause here to study it. It's also in the script.

**On screen**

```text
Capability Action What changes When
1 POS Charge Storefront stock ↓, revenue, tax, COGS at avg instantly
2 Inventory Transfer / Adjust / Count location qty; adjust → write-off or adjustment on Post
3 Barcode Scan nothing: selects / adds to cart or receipt never by itself
4 Sales order Place → Fulfill → Close/Cancel place: nothing · fulfill: stock ↓, revenue, A/R at Fulfill
5 Returns Return / Exchange restock / QA Hold / scrap; revenue and COGS reversed on Post
6 Production Issue → Complete issue: components → WIP · complete: FG at rolled-up cost at each step
7 Purchasing Send → Receive → Close send: on order · receive: stock, avg cost, A/P, scorecard at Receive
8 MRP Run MRP → Convert suggestions only; Convert creates POs/production when run
9 Financials open the report P&L, valuation, turnover from posted records always live
10 Reports open the report dashboard tiles, sales, stock, suppliers, returns always live
11 Portal Place pickup order order only; stock ↓ when picked up at pickup
12 Multi-user (automatic) other screens reload ≈1 second
```

## 11:31 · Wrap-up · 10 “what happens if…” questions

**Narration**

Ten likely questions. A sale that would take stock below zero is refused. Placing a sales order doesn't reduce inventory; fulfilling it does.

A partly shipped order can't be cancelled; close it instead. If a supplier ships short, receive what came and close the order.

A return reverses revenue and puts cost back at the original cost. Production scrap raises the cost of the good units.

Short components block an issue. MRP suggestions aren't orders until someone clicks Convert.

Settings changes apply to new sales and reorder math at once. And two cashiers can never sell the same last unit. Good luck with the demo.

**On screen**

```text
What happens if …a sale would take stock below zero?The whole sale is refused; nothing is saved.What happens if …we place a sales order: does inventory drop?No. Only when it’s fulfilled (shipped or picked up).What happens if …we try to cancel a partly shipped order?Not allowed: close it instead, which drops the backorder; what shipped stays invoiced.What happens if …a supplier ships short?Receive what came (Partially Received), then Close. Payables and stock only for what arrived; fill rate falls.What happens if …a customer returns something?Revenue goes to returns & allowances; cost goes back at the original cost: shelf, QA Hold, or write-off if scrapped.What happens if …production has scrap?Good units carry the whole cost, so unit cost rises; scrap rate and yield show it in the production report.What happens if …components are short at issue?Issue is refused with the shortage list; nothing is consumed.What happens if …MRP suggests an order: is it placed?No. Planned orders are suggestions until someone clicks Convert.What happens if …we change tax or holding cost in Settings?New sales and every ROP/EOQ use it immediately; past sales keep their own rate.What happens if …two cashiers sell the last unit at once?The database handles them one at a time; the second is refused, and every screen updates.
```

## ⚠ Check this: everything to fix or be ready to explain

1. **Backorder "estimated available" date** (Sales Orders → Backorders). It only looks at stock at the order's own location; for example, the Warehouse shows 0 even when the Workshop has plenty. When no order exists, it assumes production can start today. It can also point to a production order that can't start: Red Cliffs' Mallow Mal shows Dec 1 from MO-00173, which is blocked by the wick shortage.
2. **Rework.** It isn't tracked separately: one "scrapped / rework" quantity, and no rework order.
3. **Cure time.** Each lot records a "sellable from" date (3 days for candles), but the register doesn't stop uncured candles from being sold. Soaps are recorded with 0 cure days.
4. **Return window.** The 30 days in Settings is only a warning on the Returns screen; an older receipt can still be returned.
5. **Customer shop.** Availability doesn't update live for customers; they see changes when they reload. The no-Sunday pickup rule is checked by the page only.
6. **Purchase orders.** "Order Sent" is set the moment a PO is created. The system doesn't email the supplier, and there's no draft or approval step.
7. **Scorecard timing.** A delivery recorded early counts as on time but lowers lead-time accuracy. In our full-day test the oil was received the same day it was ordered.

## Extra detail for "why" questions

- **Weighted average.** Average cost is recalculated on every PO receipt and every production completion: (on hand × old average + received × new cost) ÷ new total. Sales, scrap and returns use it but don't change it. QA Hold units are included.
  - Example: 225 soaps at $1.6397 + 140 at $1.6385 → $1.6392.
  - Example: 93 Cabin Cocoa at $4.5312 + 58 at $4.4307 → $4.4926.
- **Reorder point.** Average daily use (last 90 days, including use inside gift sets) × lead time + safety stock. Safety stock = 1.65 (service level from Settings) × daily variability × √lead time.
- **EOQ.** √(2 × annual use × $45 per order ÷ (25% × unit cost)). Suggested qty = the larger of EOQ, the shortfall to the reorder level, and the supplier minimum.
- **Order-by date.** Today + (inventory position − reorder point) ÷ daily use.
- **Supplier score.** 40% on-time + 30% fill rate + 30% lead-time accuracy. 90 or above = Keep, 75 or above = Watch, below 75 = Replace (both thresholds are in Settings).
- **Turnover.** Cost of goods used ÷ average inventory (start, each month-end, end), annualized. Days on hand = 365 ÷ turns.
- **MRP.**
  - Gross = confirmed orders in their requested week, plus components of planned production.
  - Net = gross − projected on hand (excluding QA Hold) − open POs and open production.
  - Lot-for-lot, or at least EOQ.
  - Order-by = need week − lead time, level by level: kits, then candles, then materials.
- **Production metrics** (Production → Report).
  - First-pass yield = good ÷ started.
  - Scrap rate.
  - On-time = finished by planned finish.
  - Cycle time.
  - Throughput = good units per hour.
  - Cost variance against standard.
