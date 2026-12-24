// Delegate across Theme Editor replacements and Judge.me's asynchronous badge render.
if (!window.cozyNestBound) {
  window.cozyNestBound = true;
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
