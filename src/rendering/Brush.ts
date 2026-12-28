export type Ink = string | CanvasGradient
export function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: Ink, edge?: string, width = 2) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke() }
}
export function shape(c: CanvasRenderingContext2D, path: string, fill: Ink, edge?: string, width = 2) {
  const outline = new Path2D(path)
  c.fillStyle = fill
  c.fill(outline)
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.lineJoin = 'round'; c.stroke(outline) }
}
export function line(c: CanvasRenderingContext2D, path: string, stroke: string, width = 2) {
  c.strokeStyle = stroke
  c.lineWidth = width
  c.lineJoin = c.lineCap = 'round'
  c.stroke(new Path2D(path))
}
export function gradient(c: CanvasRenderingContext2D, a: number, b: number, colors: string[]) {
  const result = c.createLinearGradient(0, a, 0, b)
  colors.forEach((color, index) => result.addColorStop(index / Math.max(1, colors.length - 1), color))
  return result
}
export function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return { canvas, ctx: canvas.getContext('2d')! }
}
