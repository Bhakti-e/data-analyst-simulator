// The write or decide step: compose, self-review and the read-only view of what was sent.
import { $, el, icon, bars } from '../dom.js';

/* ---------- Pure ---------- */

export function restore(raw, choices = []) {
  const known = id => choices.some(item => item.id === id);
  const mail = (Array.isArray(raw?.mail) ? raw.mail : [])
    .filter(item => (item?.from === 'you' || item?.from === 'them') && known(item.choice))
    .map(item => ({ from: item.from, choice: item.choice, ...(item.from === 'them' ? { approved: !!choices.find(c => c.id === item.choice).correct } : {}) }))
    .slice(-40);
  const approved = mail.some(item => item.from === 'them' && item.approved);
  return {
    choice: known(raw?.choice) ? raw.choice : '',
    status: approved ? 'approved' : mail.length ? 'revise' : 'draft',
    mail
  };
}

export const isDone = state => state.status === 'approved';

// Counts words the way the email check does, so the number shown is the number that is checked.
export function wordCount(text, min) {
  const words = String(text).toLowerCase().split(/\s+/).map(word => word.replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean);
  if (words.length < min) return { met: false, line: 'Write at least ' + min + ' words of your own. ' + words.length + ' so far.' };
  if (new Set(words).size < Math.ceil(min * 0.6)) return { met: false, line: 'Those words repeat. Use at least ' + min + ' words of your own.' };
  return { met: true, line: words.length + ' words. The ' + min + '-word minimum is met.' };
}

/* ---------- Screen ---------- */

