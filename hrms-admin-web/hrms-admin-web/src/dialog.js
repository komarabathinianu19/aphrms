import './dialog.css';

/** in-app replacement for the browser's confirm and prompt popups */
function open(message, withInput) {
  return new Promise(resolve => {
    const el = (tag, props) => Object.assign(document.createElement(tag), props);
    const box = el('dialog', { className: 'app-dialog' });
    const input = withInput ? el('textarea', { rows: 3 }) : null;
    input?.setAttribute('aria-label', message);
    const no = el('button', { type: 'button', textContent: 'Cancel' });
    const yes = el('button', { type: 'button', textContent: 'Confirm', className: 'yes' });
    const actions = el('div', {});
    actions.append(no, yes);
    box.append(el('h3', { textContent: 'AUROV HRMS' }), el('p', { textContent: message }), ...(input ? [input] : []), actions);
    let done = false;
    const finish = ok => {
      if (done) return;
      done = true;
      box.close();
      box.remove();
      resolve(withInput ? (ok ? input.value : null) : ok);
    };
    no.onclick = () => finish(false);
    yes.onclick = () => finish(true);
    box.addEventListener('cancel', e => { e.preventDefault(); finish(false); });
    box.addEventListener('keydown', e => e.stopPropagation());
    document.body.append(box);
    box.showModal();
    (input || no).focus();
  });
}

export const appConfirm = message => open(message, false);
export const appPrompt = message => open(message, true);
