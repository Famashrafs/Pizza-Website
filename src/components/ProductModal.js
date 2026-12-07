import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from 'react-i18next';
import {
  faXmark,
  faStar,
  faMinus,
  faPlus,
} from '@fortawesome/free-solid-svg-icons';
import {
  calculateUnitPrice,
  calculateTotal,
  normalizeQty,
  resolveCrust,
  resolveSize,
  validateConfiguration,
} from '../utils/cartItem';
import { formatMoney, isolateDirection } from '../i18n/format';
import {
  localizedOptionLabel,
  localizedProductCategory,
  localizedProductDescription,
  localizedProductName,
} from '../utils/menuTranslations';

const MAX_INSTRUCTIONS = 200;
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function ProductModal({
  product,
  initialConfig = null,
  mode = 'add',
  onClose,
  onConfirm,
}) {
  const { t, i18n } = useTranslation();
  const sizes = product.sizes || [];
  const crusts = (product.crusts || []).filter(
    (crustOption) => crustOption.available !== false
  );
  const toppingsList = product.toppings || [];
  const maxToppings = Number(product.maxToppings) || 0;

  const [size, setSize] = useState(() =>
    resolveSize(product, initialConfig?.sizeLabel)
  );
  const [crust, setCrust] = useState(() =>
    resolveCrust(product, initialConfig?.crustId)
  );
  const [selectedToppingIds, setSelectedToppingIds] = useState(() => {
    const ids = initialConfig?.toppingIds || [];
    const valid = toppingsList
      .filter((topping) => topping.available !== false && ids.includes(topping.id))
      .map((topping) => topping.id);
    return maxToppings > 0 ? valid.slice(0, maxToppings) : valid;
  });
  const [qty, setQty] = useState(() => normalizeQty(initialConfig?.qty ?? 1));
  const [instructions, setInstructions] = useState(
    () => initialConfig?.instructions || ''
  );
  const [showErrors, setShowErrors] = useState(false);

  // Display-only translations. The option objects kept in state (and handed to
  // onConfirm) stay the originals so cart identity and prices never change.
  const displayName = localizedProductName(product, i18n.language);
  const displayDescription = localizedProductDescription(product, i18n.language);
  const displayCategory = localizedProductCategory(product, i18n.language);
  const optionLabel = (section, option) =>
    localizedOptionLabel(product, section, option, i18n.language);

  const instructionSuggestions = [
    t('menu.suggestionNoOnions'),
    t('menu.suggestionExtraCrispy'),
    t('menu.suggestionCutInto8'),
  ];

  const formatAdjust = (value) => {
    const amount = Number(value) || 0;
    if (amount === 0) return t('menu.included');
    // The sign belongs to the number: "+$2.00" / "-$2.00" must stay one
    // left-to-right run or an RTL paragraph renders it as "$2.00-".
    const price = isolateDirection(formatMoney(Math.abs(amount), i18n.language));
    return amount > 0
      ? t('menu.pricePlus', { price })
      : t('menu.priceAdjustMinus', { price });
  };

  const translateValidationError = (error) => {
    const message = String(error);
    let match = message.match(/^Remove unavailable toppings:\s*(.+)\.$/);
    if (match) {
      return t('menu.errorRemoveUnavailableToppings', { toppings: match[1] });
    }
    match = message.match(/^Choose at most (\d+) toppings?\.$/);
    if (match) {
      return t('menu.errorMaxToppings', { count: Number(match[1]) });
    }
    match = message.match(
      /^Special instructions must be (\d+) characters? or fewer\.$/
    );
    if (match) {
      return t('menu.errorInstructionsLength', { count: Number(match[1]) });
    }
    if (message === 'Please select a size.') {
      return t('menu.errorSelectSize');
    }
    if (message === 'Please select a crust.') {
      return t('menu.errorSelectCrust');
    }
    if (message === 'One or more selected toppings are no longer available.') {
      return t('menu.errorToppingsUnavailable');
    }
    if (message === 'Quantity must be a whole number of at least 1.') {
      return t('menu.errorQuantity');
    }
    return message;
  };

  const dialogRef = useRef(null);
  const previouslyFocused = useRef(null);

  const selectedToppings = useMemo(
    () =>
      (product.toppings || []).filter((topping) =>
        selectedToppingIds.includes(topping.id)
      ),
    [product.toppings, selectedToppingIds]
  );

  const unitPrice = calculateUnitPrice(product, {
    size,
    crust,
    toppings: selectedToppings,
  });
  const total = calculateTotal(product, {
    size,
    crust,
    toppings: selectedToppings,
    qty,
  });
  const validation = validateConfiguration(product, {
    size,
    crust,
    toppings: selectedToppings,
    qty,
    instructions,
  });

  const atMax = maxToppings > 0 && selectedToppingIds.length >= maxToppings;

  useEffect(() => {
    previouslyFocused.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (dialogRef.current) {
      dialogRef.current.focus();
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused.current && previouslyFocused.current.focus) {
        previouslyFocused.current.focus();
      }
    };
  }, [onClose]);

  const handleTab = (event) => {
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const nodes = Array.from(
      dialogRef.current.querySelectorAll(FOCUSABLE)
    ).filter((node) => node.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const setQtyBy = (delta) => setQty((current) => normalizeQty(current + delta));

  const toggleTopping = (id) => {
    setShowErrors(false);
    setSelectedToppingIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((value) => value !== id);
      }
      if (maxToppings > 0 && prev.length >= maxToppings) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const toggleSuggestion = (text) => {
    setInstructions((prev) => {
      if (prev.includes(text)) {
        return prev
          .replace(text, '')
          .replace(/,\s*,/g, ',')
          .replace(/^[,\s]+|[,\s]+$/g, '');
      }
      const next = prev.trim() ? `${prev.trim()}, ${text}` : text;
      return next.slice(0, MAX_INSTRUCTIONS);
    });
  };

  const handleSubmit = () => {
    if (!validation.valid) {
      setShowErrors(true);
      return;
    }
    onConfirm({ size, crust, toppings: selectedToppings, qty, instructions });
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={handleTab}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label={t('menu.ariaCloseModal')}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>

        <div className="modal-media">
          <img src={product.image} alt={displayName} />
        </div>

        <div className="modal-content">
          <div className="modal-scroll">
            <div className="product-meta">
              <span className="product-category">{displayCategory}</span>
              <span className="product-rating">
                <FontAwesomeIcon icon={faStar} /> {product.rating.toFixed(1)}
              </span>
            </div>
            <h3 id="product-modal-title">{displayName}</h3>
            <p className="product-desc" dir="auto">{displayDescription}</p>

            {product.ingredients && product.ingredients.length > 0 && (
              <div className="ingredient-chips">
                {product.ingredients.map((ingredient) => (
                  <span key={ingredient} className="ingredient-chip">
                    {ingredient}
                  </span>
                ))}
              </div>
            )}

            {sizes.length > 0 && (
              <fieldset className="option-group">
                <legend>{t('menu.size')}</legend>
                <div className="choice-row">
                  {sizes.map((option) => {
                    const active = Boolean(size) && size.label === option.label;
                    return (
                      <label
                        key={option.id || option.label}
                        className={`option-choice ${active ? 'selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="product-size"
                          value={option.label}
                          checked={active}
                          onChange={() => {
                            setShowErrors(false);
                            setSize(option);
                          }}
                        />
                        <span className="option-face">
                          <span className="option-label">{optionLabel('sizes', option)}</span>
                          <small className="option-price">
                            {formatAdjust(option.adjust)}
                          </small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {crusts.length > 0 && (
              <fieldset className="option-group">
                <legend>{t('menu.crust')}</legend>
                <div className="choice-row">
                  {crusts.map((option) => {
                    const active = Boolean(crust) && crust.id === option.id;
                    return (
                      <label
                        key={option.id}
                        className={`option-choice ${active ? 'selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="product-crust"
                          value={option.id}
                          checked={active}
                          onChange={() => {
                            setShowErrors(false);
                            setCrust(option);
                          }}
                        />
                        <span className="option-face">
                          <span className="option-label">{optionLabel('crusts', option)}</span>
                          <small className="option-price">
                            {formatAdjust(option.price)}
                          </small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {toppingsList.length > 0 && (
              <fieldset className="option-group">
                <legend>
                  {t('menu.extraToppings')}
                  {maxToppings > 0 && (
                    <span className={`option-count ${atMax ? 'at-max' : ''}`}>
                      {selectedToppingIds.length}/{maxToppings}
                    </span>
                  )}
                </legend>
                <div className="topping-options">
                  {toppingsList.map((option) => {
                    const checked = selectedToppingIds.includes(option.id);
                    const unavailable = option.available === false;
                    const disabled = unavailable || (!checked && atMax);
                    return (
                      <label
                        key={option.id}
                        className={`topping-option ${checked ? 'selected' : ''} ${
                          disabled ? 'disabled' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleTopping(option.id)}
                          aria-label={
                            unavailable
                              ? t('menu.ariaToppingUnavailable', {
                                  name: optionLabel('toppings', option),
                                })
                              : optionLabel('toppings', option)
                          }
                        />
                        <span className="topping-name">
                          {optionLabel('toppings', option)}
                        </span>
                        <small className="topping-price">
                          {unavailable
                            ? t('menu.soldOut')
                            : t('menu.pricePlus', {
                                price: isolateDirection(
                                  formatMoney(option.price, i18n.language)
                                ),
                              })}
                        </small>
                      </label>
                    );
                  })}
                </div>
                {maxToppings > 0 && (
                  <p className={`option-note ${atMax ? 'at-max' : ''}`}>
                    {atMax
                      ? t('menu.maxToppingsReached', { count: maxToppings })
                      : t('menu.chooseUpToToppings', { count: maxToppings })}
                  </p>
                )}
              </fieldset>
            )}

            <div className="option-group">
              <label className="option-legend" htmlFor="product-instructions">
                {t('menu.specialInstructions')}
              </label>
              <textarea
                id="product-instructions"
                className="instructions-input"
                maxLength={MAX_INSTRUCTIONS}
                placeholder={t('menu.instructionsPlaceholder')}
                value={instructions}
                onChange={(event) =>
                  setInstructions(event.target.value.slice(0, MAX_INSTRUCTIONS))
                }
                aria-describedby="product-instructions-meta"
              />
              <div className="instructions-suggestions">
                {instructionSuggestions.map((text) => {
                  const active = instructions.includes(text);
                  return (
                    <button
                      key={text}
                      type="button"
                      className={`instruction-chip ${active ? 'active' : ''}`}
                      onClick={() => toggleSuggestion(text)}
                      aria-pressed={active}
                    >
                      {text}
                    </button>
                  );
                })}
                <span id="product-instructions-meta" className="instructions-count">
                  {instructions.length}/{MAX_INSTRUCTIONS}
                </span>
              </div>
            </div>

            {showErrors && !validation.valid && (
              <div className="modal-error" role="alert">
                {validation.errors.map((error) => (
                  <p key={error}>{translateValidationError(error)}</p>
                ))}
              </div>
            )}
          </div>

          <div className="modal-foot">
            <div className="modal-total">
              <span className="modal-total-label">{t('menu.total')}</span>
              <span className="modal-total-value">
                {formatMoney(total, i18n.language)}
              </span>
              <small>
                {t('menu.priceEach', {
                  price: isolateDirection(formatMoney(unitPrice, i18n.language)),
                })}
              </small>
            </div>

            <div className="qty-stepper" role="group" aria-label={t('menu.ariaQuantity')}>
              <button
                type="button"
                onClick={() => setQtyBy(-1)}
                disabled={qty <= 1}
                aria-label={t('menu.ariaDecreaseQuantity')}
              >
                <FontAwesomeIcon icon={faMinus} />
              </button>
              <span aria-live="polite">{qty}</span>
              <button
                type="button"
                onClick={() => setQtyBy(1)}
                aria-label={t('menu.ariaIncreaseQuantity')}
              >
                <FontAwesomeIcon icon={faPlus} />
              </button>
            </div>

            <button
              type="button"
              className="product-add modal-add"
              onClick={handleSubmit}
              aria-disabled={!validation.valid}
            >
              {mode === 'edit' ? t('menu.updateCart') : t('menu.addToCart')} ·{' '}
              {isolateDirection(formatMoney(total, i18n.language))}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductModal;
