# ROOT
Waste Management ai

### Product code lookup

Open **Add → Look up a product code** and enter the digits under a barcode, including any leading zeros. For a QR with an unfamiliar GTIN, choose **Look up online** after scanning. Compare the preview with the physical package, then choose **Confirm and add one** or **Wrong match**. The confirmation adds one unit to the active place and selected inventory stage.

Online lookup uses the ROOT Node server (`npm start` and open `http://127.0.0.1:8787` locally). It needs no API key. ROOT requests one read-only record by GTIN and sends only the digits to [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/). The catalogue is community-maintained under the [Open Database License](https://world.openfoodfacts.org/terms-of-use). It covers packaged foods, including products sold in India, with gaps for regional brands and non-food items. ROOT does not download or redistribute a copy of the catalogue. If the code has no match or the connection is unavailable, use the existing product-name form to enter the item directly.

### Delivery quantities and returns

In **Add → Amazon India**, import a CSV or JSON file with `orderId`, `name`, `quantity` and `status`. Use the same order ID and product name in updates. Give the cumulative quantity for each status. For example, a `Delivered` total changing from 2 to 3 adds one unit. A separate `Returned` total of 1 marks one linked in-stock unit **Returned to retailer**. Repeating either total leaves inventory unchanged.

Only linked in-stock units can be returned automatically. ROOT keeps used units, removed units and older imports intact. Lower delivery totals or a return that exceeds the available linked units prompt a manual check. Cancelled and refunded rows do not change stock. The sample button uses a separate duplicate check.

The optional Gmail connector exports delivery notices only. Use an explicit return row in a CSV or JSON feed to record a return. Newly processed orders deduplicate between a standard Amazon order number and the connector’s hashed ID when the product name matches. Keep the original feed format for older imports because they may lack the link between those IDs.

## Optional private Gmail connector

This experimental connector reads delivery notices in Gmail. It does not sign in to Amazon or access your shopping session. Skip setup if you prefer file imports. Never give Root an account password. Google asks for read access to your mailbox, which is broader than the query. Drive access is scoped to files used by this script. The resulting private file includes names, counts, delivery status and hashed order IDs. Keep it private.

1. In your own account create a private project at https://script.google.com/ and paste the contents of AmazonIndia.gs into Code.gs.
2. In Project Settings show the appsscript.json manifest and replace its contents with the included appsscript.json. Save. If using a custom Google Cloud project, enable Gmail and Drive APIs there.
3. Review the code and permissions before running syncRootDeliveries. Only proceed if you accept those permissions. Inspect ROOT-Amazon-India.json in My Drive before using it. Compare against actual purchases. An empty list means no supported delivery was found.
4. For ongoing updates add a time-driven trigger for syncRootDeliveries, for example once daily. Use a local copy synced by Google Drive for desktop with Watch file. Without desktop sync, download and import the updated JSON when needed.
5. To stop both sides, choose **Stop watching** in ROOT and run `pauseRootDeliverySync` in Apps Script. Once the pause completes, scheduled calls exit before reading Gmail or updating the Drive feed. Run `resumeRootDeliverySync` to enable future updates again. To remove ongoing access entirely, delete the time-driven trigger and revoke the script's access in your Google account. Manage the private feed separately.
