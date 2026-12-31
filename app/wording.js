// Preview wording for shipped choices. Ids and which one is right stay exactly as shipped.

export const DAY1_LABELS = Object.freeze({
  delete: 'Delete the repeated rows from the ledger now',
  publish: 'Publish the report now and check the rows later',
  check: 'Have finance check the rows before any change',
  silent: 'Leave the report as it is and raise it with no one'
});

export function previewReview(shipped) {
  const options = Object.freeze(shipped.options.map(item => Object.freeze({ ...item, label: DAY1_LABELS[item.id] ?? item.label })));
  const option = id => options.find(item => item.id === id);
  return Object.freeze({
    ...shipped, options, option,
    feedback(unmet, choice) {
      const picked = option(choice);
      if (!picked || unmet.length !== 1 || unmet[0] !== 'choice') return shipped.feedback(unmet, choice);
      return 'Not approved yet. Still needed:\n• A different next step. You chose “' + picked.label + '”. ' + picked.consequence;
    }
  });
}
