import { Schema, model, type InferSchemaType } from 'mongoose';

export const ORDER_STATUSES = ['new', 'in_progress', 'ready', 'completed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Which status changes are allowed. completed and cancelled are final. */
export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ['in_progress', 'ready', 'cancelled'],
  in_progress: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    // Snapshot of the product at order time so later edits don't change old orders.
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, default: '' },
    price: { type: Number, required: true },
    size: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: {
      type: new Schema(
        {
          name: { type: String, required: true, maxlength: 100 },
          email: { type: String, required: true, maxlength: 254 },
          phone: { type: String, default: '', maxlength: 30 },
        },
        { _id: false },
      ),
      required: true,
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    total: { type: Number, required: true },
    fulfillment: { type: String, enum: ['pickup'], default: 'pickup' },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    customerNotes: { type: String, default: '', maxlength: 1000 },
    staffNotes: { type: String, default: '', maxlength: 2000 },
    status: { type: String, enum: ORDER_STATUSES, default: 'new', index: true },
    statusHistory: {
      type: [
        {
          status: { type: String, enum: ORDER_STATUSES, required: true },
          at: { type: Date, default: Date.now },
          by: { type: String, default: 'customer' },
          note: { type: String, default: '' },
          /** True when this change sent the customer an email (see Shop settings → notifications). */
          customerEmailed: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export type Order = InferSchemaType<typeof orderSchema>;
export const OrderModel = model('Order', orderSchema);

/** Simple counter collection for human friendly order numbers (SF-1001, SF-1002, ...). */
const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });
const CounterModel = model('Counter', counterSchema);

export async function nextOrderNumber(): Promise<string> {
  const c = await CounterModel.findOneAndUpdate(
    { _id: 'order' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return `SF-${1000 + c!.seq}`;
}
