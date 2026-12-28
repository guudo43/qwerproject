import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './styles/main.css'
import './styles/opening.css'
import { Game } from './core/Game'

const game = new Game(document.querySelector<HTMLElement>('#app')!)
if (import.meta.env.MODE === 'e2e') Object.defineProperty(window, '__rally', { value: game })
