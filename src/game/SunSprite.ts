import * as PIXI from 'pixi.js'
import type { Sun } from '../types'

class SunSprite {
  public container: PIXI.Container
  private sun: Sun
  private sprite: PIXI.Container
  public onCollect: (() => void) | null = null
  private createdAt: number
  private lifespan: number = 10000
  private isCollected: boolean = false
  
  constructor(sun: Sun, _renderer: PIXI.IRenderer) {
    this.sun = sun
    this.createdAt = performance.now()
    
    this.container = new PIXI.Container()
    this.sprite = this.createSunSprite()
    
    this.updatePosition()
    this.setupInteractions()
    
    this.container.addChild(this.sprite)
  }
  
  private createSunSprite(): PIXI.Container {
    const container = new PIXI.Container()
    
    const center = new PIXI.Graphics()
    center.beginFill(0xFFD700)
    center.drawCircle(20, 20, 18)
    center.endFill()
    
    center.beginFill(0xFFEB3B)
    center.drawCircle(22, 18, 8)
    center.endFill()
    
    container.addChild(center)
    
    for (let i = 0; i < 8; i++) {
      const ray = new PIXI.Graphics()
      ray.beginFill(0xFFD700)
      
      const angle = (i * Math.PI * 2) / 8
      const startX = 20 + Math.cos(angle) * 20
      const startY = 20 + Math.sin(angle) * 20
      const endX = 20 + Math.cos(angle) * 30
      const endY = 20 + Math.sin(angle) * 30
      
      ray.drawCircle(startX, startY, 4)
      ray.drawCircle(endX, endY, 3)
      ray.endFill()
      
      container.addChild(ray)
    }
    
    const face = new PIXI.Graphics()
    face.beginFill(0x8B4513)
    
    face.drawCircle(15, 18, 2)
    face.drawCircle(25, 18, 2)
    
    face.endFill()
    
    face.lineStyle(1, 0x8B4513)
    face.arc(20, 22, 5, 0, Math.PI)
    
    container.addChild(face)
    
    return container
  }
  
  private updatePosition(): void {
    this.container.x = this.sun.x - 20
    this.container.y = this.sun.y - 20
  }
  
  private setupInteractions(): void {
    this.container.interactive = true
    this.container.cursor = 'pointer'
    
    this.container.on('pointerdown', () => {
      this.collect()
    })
  }
  
  private collect(): void {
    if (this.isCollected) return
    
    this.isCollected = true
    
    this.sprite.scale.set(1.5)
    this.sprite.alpha = 0.5
    
    if (this.onCollect) {
      this.onCollect()
    }
  }
  
  public update(_deltaTime: number): void {
    if (this.isCollected) return
    
    if (this.sun.isFalling && this.sun.y < this.sun.targetY) {
      this.sun.y += 0.1 * 16
      if (this.sun.y >= this.sun.targetY) {
        this.sun.y = this.sun.targetY
        this.sun.isFalling = false
      }
    }
    
    this.updatePosition()
    
    this.sprite.rotation += 0.002 * 16
    
    const breatheScale = 1 + Math.sin(Date.now() / 500) * 0.05
    this.sprite.scale.set(breatheScale)
  }
  
  public isExpired(): boolean {
    const age = performance.now() - this.createdAt
    return age >= this.lifespan || this.isCollected
  }
  
  public destroy(): void {
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy()
  }
}

export default SunSprite