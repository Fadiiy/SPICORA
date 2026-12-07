import { env } from '../config/env.js';

export type NotificationEvent =
  | 'ORDER_RECEIVED'
  | 'ORDER_CONFIRMED'
  | 'ORDER_PROCESSING'
  | 'ORDER_SHIPPED'
  | 'ORDER_DELIVERED'
  | 'ORDER_CANCELLED'
  | 'PAYMENT_PAID'
  | 'PAYMENT_FAILED';

interface NotificationContext {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalEgp: number;
  locale: 'en' | 'ar';
}

const TEMPLATES: Record<
  NotificationEvent,
  { subjectEn: string; subjectAr: string; bodyEn: (c: NotificationContext) => string; bodyAr: (c: NotificationContext) => string }
> = {
  ORDER_RECEIVED: {
    subjectEn: 'SPICORA — Order Received',
    subjectAr: 'سبيكورا — تم استلام طلبك',
    bodyEn: (c) => `Hello ${c.customerName}, we received your order ${c.orderNumber} (${c.totalEgp} EGP).`,
    bodyAr: (c) => `مرحباً ${c.customerName}، تم استلام طلبك رقم ${c.orderNumber} بقيمة ${c.totalEgp} ج.م.`,
  },
  ORDER_CONFIRMED: {
    subjectEn: 'SPICORA — Order Confirmed',
    subjectAr: 'سبيكورا — تم تأكيد طلبك',
    bodyEn: (c) => `Your order ${c.orderNumber} has been confirmed and queued for preparation.`,
    bodyAr: (c) => `تم تأكيد طلبك رقم ${c.orderNumber} وجارٍ تجهيزه.`,
  },
  ORDER_PROCESSING: {
    subjectEn: 'SPICORA — Order In Preparation',
    subjectAr: 'سبيكورا — جاري تجهيز وتعبئة طلبك',
    bodyEn: (c) => `Your spices for order ${c.orderNumber} are being packed.`,
    bodyAr: (c) => `يتم الآن تجهيز وتعبئة منتجات طلبك رقم ${c.orderNumber}.`,
  },
  ORDER_SHIPPED: {
    subjectEn: 'SPICORA — Order Shipped',
    subjectAr: 'سبيكورا — تم شحن طلبك',
    bodyEn: (c) => `Your order ${c.orderNumber} is on the way!`,
    bodyAr: (c) => `طلبك رقم ${c.orderNumber} في الطريق إليك الآن!`,
  },
  ORDER_DELIVERED: {
    subjectEn: 'SPICORA — Order Delivered',
    subjectAr: 'سبيكورا — تم توصيل طلبك',
    bodyEn: (c) => `Order ${c.orderNumber} has been delivered. Enjoy pure flavors!`,
    bodyAr: (c) => `تم تسليم طلبك رقم ${c.orderNumber} بنجاح. نتمنى لك تجربة رائعة!`,
  },
  ORDER_CANCELLED: {
    subjectEn: 'SPICORA — Order Cancelled',
    subjectAr: 'سبيكورا — تم إلغاء الطلب',
    bodyEn: (c) => `Order ${c.orderNumber} has been cancelled.`,
    bodyAr: (c) => `تم إلغاء طلبك رقم ${c.orderNumber}.`,
  },
  PAYMENT_PAID: {
    subjectEn: 'SPICORA — Payment Confirmed',
    subjectAr: 'سبيكورا — تم تأكيد الدفع',
    bodyEn: (c) => `Payment for order ${c.orderNumber} (${c.totalEgp} EGP) succeeded.`,
    bodyAr: (c) => `تم استلام مبلغ ${c.totalEgp} ج.م للطلب رقم ${c.orderNumber} بنجاح.`,
  },
  PAYMENT_FAILED: {
    subjectEn: 'SPICORA — Payment Failed',
    subjectAr: 'سبيكورا — تعذر إتمام الدفع',
    bodyEn: (c) => `Payment for order ${c.orderNumber} could not be completed.`,
    bodyAr: (c) => `تعذر إتمام عملية الدفع للطلب رقم ${c.orderNumber}.`,
  },
};

export async function dispatchOrderNotification(event: NotificationEvent, ctx: NotificationContext): Promise<void> {
  // Never send real external messages during automated tests
  if (env.NODE_ENV === 'test') return;

  const tpl = TEMPLATES[event];
  const subject = ctx.locale === 'ar' ? tpl.subjectAr : tpl.subjectEn;
  const message = ctx.locale === 'ar' ? tpl.bodyAr(ctx) : tpl.bodyEn(ctx);

  // When SMTP_HOST is configured in production, integrate Nodemailer/Resend transport here.
  // Until credentials are supplied, log safely without exposing secrets.
  console.info(`[SPICORA Notification][${event}] To=${ctx.customerEmail} | Subject="${subject}" | Body="${message}"`);
}
