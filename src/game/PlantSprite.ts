import * as PIXI from 'pixi.js'
import type { Plant, PlantType } from '../types'

class PlantSprite {
  public container: PIXI.Container
  private plant: Plant
  private sprite: PIXI.Container
  private healthBar: PIXI.Graphics | null = null
  private isExploding: boolean = false
  
  constructor(plant: Plant, _renderer: PIXI.IRenderer) {
    this.plant = plant
    
    this.container = new PIXI.Container()
    this.sprite = this.createPlantSprite()
    
    this.updatePosition()
    this.createHealthBar()
    
    this.container.addChild(this.sprite)
  }
  
  private createPlantSprite(): PIXI.Container {
    const container = new PIXI.Container()
    
    const plantType = this.plant.type as PlantType
    const colors: Record<PlantType, number> = {
      sunflower: 0xFFD700,
      peashooter: 0x4CAF50,
      wallnut: 0x8B4513,
      cherrybomb: 0xFF4444,
      snowpea: 0x87CEEB,
      chomper: 0x228B22
    }
    
    const body = new PIXI.Graphics()
    body.beginFill(colors[plantType])
    body.drawCircle(40, 40, 30)
    body.endFill()
    
    container.addChild(body)
    
    const eyes = new PIXI.Graphics()
    eyes.beginFill(0xFFFFFF)
    eyes.drawCircle(30, 35, 8)
    eyes.drawCircle(50, 35, 8)
    eyes.endFill()
    
    eyes.beginFill(0x000000)
    eyes.drawCircle(32, 35, 4)
    eyes.drawCircle(52, 35, 4)
    eyes.endFill()
    
    container.addChild(eyes)
    
    if (plantType === 'sunflower') {
      const center = new PIXI.Graphics()
      center.beginFill(0x8B4513)
      center.drawCircle(40, 40, 15)
      center.endFill()
      container.addChild(center)
      
      for (let i = 0; i < 8; i++) {
        const petal = new PIXI.Graphics()
        petal.beginFill(0xFFD700)
        
        const angle = (i * Math.PI * 2) / 8
        const px = 40 + Math.cos(angle) * 35
        const py = 40 + Math.sin(angle) * 35
        
        petal.drawCircle(px, py, 10)
        petal.endFill()
        container.addChild(petal)
      }
    }
    
    if (plantType === 'wallnut') {
      const lines = new PIXI.Graphics()
      lines.lineStyle(2, 0x654321)
      
      for (let i = 0; i < 3; i++) {
        lines.moveTo(15, 25 + i * 18)
        lines.lineTo(65, 25 + i * 18)
      }
      
      container.addChild(lines)
    }
    
    if (plantType === 'cherrybomb') {
      const stem = new PIXI.Graphics()
      stem.lineStyle(4, 0x228B22)
      stem.moveTo(40, 65)
      stem.lineTo(40, 40)
      container.addChild(stem)
      
      const cherry2 = new PIXI.Graphics()
      cherry2.beginFill(0xDC143C)
      cherry2.drawCircle(55, 35, 18)
      cherry2.endFill()
      container.addChild(cherry2)
      
      const shine = new PIXI.Graphics()
      shine.beginFill(0xFFFFFF, 0.3)
      shine.drawCircle(35, 30, 8)
      shine.drawCircle(50, 28, 6)
      shine.endFill()
      container.addChild(shine)
    }
    
    if (plantType === 'snowpea') {
      const iceEffect = new PIXI.Graphics()
      iceEffect.beginFill(0xADD8E6, 0.5)
      iceEffect.drawCircle(40, 40, 35)
      iceEffect.endFill()
      container.addChildAt(iceEffect, 0)
    }
    
    if (plantType === 'chomper') {
      const mouth = new PIXI.Graphics()
      mouth.beginFill(0x8B0000)
      mouth.drawEllipse(40, 45, 20, 15)
      mouth.endFill()
      
      const teeth = new PIXI.Graphics()
      teeth.beginFill(0xFFFFFF)
      
      for (let i = 0; i < 5; i++) {
        const tx = 25 + i * 8
        teeth.drawRect(tx, 35, 6, 8)
        teeth.drawRect(tx, 47, 6, 8)
      }
      teeth.endFill()
      
      container.addChild(mouth)
      container.addChild(teeth)
    }
    
    return container
  }
  
  private updatePosition(): void {
    const CELL_WIDTH = 80
    const CELL_HEIGHT = 80
    const GRID_OFFSET_X = 100
    const GRID_OFFSET_Y = 150
    
    this.container.x = GRID_OFFSET_X + this.plant.col * CELL_WIDTH
    this.container.y = GRID_OFFSET_Y + this.plant.row * CELL_HEIGHT
  }
  
  private createHealthBar(): void {
    this.healthBar = new PIXI.Graphics()
    this.updateHealthBar()
    this.container.addChild(this.healthBar)
  }
  
  private updateHealthBar(): void {
    if (!this.healthBar) return
    
    this.healthBar.clear()
    
    const healthPercent = this.plant.health / this.plant.maxHealth
    const barWidth = 60
    const barHeight = 6
    
    this.healthBar.beginFill(0x333333)
    this.healthBar.drawRect(10, -10, barWidth, barHeight)
    this.healthBar.endFill()
    
    let healthColor = 0x4CAF50
    if (healthPercent < 0.5) healthColor = 0xFFA500
    if (healthPercent < 0.25) healthColor = 0xFF4444
    
    this.healthBar.beginFill(healthColor)
    this.healthBar.drawRect(10, -10, barWidth * healthPercent, barHeight)
    this.healthBar.endFill()
  }
  
  public update(_deltaTime: number): void {
    this.updateHealthBar()
  }
  
  public attack(): void {
    this.sprite.scale.set(1.1)
    setTimeout(() => {
      this.sprite.scale.set(1)
    }, 100)
  }
  
  public explode(): void {
    if (this.isExploding) return
    this.isExploding = true
    
    const explosion = new PIXI.Graphics()
    explosion.beginFill(0xFF4444, 0.8)
    explosion.drawCircle(40, 40, 100)
    explosion.endFill()
    
    explosion.beginFill(0xFFA500, 0.6)
    explosion.drawCircle(40, 40, 70)
    explosion.endFill()
    
    explosion.beginFill(0xFFFF00, 0.4)
    explosion.drawCircle(40, 40, 40)
    explosion.endFill()
    
    this.container.addChildAt(explosion, 0)
    
    let scale = 0.5
    const expandInterval = setInterval(() => {
      scale += 0.1
      explosion.scale.set(scale)
      
      if (scale >= 1.5) {
        clearInterval(expandInterval)
      }
    }, 20)
  }
  
  public destroy(): void {
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy()
  }
}

export default PlantSprite