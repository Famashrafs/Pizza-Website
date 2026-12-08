import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from 'react-i18next';
import {
  faCheck,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import {
  ORDER_STATUS_META,
  getOrderStatusFlow,
  normalizeOrderStatus,
} from '../config/orderStatus';

// Where the order is, in one glance: the current state in large type, the
// sentence that says what happens next, then the steps as a short vertical
// timeline. Vertical by design, not as a fallback: a horizontal stepper is the
// first thing to overflow on a phone, and the order of the steps is easier to
// read down the page than across it.
function OrderStatusTracker({ order }) {
  const { t } = useTranslation();
  const fulfillmentType = order?.fulfillmentType || 'delivery';
  const flow = getOrderStatusFlow(fulfillmentType);
  const current = normalizeOrderStatus(order.orderStatus);
  const cancelled = order?.isCancelled || current === 'cancelled';
  const currentIndex = flow.indexOf(current);

  // Legacy orders may carry old, non-canonical status values. Fall back to the
  // first step of the flow when nothing matches.
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;
  const currentMeta = ORDER_STATUS_META[flow[activeIndex]] || {};
  const currentLabel = cancelled
    ? t('common.orderStatus.cancelled')
    : t(currentMeta.labelKey, { defaultValue: currentMeta.label });
  const currentDescription = cancelled
    ? t('orders.cancelledStepDescription')
    : t(currentMeta.descriptionKey, { defaultValue: currentMeta.description });

  return (
    <section className="order-progress" aria-label={t('checkout.orderProgress')}>
      <p className="order-progress-title">{t('checkout.orderProgress')}</p>
      <p className={`order-progress-now ${cancelled ? 'is-cancelled' : ''}`}>
        {currentLabel}
      </p>
      {currentDescription && (
        <p className="order-progress-next">{currentDescription}</p>
      )}

      <ol className="order-progress-list">
        {flow.map((key, index) => {
          const meta = ORDER_STATUS_META[key] || {};
          const done = !cancelled && index < activeIndex;
          const isCurrent = !cancelled && index === activeIndex;
          const state = done ? 'is-done' : isCurrent ? 'is-current' : 'is-upcoming';

          return (
            <li
              key={key}
              className={`order-progress-step ${state}`}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="order-progress-dot" aria-hidden="true">
                {done && <FontAwesomeIcon icon={faCheck} />}
              </span>
              <span className="order-progress-label">
                {isCurrent
                  ? t('checkout.orderProgressNow')
                  : t(meta.labelKey, { defaultValue: meta.label })}
              </span>
            </li>
          );
        })}
        {cancelled && (
          <li className="order-progress-step is-cancelled-step" aria-current="step">
            <span className="order-progress-dot" aria-hidden="true">
              <FontAwesomeIcon icon={faXmark} />
            </span>
            <span className="order-progress-label">
              {t('checkout.orderProgressNow')}
            </span>
          </li>
        )}
      </ol>
    </section>
  );
}

export default OrderStatusTracker;
