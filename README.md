# cloudhub-topup

1
TypeScript/JavaScript SDK client for the **CloudHub TopUp public REST API** — browse groups, items, products and regions, read your account balance, and verify, list, inspect and create top-up orders.

All requests are authenticated with an API key sent as the `x-api-key` header, and every method resolves to a plain `{ success, message, data }` result (it never throws on HTTP errors — failures come back with `success: false`).

> API base path: `{HOST}/topup/v1/public/...`
> Example host (staging): `https://api-staging.cloudhub.mn`

## Installation

```bash
npm install cloudhub-topup
# or
yarn add cloudhub-topup
```

## Quick start

### TypeScript

```ts
import { CloudTopup } from "cloudhub-topup";

const cloud = new CloudTopup({
  HOST: "<YOUR_API_HOST>", // e.g. https://api-staging.cloudhub.mn
  API_KEY: "<YOUR_API_KEY>",
  LOGGER: false, // optional, default false
});

async function main() {
  const groups = await cloud.group.list();
  if (groups.success) {
    console.log(groups.data);
  } else {
    console.error(groups.message);
  }
}

main();
```

### JavaScript (CommonJS)

```js
const { CloudTopup } = require("cloudhub-topup");

const cloud = new CloudTopup({
  HOST: "<YOUR_API_HOST>",
  API_KEY: "<YOUR_API_KEY>",
  LOGGER: false,
});

async function main() {
  const groups = await cloud.group.list();
  console.log(groups);
}

main();
```

## Configuration

`new CloudTopup(config)` accepts:

| Field     | Type      | Required | Description                                               |
| --------- | --------- | -------- | --------------------------------------------------------- |
| `HOST`    | `string`  | yes      | API host, without a trailing slash.                       |
| `API_KEY` | `string`  | yes      | Sent as the `x-api-key` header on every call.             |
| `LOGGER`  | `boolean` | no       | When `true`, logs each request/response. Default `false`. |

## Result shape

Every method returns a promise resolving to:

```ts
{
  success: boolean;
  message: string;
  data?: /* method-specific, see below */;
}
```

On failure, `success` is `false`, `message` carries the error, and `data` is the method's empty value (`[]`, `null`, or absent).

## API

The instance exposes six namespaces: `group`, `item`, `product`, `region`, `account`, `order`.

### group

```ts
cloud.group.list(); // data?: GroupT[]
cloud.group.info(group_id); // group_id: string -> data?: GroupT
```

### item

```ts
cloud.item.list(); // data?: ItemT[]
cloud.item.info(item_id); // item_id: string -> data?: ItemT
cloud.item.products(item_id); // item_id: string -> data?: ItemT[]
```

### product

```ts
cloud.product.list(); // data?: ProductT[]
cloud.product.info(product_id); // product_id: string | number -> data?: ProductT
cloud.product.info_add_items(product_id); // product_id: string | number -> data: ProductAddItemT | null
```

### region

```ts
cloud.region.list(); // data?: RegionT[]
cloud.region.info(region_id); // region_id: string -> data?: RegionT
```

### account

```ts
cloud.account.info(); // data: AccountT | null
```

### order

```ts
// Verify charge details before creating an order
cloud.order.verify(order_id, params);  // order_id: string, params: OrderVerifyT

// List orders (optionally filtered / paginated)
cloud.order.list(params?);             // params?: OrderListFilterT
// -> data: { orders: OrderT[]; total: number; page: number; limit: number } | null

// Fetch a single order by its UUID
cloud.order.details(order_uuid);       // order_uuid: string -> data?: OrderT

// Create a new top-up order
cloud.order.create({
  item_id: string;
  buy_num: number;
  callback: string;              // your callback URL
  order_id: string;              // your own reference id
  info?: Record<string, any>;    // optional charge fields
});                              // -> data?: OrderT
```

## Example: create an order

