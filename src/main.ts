import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import '@fontsource/space-grotesk/latin-400.css'
import '@fontsource/space-grotesk/latin-700.css'
import './styles/main.css'
import { Game } from './core/Game'

const game = new Game(document.querySelector<HTMLElement>('#app')!)
if (import.meta.env.MODE === 'e2e') Object.defineProperty(window, '__rally', { value: game })
