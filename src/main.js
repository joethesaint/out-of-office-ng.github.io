import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { initAnalytics } from './lib/analytics.js'
import { initPixel } from './lib/pixel.js'
import { captureUtm } from './lib/utm.js'

const app = mount(App, {
  target: document.getElementById('app'),
})

initAnalytics()
initPixel()
captureUtm()

export default app
