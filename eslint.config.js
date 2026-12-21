// Kontrollerar appens eget skript i index.html (det sista <script>), inte jsPDF.
const globals = require('globals');

const appskript = {
  preprocess(text) {
    const fran = text.lastIndexOf('<script>') + '<script>'.length;
    const kod = text.slice(fran, text.lastIndexOf('</script>'));
    // tomma rader före, så att radnumren stämmer med index.html
    return [{ text: '\n'.repeat(text.slice(0, fran).split('\n').length - 1) + kod, filename: 'app.js' }];
  },
  postprocess: l => l.flat(),
};

module.exports = [
  { files: ['index.html'], plugins: { app: { processors: { skript: appskript } } }, processor: 'app/skript' },
  {
    files: ['index.html/*.js'],
    languageOptions: {
      sourceType: 'script',
      ecmaVersion: 'latest',
      globals: { ...globals.browser, jspdf: 'readonly' },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-const-assign': 'error',
      'no-redeclare': 'error',
      'no-unreachable': 'error',
      'no-dupe-else-if': 'error',
      'use-isnan': 'error',
    },
  },
];
