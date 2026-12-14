// Commit message rules. CONTRIBUTING.md explains each one; the rules themselves come from
// @tedem/commitlint-plugin-copyedit, whose strict preset also keeps the form of the message.
export default {
  extends: ['@tedem/commitlint-plugin-copyedit/config/strict'],
  rules: {
    // The names of this site's own products and of the platforms it links to.
    'names-spelled-by-makers': [2, 'always', { add: ['Settiny', 'Bluesky', 'WhatsApp', 'Instagram', 'RSS'] }],
    // A breaking change is marked by `!` after the type, a `BREAKING CHANGE:` footer, or both.
    'breaking-change-both': [0],
  },
};
