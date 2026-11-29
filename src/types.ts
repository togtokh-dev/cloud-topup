export type ChargeTemplateT = {
  charge_field_name: string;
  alias: string;
  placeholder: string;
  sortord: number;
  type: "options" | "text";
  options: {
    id: number;
    name: string;
    parent_id: number;
  }[];
};
export type ItemT = {
  id: string;
  product_id: string;
  name: string;
  icon: string;
  face_value: number;
  item_type: "Direct charging" | "Card code";
  price: number;
  currency: "MNT";
  active: boolean;
  /** Захиалах боломжтой эсэх. Pre-order item код дууссан ч `true` хэвээр. */
  stock: boolean;
  /**
   * Gift card item код дууссан үед захиалга хүлээлгэнд (pre-order) орох эсэх.
   * `true` бол захиалга `pending` + `queue: "pre-order"` болж, код ормогц callback-аар `success` ирнэ.
   */
  pre_order?: boolean;
  /**
   * Бодит нөөц. Gift card item-д ашиглаагүй код байгаа эсэх (`stock` нь pre-order item дээр
   * код дууссан ч `true` хэвээр тул үүгээр ялгана). `pre_order && in_stock === false` бол
   * захиалга одоо pre-order хүлээлгэнд орно. Бусад item-д `stock`-тэй ижил.
   */
  in_stock?: boolean;
  /**
   * Admin гараар цэнэглэдэг item. Захиалга `pending` + `queue: "manual"` болж, ихэвчлэн
   * 24 цагийн дотор биелнэ — хэрэглэгчид худалдан авахаас өмнө анхааруулахад ашиглана.
   */
  manual?: boolean;
  charge_template: ChargeTemplateT[];
};
export type ProductT = {
  id: string;
  name: string;
  icon: string;
  image: string;
  desc: string;
  group: string;
  region: string[];
  active: boolean;
  type: "Direct charging" | "Card code";
};
export type GroupT = {
  id: string;
  name: string;
};
export type RegionT = {
  id: string;
  name: string;
  image: string;
};
export interface ProductAddItemT extends ProductT {
  items: ItemT[];
}
export type CardT = {
  card_no: string;
  card_pwd: string;
  card_deadline: string;
};
export type OrderStatusT =
  | "created"
  | "paid"
  | "pending"
  | "success"
  | "failed"
  | "refund"
  | "payment-failed";
/**
 * Admin-ий гар ажиллагааг хүлээж буй захиалга:
 * - `manual`    — тоглоомд гараар цэнэглэнэ (success үед `fulfill_ref` бөглөгдөнө)
 * - `pre-order` — gift card код дууссан, шинэ код орж ирэхийг хүлээж байна
 */
export type OrderQueueT = "manual" | "pre-order";
export type OrderT = {
  id: string;
  order_id: string;
  user_order_id: string;
  merchant_id?: string;
  status: OrderStatusT;
  /** `manual` / `pre-order` үед `status` = "pending", үр дүн callback-аар ирнэ */
  queue?: OrderQueueT | null;
  /** Гараар цэнэглэсэн гүйлгээний ID / баримтын URL */
  fulfill_ref?: string | null;
  /** Admin-ий тэмдэглэл эсвэл буцаасан шалтгаан */
  fulfill_note?: string | null;
  item_id: string;
  buy_num: number;
  amount: number;
  payment_id: string;
  refund_id: string | null;
  failed_desc: string | null;
  callback: string;
  callback_log: string | null;
  order_info: Record<string, unknown>;
  created_date: string | null;
  _created_date: string | null;
  paid_date: string | null;
  _paid_date: string | null;
  pending_date: string | null;
  _pending_date: string | null;
  success_date: string | null;
  _success_date: string | null;
  failed_date: string | null;
  _failed_date: string | null;
  refund_date: string | null;
  _refund_date: string | null;
  cards: CardT[];
};
export type AccountT = {
  DEFAULT: {
    balance: number;
  };
  NONE_TAX: {
    balance: number;
  };
};
export type OrderVerifyT = {
  charge_account: string;
  charge_password?: string;
  charge_game?: string;
  charge_region?: string;
  charge_server?: string;
  charge_type?: string;
};
export type OrderVerifyResT = {
  country: string;
  username: string;
  info: string;
  channel: string;
  productName: string;
  image: string;
};
export type OrderListFilterT = {
  page?: string;
  limit?: string;
  status?: OrderStatusT;
};
/** `callback` URL руу POST-оор ирэх body */
export type OrderCallbackT = {
  /** Topup захиалгын UUID — `order.details(id)`-аар дэлгэрэнгүйг авна */
  id: string;
  order_id: string;
  /** Таны илгээсэн `order_id` */
  user_order_id: string;
  status: OrderStatusT;
};
