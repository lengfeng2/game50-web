export type PlantType = 
  | 'sunflower'
  | 'peashooter'
  | 'wallnut'
  | 'cherrybomb'
  | 'snowpea'
  | 'chomper'

export type ZombieType = 
  | 'normal'
  | 'cone'
  | 'bucket'
  | 'flag'
  | 'boss'

export type SkillType = 'fertilizer' | 'freeze'

export interface Plant {
  id: string
  type: PlantType
  row: number
  col: number
  health: number
  maxHealth: number
  lastActionTime: number
  isExploding?: boolean
}

export interface Zombie {
  id: string
  type: ZombieType
  row: number
  x: number
  health: number
  maxHealth: number
  speed: number
  baseSpeed: number
  isEating: boolean
  targetPlant: Plant | null
  isSlowed?: boolean
  slowEndTime?: number
}

export interface Projectile {
  id: string
  row: number
  x: number
  damage: number
  speed: number
  isFrozen: boolean
}

export interface Sun {
  id: string
  x: number
  y: number
  targetY: number
  isFalling: boolean
  value: number
}

export interface GameState {
  mode: 'adventure' | 'puzzle'
  currentLevel: number
  currentWave: number
  totalWaves: number
  sunCount: number
  score: number
  kills: number
  isPaused: boolean
  isVictory: boolean
  gameOver: boolean
  plants: Plant[]
  zombies: Zombie[]
  projectiles: Projectile[]
  suns: Sun[]
  plantCooldowns: Record<PlantType, number>
  skillCooldowns: Record<SkillType, number>
}

export interface WaveConfig {
  waveNumber: number
  zombies: Array<{
    type: ZombieType
    count: number
    delay: number
  }>
  isBossWave?: boolean
}

export interface LevelConfig {
  level: number
  mode: 'adventure' | 'puzzle'
  waves: WaveConfig[]
  initialSun: number
  gridRows: number
  gridCols: number
  availablePlants: PlantType[]
}

export interface SavedProgress {
  currentLevel: number
  totalScore: number
  mode: 'adventure' | 'puzzle'
  unlockedLevels: number
  lastPlayed: string
}

export const PLANT_CONFIG: Record<PlantType, {
  name: string
  cost: number
  cooldown: number
  health: number
  damage?: number
  attackSpeed?: number
  range?: number
  special?: string
}> = {
  sunflower: {
    name: '向日葵',
    cost: 50,
    cooldown: 7500,
    health: 100,
    special: 'produce_sun'
  },
  peashooter: {
    name: '豌豆射手',
    cost: 100,
    cooldown: 7500,
    health: 100,
    damage: 20,
    attackSpeed: 1400,
    range: 9
  },
  wallnut: {
    name: '坚果墙',
    cost: 50,
    cooldown: 30000,
    health: 4000
  },
  cherrybomb: {
    name: '樱桃炸弹',
    cost: 150,
    cooldown: 50000,
    health: 100,
    damage: 1800,
    special: 'explode'
  },
  snowpea: {
    name: '寒冰射手',
    cost: 175,
    cooldown: 7500,
    health: 100,
    damage: 20,
    attackSpeed: 1400,
    range: 9,
    special: 'freeze'
  },
  chomper: {
    name: '大嘴花',
    cost: 150,
    cooldown: 7500,
    health: 100,
    damage: 1500,
    attackSpeed: 4200,
    special: 'eat'
  }
}

export const ZOMBIE_CONFIG: Record<ZombieType, {
  name: string
  health: number
  damage: number
  speed: number
  points: number
}> = {
  normal: {
    name: '普通僵尸',
    health: 200,
    damage: 100,
    speed: 0.03,
    points: 100
  },
  cone: {
    name: '路障僵尸',
    health: 560,
    damage: 100,
    speed: 0.03,
    points: 150
  },
  bucket: {
    name: '铁桶僵尸',
    health: 1300,
    damage: 100,
    speed: 0.03,
    points: 200
  },
  flag: {
    name: '旗帜僵尸',
    health: 200,
    damage: 100,
    speed: 0.05,
    points: 150
  },
  boss: {
    name: '僵尸博士',
    health: 20000,
    damage: 500,
    speed: 0.02,
    points: 5000
  }
}