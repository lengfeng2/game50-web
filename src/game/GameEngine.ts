import * as PIXI from 'pixi.js'
import type { 
  PlantType, 
  ZombieType, 
  SkillType, 
  Plant, 
  Zombie, 
  Projectile, 
  Sun,
  WaveConfig
} from '../types'
import { PLANT_CONFIG, ZOMBIE_CONFIG } from '../types'
import PlantSprite from './PlantSprite'
import ZombieSprite from './ZombieSprite'
import ProjectileSprite from './ProjectileSprite'
import SunSprite from './SunSprite'

const GRID_ROWS = 5
const GRID_COLS = 9
const CELL_WIDTH = 80
const CELL_HEIGHT = 80
const GRID_OFFSET_X = 100
const GRID_OFFSET_Y = 50

class GameEngine {
  private container: HTMLElement
  private store: any
  private app: PIXI.Application | null = null
  private gameContainer: PIXI.Container | null = null
  private gridContainer: PIXI.Container | null = null
  private plantsContainer: PIXI.Container | null = null
  private zombiesContainer: PIXI.Container | null = null
  private projectilesContainer: PIXI.Container | null = null
  private sunsContainer: PIXI.Container | null = null
  
  private plantSprites: Map<string, PlantSprite> = new Map()
  private zombieSprites: Map<string, ZombieSprite> = new Map()
  private projectileSprites: Map<string, ProjectileSprite> = new Map()
  private sunSprites: Map<string, SunSprite> = new Map()
  
  private selectedPlant: PlantType | null = null
  private selectedTool: string | null = null
  private isRunning: boolean = false
  private isPaused: boolean = false
  private lastTime: number = 0
  
  private sunSpawnTimer: number = 0
  private waveZombieQueue: Array<{ type: ZombieType; delay: number; timer: number }> = []
  
  constructor(container: HTMLElement, store: any) {
    this.container = container
    this.store = store
  }
  
  public init(): void {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    
    this.app = new PIXI.Application({
      width,
      height,
      background: '#2d5a27',
      antialias: true,
      resolution: window.devicePixelRatio || 1
    })
    
    this.container.appendChild(this.app.view as any)
    
    this.gameContainer = new PIXI.Container()
    this.app.stage.addChild(this.gameContainer)
    
    this.setupBackground()
    this.setupGrid()
    this.setupContainers()
    this.setupInteractions()
    
    window.addEventListener('resize', this.handleResize.bind(this))
  }
  
  private setupBackground(): void {
    if (!this.gameContainer) return
    
    const background = new PIXI.Graphics()
    background.beginFill(0x3a6a2a)
    background.drawRect(0, 0, this.app!.renderer.width, this.app!.renderer.height)
    background.endFill()
    
    this.gameContainer.addChild(background)
  }
  
