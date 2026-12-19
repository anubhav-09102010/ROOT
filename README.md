# ROOT
Waste Management ai

### Product code lookup

Open **Add → Look up a product code** and enter the digits under a barcode, including any leading zeros. For a QR with an unfamiliar GTIN, choose **Look up online** after scanning. Compare the preview with the physical package, then choose **Confirm and add one** or **Wrong match**. The confirmation adds one unit to the active place and selected inventory stage.

Online lookup uses the ROOT Node server (`npm start` and open `http://127.0.0.1:8787` locally). It needs no API key. ROOT requests one read-only record by GTIN and sends only the digits to [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/). The catalogue is community-maintained under the [Open Database License](https://world.openfoodfacts.org/terms-of-use). It covers packaged foods, including products sold in India, with gaps for regional brands and non-food items. ROOT does not download or redistribute a copy of the catalogue. If the code has no match or the connection is unavailable, use the existing product-name form to enter the item directly.

### Delivery quantities and returns

In **Add → Amazon India**, import a CSV or JSON file with `orderId`, `name`, `quantity` and `status`. Use the same order ID and product name in updates. Give the cumulative quantity for each status. For example, a `Delivered` total changing from 2 to 3 adds one unit. A separate `Returned` total of 1 marks one linked in-stock unit **Returned to retailer**. Repeating either total leaves inventory unchanged.

Only linked in-stock units can be returned automatically. ROOT keeps used units, removed units and older imports intact. Lower delivery totals or a return that exceeds the available linked units prompt a manual check. Cancelled and refunded rows do not change stock. The sample button uses a separate duplicate check.

The optional Gmail connector exports delivery notices only. Use an explicit return row in a CSV or JSON feed to record a return. Newly processed orders deduplicate between a standard Amazon order number and the connector’s hashed ID when the product name matches. Keep the original feed format for older imports because they may lack the link between those IDs.