```ts
const created = await cloud.order.create({
  item_id: "<ITEM_ID>",
  buy_num: 1,
  callback: "<YOUR_CALLBACK_URL>",
  order_id: `REF-${Date.now()}`,
  info: { charge_account: "<PLAYER_ID>" }, // fields from the item's charge_template
});

if (created.success && created.data) {
  if (created.data.status === "success") {
    console.log("delivered:", created.data.cards);
  } else if (created.data.status === "pending") {
    // manual top-up / pre-order: the final result arrives at your callback URL
    console.log("queued:", created.data.queue);
  }
}
```

## Order lifecycle and callbacks

`order.create` charges your wallet and returns the order immediately. Most orders come back as
`success` straight away (direct top-ups and gift card codes in stock), but some finish **later**:

| Case                                                    | How to recognise it                                                  | Response from `create`                    | Final result                                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------ |
| Instant                                                 | —                                                                    | `status: "success"` (codes in `cards`)    | —                                                                              |
| **Manual top-up**: an operator tops up the game by hand | item has `manual: true`; `order.verify` does not look up the account | `status: "pending"`, `queue: "manual"`    | `success` with `fulfill_ref` (transaction ID / receipt URL), or `refund`       |
| **Pre-order gift card**: codes are out of stock         | item has `pre_order: true` and `in_stock: false`                     | `status: "pending"`, `queue: "pre-order"` | `success` with `cards` once new codes arrive (oldest order first), or `refund` |

The final status is POSTed to your `callback` URL as an `OrderCallbackT` body:

```ts
import type { OrderCallbackT } from "cloudhub-topup";

// e.g. Express
app.post("/topup/hook", express.json(), async (req, res) => {
  const cb = req.body as OrderCallbackT; // { id, order_id, user_order_id, status }
  res.sendStatus(200);

  // Always re-read the order instead of trusting the callback body
  const order = await cloud.order.details(cb.id);
  if (order.data?.status === "success") {
    // deliver order.data.cards (gift card) or mark the top-up as done
  } else if (
    order.data?.status === "refund" ||
    order.data?.status === "failed"
  ) {
    // the amount went back to your wallet; reason in order.data.failed_desc
  }
});
```

Things to keep in mind:

- **Treat `pending` as "in progress", not as a failure.** Show your customer something like "Processing, you will be notified".
- For manual top-up items, `info.charge_account` (the player ID) is **required**. Without it the order is rejected before your wallet is charged. Ask the customer to double-check the ID, because it cannot be validated in advance.
- If your callback endpoint is unreachable, poll `order.details(id)` for orders that are still `pending`.

## Example: list orders with a filter

```ts
const orders = await cloud.order.list({
  page: "1",
  limit: "20",
  status: "success",
});
if (orders.success && orders.data) {
  console.log(orders.data.orders, orders.data.total);
}
```

## Exported types

The following types are exported from the package for use in your own code:
`GroupT`, `ItemT`, `ProductT`, `ProductAddItemT`, `RegionT`, `AccountT`, `OrderT`, `OrderStatusT`, `OrderQueueT`, `OrderCallbackT`, `CardT`, `ChargeTemplateT`, `OrderVerifyT`, `OrderVerifyResT`, `OrderListFilterT`.

## Changelog

- **0.0.10**: Adds `ItemT.in_stock` (real code availability — a pre-order item keeps `stock: true` even when out of codes) and `ItemT.manual` (manually topped-up item, usually fulfilled within 24 hours). Returned by `item.list`, `item.info`, `item.products` and the items of `product.info_add_items`. Use them to show “Pre-order” only when `pre_order && in_stock === false`, and to warn customers before buying a manual item.
- **0.0.9**: Adds `ItemT.pre_order` and `OrderT.queue`, `fulfill_ref`, `fulfill_note` and `merchant_id`. Adds the `OrderStatusT`, `OrderQueueT` and `OrderCallbackT` types. Documents manual top-up and pre-order orders, which can return `pending` and finish later via callback.

Also exported: the `CloudTopup` class (default and named), the `CloudTopupConfig` interface, and the helpers `parseErr`, `queryparam` and `logAxios`.

## License

ISC
