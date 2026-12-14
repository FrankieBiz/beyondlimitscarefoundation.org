/**
 * Contact form — async submit with inline success state
 * Extracted from inline script for CSP compliance.
 */
document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contact-form');
  if (!contactForm) return;

  contactForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn = contactForm.querySelector('[type="submit"]');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending\u2026';

    try {
      const res = await fetch(contactForm.action, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { 'Accept': 'application/json' }
      });

      if (res.ok) {
        // Replace the entire form panel with a success message
        const panel = contactForm.closest('.contact-form-panel');
        // Clear children safely instead of innerHTML
        while (panel.firstChild) panel.removeChild(panel.firstChild);

        const wrapper = document.createElement('div');
        wrapper.className = 'form-success';

        const iconDiv = document.createElement('div');
        iconDiv.className = 'form-success-icon';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '32');
        svg.setAttribute('height', '32');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2.5');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        polyline.setAttribute('points', '20 6 9 17 4 12');
        svg.appendChild(polyline);
        iconDiv.appendChild(svg);

        const heading = document.createElement('h3');
        heading.textContent = 'Message Sent!';

        const para = document.createElement('p');
        para.textContent = 'Thank you for reaching out. We\u2019ll get back to you within 1\u20132 business days.';

        wrapper.appendChild(iconDiv);
        wrapper.appendChild(heading);
        wrapper.appendChild(para);
        panel.appendChild(wrapper);
      } else {
        btn.disabled = false;
        btn.textContent = originalText;
        let err = contactForm.querySelector('.form-error');
        if (!err) {
          err = document.createElement('p');
          err.className = 'form-error';
          err.setAttribute('role', 'alert');
          contactForm.appendChild(err);
        }
        err.textContent = 'Something went wrong. Please email us directly at francis@beyondlimitscarefoundation.org or dariel@beyondlimitscarefoundation.org';
      }
    } catch {
      btn.disabled = false;
      btn.textContent = originalText;
      let err = contactForm.querySelector('.form-error');
      if (!err) {
        err = document.createElement('p');
        err.className = 'form-error';
        err.setAttribute('role', 'alert');
        contactForm.appendChild(err);
      }
      err.textContent = 'Network error. Please check your connection or email francis@beyondlimitscarefoundation.org';
    }
  });
});
