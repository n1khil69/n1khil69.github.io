// Only show a confirmation when the delivery service explicitly accepts the message.
export function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;
  const submit = document.getElementById('contactSubmit');
  const status = document.getElementById('contactStatus');
  const recovery = document.getElementById('contactRecovery');
  const copyDraft = document.getElementById('copyContactDraft');
  const nameInput = form.elements.namedItem('name');
  const emailInput = form.elements.namedItem('email');
  const messageInput = form.elements.namedItem('message');
  if (!submit || !status || !nameInput || !emailInput || !messageInput || form.dataset.contactReady) return;
  form.dataset.contactReady = 'true';
  const submitLabel = submit.querySelector('span') || submit;
  let submitting = false;
  let requestSequence = 0;
  let activeRequest;

  function restore() {
    requestSequence += 1;
    activeRequest?.abort();
    activeRequest = null;
    submitting = false;
    submit.disabled = false;
    form.removeAttribute('aria-busy');
    form.classList.remove('is-delivered');
    const existingCard = form.querySelector('#deliveryCard');
    if (existingCard) existingCard.remove();
    submitLabel.textContent = 'Send message';
    recovery.hidden = true;
    status.replaceChildren();
  }

  function showDeliveryFailure(message) {
    form.classList.remove('is-delivered');
    form.querySelector('#deliveryCard')?.remove();
    status.textContent = message;
    recovery.hidden = false;
    submitLabel.textContent = 'Try again';
  }

  copyDraft.addEventListener('click', async () => {
    const draft = [messageInput.value.trim(), nameInput.value.trim(), emailInput.value.trim()].join('\n\n');
    try {
      await navigator.clipboard.writeText(draft);
      status.textContent = 'Draft copied. Paste it into a LinkedIn message to Nikhil.';
    } catch {
      messageInput.focus();
      messageInput.select();
      status.textContent = 'Your message is selected. Copy it and paste it into a LinkedIn message to Nikhil.';
    }
  });

  function showDeliveryConfirmation() {
    const restoreFormFocus = form.contains(document.activeElement);
    const existingCard = form.querySelector('#deliveryCard');
    if (existingCard) existingCard.remove();

    form.classList.add('is-delivered');

    const card = document.createElement('div');
    card.className = 'delivery-card';
    card.id = 'deliveryCard';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    card.innerHTML = `
      <h3>Thanks for the note.</h3>
      <p>Your message was accepted by the delivery service.</p>
      <button type="button" class="primary-link" id="sendAnother">Send another note</button>
    `;

    form.appendChild(card);
    if (restoreFormFocus) card.querySelector('#sendAnother')?.focus({ preventScroll: true });

    card.querySelector('#sendAnother')?.addEventListener('click', () => {
      form.reset();
      restore();
      nameInput.focus();
    });

  }

  [nameInput, emailInput, messageInput].forEach((field) => {
    field.addEventListener('invalid', () => field.setAttribute('aria-invalid', 'true'));
    field.addEventListener('input', () => {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); // Stop full-page navigation / FormSubmit redirect!

    if (submitting) return;

    const nameVal = nameInput.value.trim();
    const emailVal = emailInput.value.trim();
    const messageVal = messageInput.value.trim();

    nameInput.setCustomValidity(nameVal ? '' : 'Please enter your name.');
    messageInput.setCustomValidity(
      messageVal.length >= 10 ? '' : 'Please write at least 10 characters.'
    );

    if (!form.reportValidity() || form.elements.namedItem('_honey')?.value) {
      return;
    }

    submitting = true;
    recovery.hidden = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    submitLabel.textContent = 'Sending message…';
    status.textContent = 'Sending your note. Waiting for confirmation from the delivery service…';


    const requestId = ++requestSequence;
    const controller = new AbortController();
    activeRequest = controller;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 20000);
    try {
      const payload = {
        name: nameVal,
        email: emailVal,
        message: messageVal,
        _subject: 'New portfolio message — Nikhil Sharma',
        _template: 'table',
        _captcha: 'false',
      };

      const response = await fetch(
        'https://formsubmit.co/ajax/nikhil.sharma275@gmail.com',
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
          },
          body: new URLSearchParams(payload),
          signal: controller.signal,
        }
      );

      let data = {};
      try {
        data = await response.json();
      } catch {
        /* fallback */
      }

      if (requestId !== requestSequence) return;
      if (response.ok && (data?.success === 'true' || data?.success === true)) {
        status.textContent = 'Your message was accepted by the delivery service.';
        showDeliveryConfirmation();
      } else if (typeof data?.message === 'string' && /activat/i.test(data.message)) {
        showDeliveryFailure(
          'The contact form is awaiting activation. You can copy your draft for LinkedIn or try again later.'
        );
      } else {
        showDeliveryFailure(
          'The delivery service did not confirm your message. You can copy your draft for LinkedIn or try again.'
        );
      }
    } catch {
      if (requestId !== requestSequence) return;
      showDeliveryFailure(
        timedOut
          ? 'The delivery service timed out. Delivery is unconfirmed. You can copy your draft for LinkedIn or try again.'
          : 'The connection failed before delivery was confirmed. You can copy your draft for LinkedIn or try again.'
      );
    } finally {
      clearTimeout(timeout);
      if (requestId === requestSequence) {
        activeRequest = null;
        submitting = false;
        form.removeAttribute('aria-busy');
        submit.disabled = form.classList.contains('is-delivered');
      }
    }
  });

  window.addEventListener('pageshow', restore);
}
