// Prints cv/cv.html to public/Rattaphum-Manoch-CV.pdf with headless Edge or Chrome.
// Run from the my-site folder:  npm run cv
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
]
const browser = browsers.find(existsSync)
if (!browser) throw new Error('Edge or Chrome not found')

const out = resolve('public/Rattaphum-Manoch-CV.pdf')
execFileSync(browser, [
  '--headless',
  '--disable-gpu',
  '--no-pdf-header-footer',
  `--print-to-pdf=${out}`,
  pathToFileURL(resolve('cv/cv.html')).href,
])
console.log('Wrote', out)
