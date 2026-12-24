// Delegate across Theme Editor replacements and Judge.me's asynchronous badge render.
if (!window.cozyNestBound) {
  window.cozyNestBound = true;
  // Match the theme's quantity-breaks calculation, including mixed variants.
  function selectedTotal(root, prices) {
    const variant = root.querySelector('product-form form input[name="id"]');
    const unit = prices[variant?.value];
    if (!Number.isFinite(unit)) return null;
    const radio = root.querySelector('quantity-breaks input[name="quantity"]:checked');
    const offer = radio?.nextElementSibling;
    if (!offer) return unit * Number(root.querySelector('quantity-input input[name="quantity"]')?.value || 1);
    const count = Number(offer.dataset.quantity);
    const items = [...offer.querySelectorAll('.quantity-break__selector-item')];
    const subtotal = items.length === count
      ? items.reduce((sum, item) => sum + prices[item.dataset.selectedId], 0)
      : unit * count;
    return Math.round(subtotal * Number(offer.dataset.percentageLeft) - Number(offer.dataset.fixedDiscount || 0));
  }

  const money = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
  function mount(root) {
    const prices = JSON.parse(root.querySelector('.cn-prices')?.textContent || '{}');
    const terms = root.querySelector('.cn-terms');
    const picker = root.querySelector('variant-selects');
    const color = picker?.querySelector('.product-form__input--swatches');
    const label = color?.querySelector('.form__label');
    const name = document.createElement('span');
    if (label && !label.querySelector('[id^="custom-label"]')) label.append(name);

    function refresh() {
      const current = color?.querySelector('input:checked')?.value;
      name.textContent = current ? ' – ' + current : '';
      // Keep input values, IDs and the theme's hidden availability text intact.
      picker?.querySelectorAll('.product-form__input--pills input[type=radio] + label').forEach(el => {
        const node = el.firstChild;
        const match = el.previousElementSibling.value.match(/^(.+?)\s*[-–]\s*Diameter\s*(\d+)\s*cm$/i);
        if (!match || node?.nodeType !== Node.TEXT_NODE) return;
        const compact = match[1] + ' – ' + match[2] + ' cm';
        if (node.data !== compact) node.data = compact;
      });
      if (!terms) return;
      const total = selectedTotal(root, prices);
      terms.hidden = !(total > 0) || root.querySelector('.product-form__submit')?.disabled;
      if (!terms.hidden) terms.querySelector('[data-part]').textContent = money.format(Math.round(total / 3) / 100);
    }

    const update = () => queueMicrotask(refresh);
    root.addEventListener('change', update);
    const observer = new MutationObserver(update);
    observer.observe(root, { subtree: true, attributes: true,
      attributeFilter: ['checked','value','data-selected-id','data-quantity','data-percentage-left','data-fixed-discount','disabled'] });
    const main = root.querySelector('.product-form__submit');
    const sticky = root.querySelector('.sticky-atc');
    const visibility = new IntersectionObserver(([entry]) => {
      sticky?.classList.toggle('cn-past', !entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    if (main && sticky) visibility.observe(main);
    refresh();
    root.closest('.shopify-section')?.addEventListener('shopify:section:unload', () => {
      observer.disconnect();
      visibility.disconnect();
    }, { once: true });
  }
  document.querySelectorAll('.cn-main').forEach(mount);
  document.addEventListener('shopify:section:load', e => e.target.querySelectorAll('.cn-main').forEach(mount));

  document.addEventListener('click', event => {
    const play = event.target.closest('.cn-play');
    if (play) {
      const modal = play.nextElementSibling;
      const video = modal.querySelector('video');
      modal.showModal();
      modal.addEventListener('close', () => video.pause(), { once: true });
      video.play().catch(() => { /* Native controls remain available. */ });
    }
    const link = event.target.closest('.cn-chart[href="#cn-sizes"]');
    if (link) {
      const dialog = link.closest('.cn-main').querySelector('.cn-chart-modal');
      const chart = document.querySelector('#cn-sizes');
      if (!dialog || !chart) return;
      event.preventDefault();
      const copy = chart.closest('.cn-sizes').cloneNode(true);
      copy.querySelector('#cn-sizes').removeAttribute('id');
      dialog.querySelector('.cn-chart-content').replaceChildren(copy);
      dialog.showModal();
    }
    if (event.target.matches('dialog.cn-modal')) event.target.close();
  });
  document.addEventListener('click', event => {
    const target = event.target;
    if (!target.closest('.cn-main')) return;
    if (target.closest('.cn-badge .jdgm-preview-badge')) {
      const reviews = document.getElementById('cn-reviews');
      if (!reviews) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      reviews.scrollIntoView();
      return;
    }
    // The legacy sticky handler calls a missing handleSubmit method.
    const button = target.closest('.sticky-atc button.main-product-atc');
    if (!button) return;
    const form = button.form;
    const submitter = form?.querySelector('[type="submit"]');
    if (!submitter) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (button.disabled || submitter.disabled || submitter.getAttribute('aria-disabled') === 'true') return;
    form.requestSubmit(submitter);
  }, true);
}
