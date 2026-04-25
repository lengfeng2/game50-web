import * as PIXI from 'pixi.js'
import type { Projectile } from '../types'

class ProjectileSprite {
  public container: PIXI.Container
  private projectile: Projectile
  private sprite: PIXI.Graphics
  private isHit: boolean = false
  
  constructor(projectile: Projectile, _renderer: PIXI.IRenderer) {
    this.projectile = projectile
    
    this.container = new PIXI.Container()
    this.sprite = this.createProjectileSprite()
    
    this.updatePosition()
    this.container.addChild(this.sprite)
  }
  
  private createProjectileSprite(): PIXI.Graphics {
    const graphics = new PIXI.Graphics()
    
    if (this.projectile.isFrozen) {
      graphics.beginFill(0xADD8E6)
      graphics.drawCircle(10, 10, 10)
      graphics.endFill()
      
      graphics.beginFill(0x87CEEB)
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI * 2) / 6
        const x = 10 + Math.cos(angle) * 12
        const y = 10 + Math.sin(angle) * 12
        graphics.drawCircle(x, y, 4)
      }
      graphics.endFill()
    } else {
      graphics.beginFill(0x4CAF50)
      graphics.drawCircle(10, 10, 10)
      graphics.endFill()
      
      graphics.beginFill(0x8BC34A, 0.5)
      graphics.drawCircle(12, 8, 5)
      graphics.endFill()
      
      graphics.beginFill(0x2E7D32)
      graphics.drawRect(18, 8, 12, 4)
      graphics.endFill()
    }
    
    return graphics
  }
  
  private updatePosition(): void {
    const CELL_HEIGHT = 80
    const GRID_OFFSET_Y = 150
    
    this.container.x = this.projectile.x
    this.container.y = GRID_OFFSET_Y + this.projectile.row * CELL_HEIGHT + 30
  }
  
  public update(_deltaTime: number): void {
    if (this.isHit) return
    
    this.updatePosition()
    
    this.sprite.rotation += 0.1
  }
  
  public hit(): void {
    this.isHit = true
    
    this.sprite.clear()
    this.sprite.beginFill(0xFFFF00, 0.8)
    this.sprite.drawCircle(10, 10, 15)
    this.sprite.endFill()
    
    this.sprite.beginFill(0xFFA500, 0.6)
    this.sprite.drawCircle(10, 10, 10)
    this.sprite.endFill()
  }
  
  public destroy(): void {
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy()
  }
}

export default ProjectileSprite