export function mount({ day, getState, dispatch, redraw }) {
  const config = day.message;
  const host = $('sendView');
  // Wording that depends on how far along a day is may be given as a function of its state.
  const say = value => typeof value === 'function' ? value(getState()) : value;
  const heading = text => el('h2', { id: 'sendHeading', class: 'page-title', tabindex: '-1', text });
  const failure = (id, text) => el('p', { id, class: 'field-error', role: 'alert', hidden: true }, icon('alert'), text);

  function choices() {
    return el('fieldset', { class: 'choices' },
      el('legend', { text: config.legend }),
      config.choices.map(option => {
        const radio = el('input', { type: 'radio', name: 'next', value: option.id, onchange: () => {
          dispatch({ type: 'choose', choice: option.id });
          const error = $('choiceError');
          if (error) error.hidden = true;
        } });
        radio.checked = getState().choice === option.id;
        return el('label', { class: 'choice' }, radio, el('span', { text: option.label }));
      }));
  }

  function compose() {
    const state = getState();
    const lastReply = state.status === 'revise' ? [...state.mail].reverse().find(item => item.from !== 'you') : null;
    const parts = [heading(say(config.heading)), el('p', { class: 'muted to', text: config.to })];
    if (!config.text) {
      parts.push(bars(config.chart(state)), choices(), failure('choiceError', ''));
    } else {
      const count = el('p', { id: 'wordCount', class: 'word-count' });
      const showCount = () => {
        const result = wordCount(getState().message, say(config.text.min));
        count.classList.toggle('is-met', result.met);
        count.replaceChildren(...(result.met ? [icon('check'), result.line] : [result.line]));
      };
      const box = el('textarea', {
        id: 'message', rows: '4', maxlength: '4000', 'aria-describedby': 'wordCount requirements', placeholder: say(config.text.placeholder),
        oninput: event => {
          dispatch({ type: 'message', text: event.target.value });
          showCount();
          $('messageError').hidden = true;
          event.target.removeAttribute('aria-invalid');
        }
      });
      box.value = state.message;
      parts.push(
        lastReply
          // Already read on the reply screen, so a phone shows one line that opens.
          ? el('details', { id: 'requirements', class: 'fixes', open: !window.matchMedia('(max-width: 760px)').matches },
            el('summary', { text: 'What to fix: ' + config.fixNames(lastReply) }),
            el('ul', {}, config.fixes(lastReply).map(line => el('li', { text: line }))))
          : el('p', { id: 'requirements', class: 'requirement', text: say(config.requirement) }),
        ...(config.choices.length ? [choices(), failure('choiceError', '')] : []),
        el('label', { class: 'field-label', for: 'message', text: say(config.text.label) }),
        count, box,
        failure('messageError', ''));
      const earlier = config.starter && say(config.starter.from);
      if (earlier && !state.message) {
        const fill = el('button', { type: 'button', class: 'btn btn-quiet flush', text: config.starter.label, onclick: () => {
          box.value = earlier;
          box.dispatchEvent(new Event('input'));
          box.focus();
          fill.remove();
        } });
        parts.push(fill);
      }
      showCount();
    }
    host.replaceChildren(el('div', { class: 'page' }, parts));
  }

  function example() {
    const state = getState();
    const figure = $('example');
    figure.replaceChildren(el('figcaption', { text: config.modelTitle ?? 'One good way to say it' }), state.example
      ? el('blockquote', { text: config.model(state) })
      : el('button', { type: 'button', class: 'btn btn-secondary', text: 'Show an example', onclick: () => {
        dispatch({ type: 'example' });
        example();
        figure.focus({ preventScroll: true });
      } }));
  }

  function selfReview() {
    const state = getState();
    const noun = config.noun ?? 'email';
    const assessment = config.assess(state);
    const caution = config.warnings(state);
    const confirm = el('input', { type: 'checkbox', id: 'matches', onchange: event => {
      dispatch({ type: 'matches', on: event.target.checked });
      $('matchesError').hidden = true;
    } });
    confirm.checked = state.matches;
    host.replaceChildren(el('div', { class: 'page page-wide' }, ...[
      heading('One last look before it goes'),
      el('p', { class: 'muted', text: config.reviewLead }),
      caution.length > 0 && el('div', { class: 'fixes' }, el('h3', { text: 'Worth a second look' }),
        el('ul', {}, caution.map(line => el('li', { text: line })))),
      el('div', { class: 'compare' },
        el('figure', {}, el('figcaption', { text: 'Your ' + noun }),
          el('blockquote', { text: state.message }),
          config.choices.length > 0 && el('p', { class: 'muted', text: 'Next step: ' + config.optionLabel(state.choice) })),
        el('figure', { id: 'example', tabindex: '-1' })),
      el('fieldset', { class: 'choices checks' },
        el('legend', { text: 'Tick what your ' + noun + ' covers' }),
        el('p', { class: 'caption', text: config.checkNote ?? 'A self-check, not a grade. The hints on the right only match wording.' }),
        assessment.items.map(item => {
          const box = el('input', { type: 'checkbox', onchange: event => {
            const shown = getState().example;
            dispatch({ type: 'tick', label: item.label, on: event.target.checked });
            if (getState().example !== shown) example();
          } });
          box.checked = state.ticked.includes(item.label);
          return el('label', { class: 'choice' }, box, el('span', { text: item.label }), item.spotted !== undefined && el('small', { text: item.spotted ? 'Spotted' : 'Not spotted' }));
        })),
      el('div', { class: 'confirm' },
        el('label', { class: 'choice' }, confirm, el('span', { text: config.confirmLabel })),
        failure('matchesError', 'Tick this if it matches, or revise what you wrote.'))
    ].filter(Boolean)));
    example();
  }

  // The same step after approval: what went out, read only.
  function sent() {
    const last = [...getState().mail ?? []].reverse().find(item => item.from === 'you');
    host.replaceChildren(el('div', { class: 'page' }, ...[
      heading(say(config.sentHeading)),
      el('p', { class: 'muted to', text: config.to }),
      config.text
        ? el('blockquote', { class: 'sent', text: config.sentText ? say(config.sentText) : last?.text ?? '' })
        : el('blockquote', { class: 'sent', text: config.optionLabel(last?.choice) }),
      config.text && config.choices.length > 0 && el('p', { class: 'muted', text: 'Next step: ' + config.optionLabel(last?.choice) })
    ].filter(Boolean)));
  }

  function render() {
    const status = getState().status;
    if (status === 'review') selfReview();
    else if (status === 'approved') sent();
    else compose();
  }

  // Sends if the step is complete; otherwise says what is missing beside it and moves focus to the first gap.
  function send() {
    const gaps = config.missing(getState());
    for (const field of ['choice', 'message']) {
      const node = $(field + 'Error');
      if (!node) continue;
      const gap = gaps.find(item => item.field === field);
      node.hidden = !gap;
      if (gap) node.replaceChildren(icon('alert'), gap.text);
    }
    const box = $('message');
    if (box) {
      if (gaps.some(item => item.field === 'message')) box.setAttribute('aria-invalid', 'true');
      else box.removeAttribute('aria-invalid');
    }
    if (gaps.length) {
      const first = gaps[0].field === 'message' ? box : host.querySelector('input[type="radio"]');
      if (!first) return false;
      first.focus();
      first.scrollIntoView({ block: 'nearest' });
      return false;
    }
    dispatch({ type: 'submit' });
    return true;
  }

  function finish() {
    if (!getState().matches) {
      $('matchesError').hidden = false;
      $('matches').focus();
      $('matches').scrollIntoView({ block: 'nearest' });
      return false;
    }
    dispatch({ type: 'finish' });
    return true;
  }

  return {
    render, send, finish,
    reviseInPlace() { dispatch({ type: 'revise' }); redraw(); $('message')?.focus({ preventScroll: true }); $('main').scrollTop = 0; host.scrollTop = 0; },
    primary: () => day.primary(getState(), 'send'),
    focus: () => $('sendHeading')?.focus({ preventScroll: true }),
    destroy: () => host.replaceChildren()
  };
}
