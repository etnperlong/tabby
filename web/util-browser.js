// Browser shim for Node's 'util' module.
// The browserify polyfill doesn't export TextEncoder/TextDecoder,
// but all modern browsers expose them as globals.
const nodeUtil = require('util/')

module.exports = Object.assign({}, nodeUtil, {
    TextEncoder: globalThis.TextEncoder,
    TextDecoder: globalThis.TextDecoder,
})
