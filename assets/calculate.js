(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const scope = byId('estimate');
  const trial = byId('trial');
  const agreement = byId('agreement');
  const result = byId('result');
  const quantity = byId('quantity');
  const root = document.documentElement;
  const min = BigInt(quantity.dataset.min);
  const models = [...scope.querySelectorAll('[name=model]')];
  const colours = [...scope.querySelectorAll('[name=felt]')];
  const examples = [...trial.querySelectorAll('[data-field]')];
  const errors = [...trial.querySelectorAll('fieldset .c-alert, .c-agree .c-alert')];
  let isValid = false;
  let submitted = false;
  const digits = new Intl.NumberFormat('ru-RU', {useGrouping: 'always'});
  const rubles = n => digits.format(n).replaceAll('\u00a0', ' ') + ' ₽';

  function position(id) {
    const element = byId(id);
    element.focus({preventScroll: true});
    element.scrollIntoView({block: 'start'});
    history.replaceState(history.state, '', '#' + id);
  }

  function clearResult() {
    result.hidden = true;
    byId('trial-success').hidden = byId('trial-failure').hidden = true;
    if (location.hash === '#result') history.replaceState(history.state, '', '#request');
  }

  function calculate() {
    const raw = quantity.value.trim();
    // Reject pasted free text. Keep numeric fractions visible for correction.
    if (!/^-?\d*(?:[.,]\d*)?$/.test(raw)) quantity.value = '';
    const reason = !raw ? 'empty' : !/^-?\d+$/.test(raw) ? 'integer' :
      BigInt(raw) < min ? 'minimum' : '';
    isValid = !reason;
    const model = models.find(node => node.checked);
    const colour = colours.find(node => node.checked);
    const count = isValid ? BigInt(raw) : null;
    root.dataset.model = model.value;
    root.dataset.felt = colour.value;
    root.dataset.qty = isValid ? String(count) : '';
    byId('quantity-figure').textContent = isValid ? ' · ' + count : '';

    document.querySelectorAll('[data-pick]').forEach(link => {
      link.setAttribute('aria-current', String(link.dataset.pick === model.value));
    });
    quantity.setAttribute('aria-invalid', String(!isValid));
    byId('count-error').hidden = isValid;
    if (isValid) quantity.removeAttribute('aria-describedby');
    else quantity.setAttribute('aria-describedby', 'invalid-count-title invalid-count-' + reason);
    scope.querySelectorAll('[data-invalid]').forEach(note => {
      note.id = 'invalid-count-' + note.dataset.invalid;
      note.hidden = note.dataset.invalid !== reason;
    });
    byId('less').disabled = !isValid || count <= min;
    byId('more').disabled = !isValid;
    byId('to-request').setAttribute('aria-disabled', String(!isValid));
    byId('to-request').href = isValid ? '#request' : '#quantity';
    byId('bill-valid').hidden = !isValid;
    byId('no-choice').hidden = isValid;
    byId('bill-invalid').hidden = isValid;
    byId('summary').hidden = !isValid;
    byId('failure').disabled = byId('success').disabled = !isValid;
    const description = isValid
      ? [model.nextElementSibling.textContent, colour.nextElementSibling.textContent, count + ' шт.'].join(' · ')
      : '';
    byId('summary').textContent = byId('bill-selection').textContent = description;
    const price = BigInt(model.dataset.price);
    byId('bill-formula').textContent = isValid ? rubles(price) + ' × ' + count : '';
    byId('bill-total').textContent = isValid ? rubles(price * count) : '';
    if (submitted) validate();
    clearResult();
  }

  function step(increment) {
    if (!isValid) return;
    quantity.value = String(BigInt(quantity.value) + increment);
    calculate();
    if (increment < 0 && byId('less').disabled) quantity.focus({preventScroll: true});
  }
  byId('less').addEventListener('click', () => step(-1n));
  byId('more').addEventListener('click', () => step(1n));
  quantity.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      byId('to-request').click();
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && isValid) {
      event.preventDefault();
      if (event.key === 'ArrowUp' || !byId('less').disabled) step(event.key === 'ArrowUp' ? 1n : -1n);
    }
  });
  quantity.addEventListener('input', calculate);
  quantity.addEventListener('change', () => {
    if (isValid) quantity.value = String(BigInt(quantity.value));
  });
  [...models, ...colours].forEach(input => input.addEventListener('change', calculate));
  document.querySelectorAll('[data-pick]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      models.find(input => input.value === link.dataset.pick).checked = true;
      calculate();
    });
  });
  byId('to-request').addEventListener('click', event => {
    if (!isValid) {
      event.preventDefault();
      quantity.focus();
    }
  });

  // Fixed examples live exclusively in these output elements. No editable contact fields.
  function setExample(button, value) {
    const output = byId('example-' + button.dataset.field);
    const selected = value === button.dataset.value;
    output.value = value;
    output.hidden = !value;
    button.textContent = selected ? button.dataset.remove : button.dataset.insert;
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-invalid', 'false');
    byId('bad-email').setAttribute('aria-pressed', String(byId('example-email').value === 'office'));
  }

  function validate() {
    const city = byId('example-city').value;
    const email = byId('example-email').value;
    const badEmail = email !== '' && email !== trial.querySelector('[data-field=email]').dataset.value;
    byId('no-city').hidden = !submitted || !!city;
    byId('no-email').hidden = !submitted || !!email;
    byId('email-format').hidden = !badEmail;
    byId('no-agreement').hidden = !submitted || agreement.checked;
    for (const control of [...examples, agreement]) {
      const field = control.closest('fieldset, .c-agree');
      const invalid = !!field.querySelector('.c-alert:not([hidden])');
      control.setAttribute('aria-invalid', String(invalid));
      const notes = [...field.querySelectorAll('.c-alert:not([hidden])')].map(node => node.id);
      if (control === agreement) notes.unshift('agreement-note');
      if (notes.length) control.setAttribute('aria-describedby', notes.join(' '));
      else control.removeAttribute('aria-describedby');
    }
    const first = trial.querySelector('[aria-invalid=true]');
    byId('trial-errors').hidden = !first && (!submitted || isValid);
    return !isValid ? byId('edit') : first;
  }

  function run(fail) {
    submitted = true;
    const first = validate();
    clearResult();
    if (first) {
      first.focus({preventScroll: true});
      first.scrollIntoView({block: 'center'});
      return;
    }
    result.hidden = false;
    byId(fail ? 'trial-failure' : 'trial-success').hidden = false;
    position('result');
  }

  for (const button of examples) {
    button.dataset.insert = button.textContent;
    button.addEventListener('click', () => {
      const chosen = button.getAttribute('aria-pressed') === 'true';
      setExample(button, chosen ? '' : button.dataset.value);
      clearResult();
      validate();
    });
  }
  byId('bad-email').addEventListener('click', () => {
    setExample(trial.querySelector('[data-field=email]'), 'office');
    clearResult();
    validate();
  });
  agreement.addEventListener('change', () => { clearResult(); validate(); });
  trial.addEventListener('submit', event => { event.preventDefault(); run(false); });
  byId('failure').addEventListener('click', () => run(true));
  byId('retry').addEventListener('click', () => run(false));
  byId('correct').addEventListener('click', event => {
    event.preventDefault();
    position('request');
    examples[0].focus();
  });
  function reset() {
    submitted = false;
    agreement.checked = false;
    for (const button of examples) setExample(button, '');
    for (const error of errors) error.hidden = true;
    clearResult();
    validate();
  }
  trial.addEventListener('reset', event => { event.preventDefault(); reset(); examples[0].focus(); });
  models.find(input => input.value === root.dataset.model).checked = true;
  colours.find(input => input.value === root.dataset.felt).checked = true;
  quantity.value = root.dataset.qty;
  calculate();
  reset();
})();