  private setupGrid(): void {
    if (!this.gameContainer) return
    
    this.gridContainer = new PIXI.Container()
    this.gameContainer.addChild(this.gridContainer)
    
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const cell = new PIXI.Graphics()
        
        if ((row + col) % 2 === 0) {
          cell.beginFill(0x4a8a3a, 0.3)
        } else {
          cell.beginFill(0x3a7a2a, 0.3)
        }
        
        const x = GRID_OFFSET_X + col * CELL_WIDTH
        const y = GRID_OFFSET_Y + row * CELL_HEIGHT
        
        cell.drawRect(x, y, CELL_WIDTH, CELL_HEIGHT)
        cell.endFill()
        
        cell.lineStyle(1, 0x5a9a4a, 0.3)
        cell.drawRect(x, y, CELL_WIDTH, CELL_HEIGHT)
        
        cell.interactive = true
        cell.hitArea = new PIXI.Rectangle(x, y, CELL_WIDTH, CELL_HEIGHT)
        
        cell.on('pointerdown', () => {
          this.handleCellClick(row, col)
        })
        
        this.gridContainer.addChild(cell)
      }
    }
  }
  
  private setupContainers(): void {
    if (!this.gameContainer) return
    
    this.sunsContainer = new PIXI.Container()
    this.gameContainer.addChild(this.sunsContainer)
    
    this.plantsContainer = new PIXI.Container()
    this.gameContainer.addChild(this.plantsContainer)
    
    this.zombiesContainer = new PIXI.Container()
    this.gameContainer.addChild(this.zombiesContainer)
    
    this.projectilesContainer = new PIXI.Container()
    this.gameContainer.addChild(this.projectilesContainer)
  }
  
  private setupInteractions(): void {
    if (!this.app) return
    
    this.app.stage.interactive = true
    this.app.stage.hitArea = new PIXI.Rectangle(
      0, 0, 
      this.app.renderer.width, 
      this.app.renderer.height
    )
  }
  
  private handleResize(): void {
    if (!this.app) return
    
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    
    this.app.renderer.resize(width, height)
  }
  
  public start(): void {
    this.isRunning = true
    this.isPaused = false
    this.lastTime = performance.now()
    this.sunSpawnTimer = 0
    
    if (this.app) {
      this.app.ticker.add(this.update, this)
    }
    
    this.startWave()
  }
  
  public stop(): void {
    this.isRunning = false
    
    if (this.app) {
      this.app.ticker.remove(this.update, this)
    }
    
    window.removeEventListener('resize', this.handleResize.bind(this))
    
    if (this.app) {
      this.app.destroy(true)
      this.app = null
    }
  }
  
  public pause(): void {
    this.isPaused = true
  }
  
  public resume(): void {
    this.isPaused = false
    this.lastTime = performance.now()
  }
  
  public restart(): void {
    this.clearGame()
    this.lastTime = performance.now()
    this.sunSpawnTimer = 0
    this.waveZombieQueue = []
    this.start()
  }
  
  private clearGame(): void {
    this.plantSprites.forEach(sprite => sprite.destroy())
    this.zombieSprites.forEach(sprite => sprite.destroy())
    this.projectileSprites.forEach(sprite => sprite.destroy())
    this.sunSprites.forEach(sprite => sprite.destroy())
    
    this.plantSprites.clear()
    this.zombieSprites.clear()
    this.projectileSprites.clear()
    this.sunSprites.clear()
    
    this.waveZombieQueue = []
  }
  
  private update(): void {
    if (!this.isRunning || this.isPaused || this.store.gameOver) return
    
    const currentTime = performance.now()
    const deltaTime = currentTime - this.lastTime
    this.lastTime = currentTime
    
    this.store.updateCooldowns(deltaTime)
    
    this.sunSpawnTimer += deltaTime
    if (this.sunSpawnTimer >= 10000) {
      this.spawnSun()
      this.sunSpawnTimer = 0
    }
    
    this.updateWaveSpawn(deltaTime)
    
    this.updateSuns(deltaTime)
    this.updatePlants(deltaTime)
    this.updateZombies(deltaTime)
    this.updateProjectiles(deltaTime)
    
    this.checkCollisions()
    
    this.checkWaveComplete()
    this.checkGameOver()
  }
  
  private startWave(): void {
    this.store.startWave()
    
    const waveConfig = this.store.currentWaveConfig
    if (!waveConfig) return
    
    this.waveZombieQueue = []
    
    waveConfig.zombies.forEach((zombieGroup: WaveConfig['zombies'][0]) => {
      for (let i = 0; i < zombieGroup.count; i++) {
        this.waveZombieQueue.push({
          type: zombieGroup.type as ZombieType,
          delay: zombieGroup.delay + i * 3000,
          timer: 0
        })
      }
    })
  }
  
  private updateWaveSpawn(deltaTime: number): void {
    this.waveZombieQueue.forEach((zombie, index) => {
      zombie.timer += deltaTime
      
      if (zombie.timer >= zombie.delay) {
        this.spawnZombie(zombie.type)
        this.waveZombieQueue.splice(index, 1)
      }
    })
  }
  
  private spawnSun(): void {
    const x = GRID_OFFSET_X + Math.random() * (GRID_COLS * CELL_WIDTH)
    const y = -50
    const targetY = GRID_OFFSET_Y + Math.random() * (GRID_ROWS * CELL_HEIGHT)
    
    const sun: Sun = {
      id: `sun_${Date.now()}_${Math.random()}`,
      x,
      y,
      targetY,
      isFalling: true,
      value: 25
    }
    
    this.store.addSunItem(sun)
    
    const sprite = new SunSprite(sun, this.app!.renderer)
    sprite.onCollect = () => this.collectSun(sun.id)
    
    this.sunSprites.set(sun.id, sprite)
    this.sunsContainer?.addChild(sprite.container)
  }
  
  private collectSun(sunId: string): void {
    const sun = this.store.suns.find((s: Sun) => s.id === sunId)
    if (sun) {
      this.store.addSun(sun.value)
      this.store.removeSunItem(sunId)
      
      const sprite = this.sunSprites.get(sunId)
      if (sprite) {
        sprite.destroy()
        this.sunSprites.delete(sunId)
      }
    }
  }
  
  private updateSuns(deltaTime: number): void {
    this.sunSprites.forEach((sprite, id) => {
      sprite.update(deltaTime)
      
      if (sprite.isExpired()) {
        this.store.removeSunItem(id)
        sprite.destroy()
        this.sunSprites.delete(id)
      }
    })
  }
  
  private spawnZombie(type: ZombieType): void {
    const row = Math.floor(Math.random() * GRID_ROWS)
    const config = ZOMBIE_CONFIG[type]
    
    const zombie: Zombie = {
      id: `zombie_${Date.now()}_${Math.random()}`,
      type,
      row,
      x: this.app!.renderer.width,
      health: config.health,
      maxHealth: config.health,
      speed: config.speed,
      baseSpeed: config.speed,
      isEating: false,
      targetPlant: null
    }
    
    this.store.addZombie(zombie)
    
    const sprite = new ZombieSprite(zombie, this.app!.renderer)
    this.zombieSprites.set(zombie.id, sprite)
    this.zombiesContainer?.addChild(sprite.container)
  }
  
  private updateZombies(deltaTime: number): void {
    const zombiesToRemove: string[] = []
    const currentTime = performance.now()
    
    this.zombieSprites.forEach((sprite, id) => {
      const zombie = this.store.zombies.find((z: Zombie) => z.id === id)
      if (!zombie) {
        zombiesToRemove.push(id)
        return
      }
      
      if (zombie.isSlowed && zombie.slowEndTime && currentTime >= zombie.slowEndTime) {
        zombie.speed = zombie.baseSpeed
        zombie.isSlowed = false
        zombie.slowEndTime = undefined
      }
      
      const plantInFront = this.findPlantInFront(zombie)
      
      if (plantInFront) {
        zombie.isEating = true
        zombie.targetPlant = plantInFront
        
        if (sprite.canAttack()) {
          const config = ZOMBIE_CONFIG[zombie.type as ZombieType]
          plantInFront.health -= config.damage
          
          if (plantInFront.health <= 0) {
            this.removePlant(plantInFront.id)
            zombie.isEating = false
            zombie.targetPlant = null
          }
          
          sprite.attack()
        }
      } else {
        zombie.isEating = false
        zombie.targetPlant = null
        zombie.x -= zombie.speed * deltaTime
      }
      
      sprite.update(deltaTime)
      
      if (zombie.x < GRID_OFFSET_X - CELL_WIDTH) {
        this.store.setDefeat()
      }
      
      if (zombie.health <= 0) {
        const config = ZOMBIE_CONFIG[zombie.type as ZombieType]
        this.store.addScore(config.points)
        this.store.addKill()
        zombiesToRemove.push(id)
      }
    })
    
    zombiesToRemove.forEach(id => {
      this.store.removeZombie(id)
      const sprite = this.zombieSprites.get(id)
      if (sprite) {
        sprite.die()
        setTimeout(() => {
          sprite.destroy()
          this.zombieSprites.delete(id)
        }, 500)
      }
    })
  }
  
  private findPlantInFront(zombie: Zombie): Plant | undefined {
    return this.store.plants.find((plant: Plant) => {
      if (plant.row !== zombie.row) return false
      
      const plantX = GRID_OFFSET_X + plant.col * CELL_WIDTH
      return zombie.x > plantX && zombie.x < plantX + CELL_WIDTH + 20
    })
  }
  
  private updatePlants(deltaTime: number): void {
    const plantsToRemove: string[] = []
    
    this.plantSprites.forEach((sprite, id) => {
      const plant = this.store.plants.find((p: Plant) => p.id === id)
      if (!plant) {
        plantsToRemove.push(id)
        return
      }
      
      switch (plant.type as PlantType) {
        case 'sunflower':
          this.handleSunflower(plant)
          break
        case 'peashooter':
        case 'snowpea':
          this.handleShooter(plant, plant.type === 'snowpea')
          break
        case 'wallnut':
          break
        case 'cherrybomb':
          if (!plant.isExploding) {
            this.handleCherryBomb(plant)
          }
          break
        case 'chomper':
          this.handleChomper(plant)
          break
      }
      
      sprite.update(deltaTime)
      
      if (plant.health <= 0) {
        plantsToRemove.push(id)
      }
    })
    
    plantsToRemove.forEach(id => {
      this.removePlant(id)
    })
  }
  
  private handleSunflower(plant: Plant): void {
    const currentTime = performance.now()
    if (!plant.lastActionTime) {
      plant.lastActionTime = currentTime
    }
    
    if (currentTime - plant.lastActionTime >= 24000) {
      const sun: Sun = {
        id: `sun_${Date.now()}_${Math.random()}`,
        x: GRID_OFFSET_X + plant.col * CELL_WIDTH + CELL_WIDTH / 2,
        y: GRID_OFFSET_Y + plant.row * CELL_HEIGHT,
        targetY: GRID_OFFSET_Y + plant.row * CELL_HEIGHT + 40,
        isFalling: true,
        value: 25
      }
      
      this.store.addSunItem(sun)
      
      const sprite = new SunSprite(sun, this.app!.renderer)
      sprite.onCollect = () => this.collectSun(sun.id)
      
      this.sunSprites.set(sun.id, sprite)
      this.sunsContainer?.addChild(sprite.container)
      
      plant.lastActionTime = currentTime
    }
  }
  
  private handleShooter(plant: Plant, isFrozen: boolean): void {
    const currentTime = performance.now()
    if (!plant.lastActionTime) {
      plant.lastActionTime = currentTime
    }
    
    const config = PLANT_CONFIG[plant.type as PlantType]
    const attackSpeed = config.attackSpeed || 1400
    
    if (currentTime - plant.lastActionTime >= attackSpeed) {
      const hasZombieInRow = this.store.zombies.some((z: Zombie) => 
        z.row === plant.row && z.x > GRID_OFFSET_X + plant.col * CELL_WIDTH
      )
      
      if (hasZombieInRow) {
        this.fireProjectile(plant, isFrozen)
        
        const sprite = this.plantSprites.get(plant.id)
        if (sprite) {
          sprite.attack()
        }
        
        plant.lastActionTime = currentTime
      }
    }
  }
  
  private fireProjectile(plant: Plant, isFrozen: boolean): void {
    const config = PLANT_CONFIG[plant.type as PlantType]
    const projectile: Projectile = {
      id: `projectile_${Date.now()}_${Math.random()}`,
      row: plant.row,
      x: GRID_OFFSET_X + plant.col * CELL_WIDTH + CELL_WIDTH,
      damage: config.damage || 20,
      speed: 0.3,
      isFrozen
    }
    
    this.store.addProjectile(projectile)
    
    const sprite = new ProjectileSprite(projectile, this.app!.renderer)
    this.projectileSprites.set(projectile.id, sprite)
    this.projectilesContainer?.addChild(sprite.container)
  }
  
  private handleCherryBomb(plant: Plant): void {
    plant.isExploding = true
    
    const config = PLANT_CONFIG.cherrybomb
    const damage = config.damage || 1800
    
    const sprite = this.plantSprites.get(plant.id)
    if (sprite) {
      sprite.explode()
    }
    
    const plantRow = plant.row
    const plantCol = plant.col
    
    this.store.zombies.forEach((zombie: Zombie) => {
      const rowDiff = Math.abs(zombie.row - plantRow)
      const zombieCol = Math.floor((zombie.x - GRID_OFFSET_X) / CELL_WIDTH)
      const colDiff = Math.abs(zombieCol - plantCol)
      
      if (rowDiff <= 1 && colDiff <= 1) {
        zombie.health -= damage
      }
    })
    
    setTimeout(() => {
      this.removePlant(plant.id)
    }, 500)
  }
  
  private handleChomper(plant: Plant): void {
    const currentTime = performance.now()
    if (!plant.lastActionTime) {
      plant.lastActionTime = currentTime
    }
    
    const config = PLANT_CONFIG.chomper
    const attackSpeed = config.attackSpeed || 4200
    
    if (currentTime - plant.lastActionTime >= attackSpeed) {
      const zombieInFront = this.store.zombies.find((z: Zombie) => {
        if (z.row !== plant.row) return false
        const plantX = GRID_OFFSET_X + plant.col * CELL_WIDTH
        return z.x > plantX && z.x < plantX + CELL_WIDTH + 50
      })
      
      if (zombieInFront) {
        zombieInFront.health -= config.damage || 1500
        
        const sprite = this.plantSprites.get(plant.id)
        if (sprite) {
          sprite.attack()
        }
        
        plant.lastActionTime = currentTime
      }
    }
  }
  
  private removePlant(plantId: string): void {
    this.store.removePlant(plantId)
    
    const sprite = this.plantSprites.get(plantId)
    if (sprite) {
      sprite.destroy()
      this.plantSprites.delete(plantId)
    }
  }
  
  private updateProjectiles(deltaTime: number): void {
    const projectilesToRemove: string[] = []
    
    this.projectileSprites.forEach((sprite, id) => {
      const projectile = this.store.projectiles.find((p: Projectile) => p.id === id)
      if (!projectile) {
        projectilesToRemove.push(id)
        return
      }
      
      projectile.x += projectile.speed * deltaTime
      sprite.update(deltaTime)
      
      if (projectile.x > this.app!.renderer.width) {
        projectilesToRemove.push(id)
      }
    })
    
    projectilesToRemove.forEach(id => {
      this.store.removeProjectile(id)
      const sprite = this.projectileSprites.get(id)
      if (sprite) {
        sprite.destroy()
        this.projectileSprites.delete(id)
      }
    })
  }
  
  private checkCollisions(): void {
    const projectilesToRemove: string[] = []
    const currentTime = performance.now()
    const slowDuration = 3000
    
    this.store.projectiles.forEach((projectile: Projectile) => {
      const hitZombie = this.store.zombies.find((zombie: Zombie) => {
        if (zombie.row !== projectile.row) return false
        
        const zombieLeft = zombie.x - 30
        const zombieRight = zombie.x + 30
        
        return projectile.x >= zombieLeft && projectile.x <= zombieRight
      })
      
      if (hitZombie) {
        hitZombie.health -= projectile.damage
        projectilesToRemove.push(projectile.id)
        
        if (projectile.isFrozen) {
          hitZombie.isSlowed = true
          hitZombie.slowEndTime = currentTime + slowDuration
          hitZombie.speed = hitZombie.baseSpeed * 0.5
        }
      }
    })
    
    projectilesToRemove.forEach(id => {
      this.store.removeProjectile(id)
      const sprite = this.projectileSprites.get(id)
      if (sprite) {
        sprite.hit()
        setTimeout(() => {
          sprite.destroy()
          this.projectileSprites.delete(id)
        }, 200)
      }
    })
  }
  
  private checkWaveComplete(): void {
    if (this.store.isWaveComplete() && this.waveZombieQueue.length === 0) {
      if (this.store.isGameComplete()) {
        this.store.setVictory()
      } else {
        setTimeout(() => {
          this.startWave()
        }, 3000)
      }
    }
  }
  
  private checkGameOver(): void {
    if (this.store.gameOver) {
      this.pause()
    }
  }
  
  public selectPlant(plantType: PlantType): void {
    this.selectedPlant = plantType
    this.selectedTool = null
  }
  
  public selectTool(tool: string): void {
    this.selectedTool = tool
    this.selectedPlant = null
  }
  
  public screenToGrid(x: number, y: number): { row: number; col: number } | null {
    const relativeX = x - GRID_OFFSET_X
    const relativeY = y - GRID_OFFSET_Y
    
    if (relativeX < 0 || relativeY < 0 || 
        relativeX >= GRID_COLS * CELL_WIDTH || 
        relativeY >= GRID_ROWS * CELL_HEIGHT) {
      return null
    }
    
    const col = Math.floor(relativeX / CELL_WIDTH)
    const row = Math.floor(relativeY / CELL_HEIGHT)
    
    return { row, col }
  }
  
  public plantAt(row: number, col: number, plantType: PlantType): boolean {
    if (this.store.isPaused || this.store.gameOver) return false
    
    const config = PLANT_CONFIG[plantType]
    
    if (this.store.sunCount >= config.cost && 
        !this.store.isPlantCooling(plantType) &&
        !this.store.getPlantAt(row, col)) {
      
      const plant: Plant = {
        id: `plant_${Date.now()}_${Math.random()}`,
        type: plantType,
        row,
        col,
        health: config.health,
        maxHealth: config.health,
        lastActionTime: 0
      }
      
      if (this.store.spendSun(config.cost)) {
        this.store.addPlant(plant)
        this.store.setPlantCooldown(plantType, config.cooldown)
        
        const sprite = new PlantSprite(plant, this.app!.renderer)
        this.plantSprites.set(plant.id, sprite)
        this.plantsContainer?.addChild(sprite.container)
        
        return true
      }
    }
    
    return false
  }
  
  private handleCellClick(row: number, col: number): void {
    if (this.store.isPaused || this.store.gameOver) return
    
    if (this.selectedTool === 'shovel') {
      const plant = this.store.getPlantAt(row, col)
      if (plant) {
        const config = PLANT_CONFIG[plant.type as PlantType]
        this.store.addSun(Math.floor(config.cost / 2))
        this.removePlant(plant.id)
      }
      return
    }
    
    if (this.selectedPlant) {
      this.plantAt(row, col, this.selectedPlant)
    }
  }
  
  public useSkill(skillType: SkillType): void {
    const currentTime = performance.now()
    const freezeDuration = 10000
    
    switch (skillType) {
      case 'fertilizer':
        this.store.addSun(200)
        break
      case 'freeze':
        this.store.zombies.forEach((zombie: Zombie) => {
          zombie.isSlowed = true
          zombie.slowEndTime = currentTime + freezeDuration
          zombie.speed = 0
        })
        break
    }
  }
}

export default GameEngine