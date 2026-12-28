const { cpSync, mkdirSync, rmSync } = require('node:fs')
const { dirname, join, resolve } = require('node:path')

const root = __dirname
const output = resolve(root, 'dist')
if (dirname(output) !== root) throw new Error('The build directory must be inside the portfolio.')

rmSync(output, { recursive: true, force: true })
mkdirSync(output)
for (const entry of ['index.html', 'styles.css', 'app.js', 'projects.js', 'assets']) {
  cpSync(join(root, entry), join(output, entry), { recursive: true })
}
console.log('Static portfolio built in dist/')
