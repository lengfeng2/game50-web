import * as PIXI from 'pixi.js'
import type { Zombie, ZombieType } from '../types'

class ZombieSprite {
  public container: PIXI.Container
  private zombie: Zombie
  private sprite: PIXI.Container
  private healthBar: PIXI.Graphics | null = null
  private lastAttackTime: number = 0
  private isDead: boolean = false
  
  constructor(zombie: Zombie, _renderer: PIXI.IRenderer) {
    this.zombie = zombie
    
    this.container = new PIXI.Container()
    this.sprite = this.createZombieSprite()
    
    this.updatePosition()
    this.createHealthBar()
    
    this.container.addChild(this.sprite)
  }
  
  private createZombieSprite(): PIXI.Container {
    const container = new PIXI.Container()
    
    const zombieType = this.zombie.type as ZombieType
    const colors: Record<ZombieType, { body: number; armor?: number }> = {
      normal: { body: 0x90EE90 },
      cone: { body: 0x90EE90, armor: 0xFFA500 },
      bucket: { body: 0x90EE90, armor: 0x808080 },
      flag: { body: 0x90EE90 },
      boss: { body: 0x2F4F4F }
    }
    
    const config = colors[zombieType]
    const scale = zombieType === 'boss' ? 1.8 : 1
    
    const body = new PIXI.Graphics()
    body.beginFill(config.body)
    body.drawRect(15 * scale, 20 * scale, 30 * scale, 40 * scale)
    body.endFill()
    
    container.addChild(body)
    
    const head = new PIXI.Graphics()
    head.beginFill(0x90EE90)
    head.drawCircle(30 * scale, 15 * scale, 15 * scale)
    head.endFill()
    container.addChild(head)
    
    const eyes = new PIXI.Graphics()
    eyes.beginFill(0xFF0000)
    eyes.drawCircle(23 * scale, 12 * scale, 4 * scale)
    eyes.drawCircle(37 * scale, 12 * scale, 4 * scale)
    eyes.endFill()
    container.addChild(eyes)
    
    if (zombieType === 'cone' && config.armor) {
      const cone = new PIXI.Graphics()
      cone.beginFill(config.armor)
      cone.moveTo(30 * scale, -10 * scale)
      cone.lineTo(10 * scale, 15 * scale)
      cone.lineTo(50 * scale, 15 * scale)
      cone.closePath()
      cone.endFill()
      container.addChild(cone)
    }
    
    if (zombieType === 'bucket' && config.armor) {
      const bucket = new PIXI.Graphics()
      bucket.beginFill(config.armor)
      bucket.drawRect(15 * scale, -15 * scale, 30 * scale, 25 * scale)
      bucket.endFill()
      
      bucket.lineStyle(2, 0x606060)
      bucket.drawRect(15 * scale, -15 * scale, 30 * scale, 25 * scale)
      container.addChild(bucket)
    }
    
    if (zombieType === 'flag') {
      const flagPole = new PIXI.Graphics()
      flagPole.lineStyle(3, 0x8B4513)
      flagPole.moveTo(-5 * scale, 10 * scale)
      flagPole.lineTo(-5 * scale, -30 * scale)
      container.addChild(flagPole)
      
      const flag = new PIXI.Graphics()
      flag.beginFill(0xFF0000)
      flag.moveTo(-5 * scale, -30 * scale)
      flag.lineTo(-25 * scale, -20 * scale)
      flag.lineTo(-5 * scale, -10 * scale)
      flag.closePath()
      flag.endFill()
      container.addChild(flag)
    }
    
    if (zombieType === 'boss') {
      const labCoat = new PIXI.Graphics()
      labCoat.beginFill(0xFFFFFF)
      labCoat.drawRect(10, 25, 40, 35)
      labCoat.endFill()
      container.addChildAt(labCoat, 0)
      
      const glasses = new PIXI.Graphics()
      glasses.lineStyle(2, 0x000000)
      glasses.drawRect(15, 8, 12, 10)
      glasses.drawRect(33, 8, 12, 10)
      container.addChild(glasses)
      
      const mustache = new PIXI.Graphics()
      mustache.beginFill(0x000000)
      mustache.drawEllipse(30, 25, 15, 5)
      mustache.endFill()
      container.addChild(mustache)
    }
    
    const leftArm = new PIXI.Graphics()
    leftArm.beginFill(0x90EE90)
    leftArm.drawRect(-5 * scale, 30 * scale, 20 * scale, 8 * scale)
    leftArm.endFill()
    container.addChild(leftArm)
    
    const rightArm = new PIXI.Graphics()
    rightArm.beginFill(0x90EE90)
    rightArm.drawRect(45 * scale, 30 * scale, 20 * scale, 8 * scale)
    rightArm.endFill()
    container.addChild(rightArm)
    
    const leftLeg = new PIXI.Graphics()
    leftLeg.beginFill(0x4A4A4A)
    leftLeg.drawRect(18 * scale, 60 * scale, 10 * scale, 20 * scale)
    leftLeg.endFill()
    container.addChild(leftLeg)
    
    const rightLeg = new PIXI.Graphics()
    rightLeg.beginFill(0x4A4A4A)
    rightLeg.drawRect(32 * scale, 60 * scale, 10 * scale, 20 * scale)
    rightLeg.endFill()
    container.addChild(rightLeg)
    
    return container
  }
  
  private updatePosition(): void {
    const CELL_HEIGHT = 80
    const GRID_OFFSET_Y = 150
    
    this.container.x = this.zombie.x - 30
    this.container.y = GRID_OFFSET_Y + this.zombie.row * CELL_HEIGHT
  }
  
  private createHealthBar(): void {
    this.healthBar = new PIXI.Graphics()
    this.updateHealthBar()
    this.container.addChild(this.healthBar)
  }
  
  private updateHealthBar(): void {
    if (!this.healthBar) return
    
    this.healthBar.clear()
    
    const healthPercent = this.zombie.health / this.zombie.maxHealth
    const barWidth = 50
    const barHeight = 5
    
    this.healthBar.beginFill(0x333333)
    this.healthBar.drawRect(5, -15, barWidth, barHeight)
    this.healthBar.endFill()
    
    let healthColor = 0x4CAF50
    if (healthPercent < 0.5) healthColor = 0xFFA500
    if (healthPercent < 0.25) healthColor = 0xFF4444
    
    this.healthBar.beginFill(healthColor)
    this.healthBar.drawRect(5, -15, barWidth * healthPercent, barHeight)
    this.healthBar.endFill()
  }
  
  public update(_deltaTime: number): void {
    if (this.isDead) return
    
    this.updatePosition()
    this.updateHealthBar()
    
    if (this.zombie.isEating) {
      this.sprite.rotation = Math.sin(Date.now() / 100) * 0.1
    } else {
      this.sprite.rotation = 0
    }
  }
  
  public canAttack(): boolean {
    const currentTime = performance.now()
    const attackCooldown = 1000
    
    if (currentTime - this.lastAttackTime >= attackCooldown) {
      return true
    }
    return false
  }
  
  public attack(): void {
    this.lastAttackTime = performance.now()
    
    this.sprite.scale.set(1.1)
    setTimeout(() => {
      if (!this.isDead) {
        this.sprite.scale.set(1)
      }
    }, 200)
  }
  
  public die(): void {
    this.isDead = true
    
    this.sprite.alpha = 0.5
    this.sprite.rotation = Math.PI / 2
  }
  
  public destroy(): void {
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy()
  }
}

export default ZombieSprite