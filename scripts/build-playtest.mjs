import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const output = fileURLToPath(new URL('../playtest/windows/', import.meta.url))
const entry = pathToFileURL(resolve(dist, 'index.html'))
const mime = {
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
}

function assetPath(reference, from) {
  const path = fileURLToPath(new URL(reference, from))
  const inside = relative(dist, path)
  if (isAbsolute(inside) || inside === '..' || inside.startsWith('..' + sep)) {
    throw new Error('Playtest assets must be inside dist: ' + reference)
  }
  return path
}

function embedAsset(reference, from) {
  if (reference.startsWith('data:') || reference.startsWith('#')) return reference
  const path = assetPath(reference, from)
  const type = mime[extname(path)]
  if (!type) throw new Error('Unsupported playtest asset: ' + reference)
  return 'data:' + type + ';base64,' + readFileSync(path).toString('base64')
}

const original = readFileSync(entry, 'utf8')
const scripts = [...original.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)]
const styles = [...original.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g)]
if (scripts.length !== 1 || styles.length !== 1 || /rel="modulepreload"/i.test(original)) {
  throw new Error('The playtest requires a single production script and stylesheet.')
}

const [[scriptTag, scriptRef]] = scripts
const [[styleTag, styleRef]] = styles
const script = readFileSync(assetPath(scriptRef, entry), 'utf8')
const css = readFileSync(assetPath(styleRef, entry), 'utf8').replace(
  /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi,
  (_, double, single, plain) => 'url("' + embedAsset(double ?? single ?? plain, new URL(styleRef, entry)) + '")',
)

const html = original
  .replace(scriptTag, () => '<script type="module">\n' + script.replace(/<\/script/gi, '<\\/script') + '\n</script>')
  .replace(styleTag, () => '<style>\n' + css + '\n</style>')
  .replace(/(<link\b[^>]*\brel="icon"[^>]*\bhref=")([^"]+)(")/g,
    (_, start, ref, end) => start + embedAsset(ref, entry) + end)

mkdirSync(output, { recursive: true })
writeFileSync(resolve(output, 'RALLY RUSH.html'), html)
writeFileSync(resolve(output, 'START HERE.txt'), [
  '\uFEFFRALLY RUSH 0.1.0 — Windows 테스트 플레이',
  '',
  '1. ZIP을 받았다면 먼저 압축을 풉니다.',
  '2. RALLY RUSH.html을 더블클릭합니다. 다른 프로그램이 열리면 파일을 마우스 오른쪽 버튼으로 클릭하고 연결 프로그램에서 Microsoft Edge 또는 Google Chrome을 선택하세요.',
  '3. AI 대전, 2인 대전 또는 연습을 선택합니다. 설치나 서버 연결은 필요하지 않습니다.',
  '',
  '플레이어 1   A/D 이동 · W 점프 · F 공격/서브 · S 낮게 조준',
  '플레이어 2   ←/→ 이동 · ↑ 점프 · 오른쪽 Ctrl 공격/서브 · ↓ 낮게 조준',
  'Esc   일시 정지/재개',
  '',
  'Windows playtest: extract the ZIP and open RALLY RUSH.html in Edge or Chrome.',
  'The game runs offline. For Player 2, use Right Ctrl to attack and serve.',
  '',
].join('\r\n'))
for (const filename of ['OFL-Barlow-Condensed.txt', 'OFL-Space-Grotesk.txt']) {
  copyFileSync(resolve(dist, 'assets/fonts', filename), resolve(output, filename))
}
console.log('Windows playtest generated at playtest/windows/RALLY RUSH.html')
