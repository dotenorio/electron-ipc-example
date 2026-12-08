const neostandard = require('neostandard')

module.exports = [
  ...neostandard({ files: ['main.js', 'preload.js', 'test/**/*.js', 'eslint.config.js'], env: ['node'] }),
  ...neostandard({ files: ['renderer.js'], env: ['browser'] })
]
