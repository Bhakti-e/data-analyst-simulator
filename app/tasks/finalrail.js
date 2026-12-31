// The side rail of the final project: which number is being checked, questions for colleagues and saved queries.
import { $, el, icon, announce } from '../dom.js';

export function mount({ day, data, getState, dispatch, redraw, loadQuery }) {
  const host = $('railExtra');
  // Which folds are open survives a redraw.
  const open = new Set();
  const fold = (key, summary, ...body) => el('details', { class: 'disclosure', open: open.has(key), ontoggle: event => open[event.target.open ? 'add' : 'delete'](key) },
    el('summary', { text: summary }), ...body);
  const act = (action, message) => {
    const focus = document.activeElement?.dataset?.key;
    dispatch(action);
    redraw();
    if (focus) (host.querySelector('[data-key="' + focus + '"]') ?? host.querySelector('button'))?.focus();
    if (message) announce(message);
  };
  const button = (label, key, onclick, name = 'btn btn-secondary') => el('button', { type: 'button', class: name, 'data-key': key, onclick }, label);

  function targets(state) {
    const specs = id => data.specFor(id);
    return el('section', {},
      el('h2', { text: 'Dev needs' }),
      el('ul', { class: 'targets' }, day.targets(state).map(id => {
        const done = day.status.got(state, id);
        return el('li', {}, el('button', { type: 'button', class: 'target', 'data-key': 'target-' + id, 'aria-pressed': String(state.target === id),
          onclick: () => act({ type: 'target', id }, 'Now checking ' + specs(id).title) },
          el('span', { class: 'target-name' }, done ? icon('check') : null, specs(id).title, el('span', { class: 'sr-only', text: done ? ', checked' : ', not checked' })),
          done && el('span', { class: 'target-value', text: done })));
      })),
      el('p', { class: 'caption', text: specs(state.target).prompt }));
  }

  function questions(state) {
    const asked = state.asked.map(id => data.QUESTIONS.find(item => item.id === id));
    const rest = data.QUESTIONS.filter(item => !state.asked.includes(item.id));
    return fold('ask', 'Ask a colleague (' + asked.length + ' asked)',
      asked.length > 0 && el('ol', { class: 'asked' }, asked.map(item => el('li', {},
        el('p', { class: 'from', text: 'You to ' + item.to + ': ' + item.ask }), el('p', {}, el('strong', { text: item.to + ': ' }), item.reply)))),
      el('ul', { class: 'questions' }, rest.map(item => el('li', {}, button('To ' + item.to + ': ' + item.ask, 'ask-' + item.id,
        () => act({ type: 'ask', id: item.id }, item.to + ' replied: ' + item.reply), 'question')))));
  }

  function saved(state) {
    const name = el('input', { type: 'text', maxlength: '80', 'data-key': 'save-name', 'aria-label': 'Name for this query', placeholder: 'Name for this query', oninput: event => dispatch({ type: 'name', name: event.target.value }) });
    name.value = state.name;
    return fold('saved', 'Saved queries (' + state.saved.length + ')',
      el('div', { class: 'save-row' }, name, button('Save', 'save', () => act({ type: 'save' }, 'Query saved.'))),
      el('ul', { class: 'saved' }, state.saved.map((item, i) => el('li', {}, el('span', { text: item.name }),
        button('Load', 'load-' + i, () => { loadQuery(item.sql); announce('Loaded ' + item.name + '.'); }),
        button('Delete', 'delete-' + i, () => act({ type: 'unsave', index: i }, 'Deleted ' + item.name + '.'))))));
  }

  return {
    render() {
      const state = getState();
      host.replaceChildren(targets(state), questions(state), saved(state));
    },
    destroy: () => host.replaceChildren()
  };
}
