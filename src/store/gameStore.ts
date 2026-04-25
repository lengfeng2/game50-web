import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { 
  GameState, 
  PlantType, 
  SkillType, 
  Plant, 
  Zombie, 
  Projectile, 
  Sun,
  SavedProgress,
  LevelConfig,
  WaveConfig
} from '../types'
import { PLANT_CONFIG } from '../types'

const STORAGE_KEY = 'pvz_progress'

export const useGameStore = defineStore('game', () => {
  const gameState = ref<GameState>({
    mode: 'adventure',
    currentLevel: 1,
    currentWave: 0,
    totalWaves: 5,
    sunCount: 50,
    score: 0,
    kills: 0,
    isPaused: false,
    isVictory: false,
    gameOver: false,
    plants: [],
    zombies: [],
    projectiles: [],
    suns: [],
    plantCooldowns: {
      sunflower: 0,
      peashooter: 0,
      wallnut: 0,
      cherrybomb: 0,
      snowpea: 0,
      chomper: 0
    },
    skillCooldowns: {
      fertilizer: 0,
      freeze: 0
    }
  })

  const currentLevelConfig = ref<LevelConfig | null>(null)
  const currentWaveConfig = ref<WaveConfig | null>(null)

  const isPaused = computed(() => gameState.value.isPaused)
  const isVictory = computed(() => gameState.value.isVictory)
  const gameOver = computed(() => gameState.value.gameOver)
  const sunCount = computed(() => gameState.value.sunCount)
  const currentWave = computed(() => gameState.value.currentWave)
  const totalWaves = computed(() => gameState.value.totalWaves)
  const currentLevel = computed(() => gameState.value.currentLevel)
  const score = computed(() => gameState.value.score)
  const kills = computed(() => gameState.value.kills)
  const plants = computed(() => gameState.value.plants)
  const zombies = computed(() => gameState.value.zombies)
  const projectiles = computed(() => gameState.value.projectiles)
  const suns = computed(() => gameState.value.suns)

  const generateLevelConfig = (level: number, mode: 'adventure' | 'puzzle'): LevelConfig => {
    const waves: WaveConfig[] = []
    const totalWaves = Math.min(3 + level, 10)
    
    for (let i = 0; i < totalWaves; i++) {
      const waveNumber = i + 1
      const waveZombies: WaveConfig['zombies'] = []
      
      const baseCount = mode === 'puzzle' ? Math.floor((2 + waveNumber + Math.floor(level / 2)) * 1.5) 
                                   : Math.min(2 + waveNumber + Math.floor(level / 2), 10)
      
      waveZombies.push({
        type: 'normal',
        count: baseCount,
        delay: 8000 - Math.min(waveNumber * 500, 3000)
      })
      
      if (waveNumber >= 2 || level >= 2) {
        waveZombies.push({
          type: 'cone',
          count: Math.min(Math.floor(waveNumber / 2) + Math.floor(level / 3), 5),
          delay: 10000
        })
      }
      
      if (waveNumber >= 3 || level >= 3) {
        waveZombies.push({
          type: 'bucket',
          count: Math.min(Math.floor(waveNumber / 3) + Math.floor(level / 4), 3),
          delay: 12000
        })
      }
      
      if (waveNumber === totalWaves && (level % 5 === 0 || level >= 5)) {
        waveZombies.push({
          type: 'flag',
          count: 1,
          delay: 5000
        })
      }
      
      const isBossWave = level % 5 === 0 && waveNumber === totalWaves
      if (isBossWave) {
        waveZombies.push({
          type: 'boss',
          count: 1,
          delay: 15000
        })
      }
      
      waves.push({
        waveNumber,
        zombies: waveZombies,
        isBossWave
      })
    }
    
    return {
      level,
      mode,
      waves,
      initialSun: mode === 'adventure' ? 50 : 100,
      gridRows: 5,
      gridCols: 9,
      availablePlants: [
        'sunflower',
        'peashooter',
        'wallnut',
        'cherrybomb',
        'snowpea',
        'chomper'
      ]
    }
  }

  const startNewGame = (mode: 'adventure' | 'puzzle') => {
    const levelConfig = generateLevelConfig(1, mode)
    currentLevelConfig.value = levelConfig
    
    gameState.value = {
      mode,
      currentLevel: 1,
      currentWave: 0,
      totalWaves: levelConfig.waves.length,
      sunCount: levelConfig.initialSun,
      score: 0,
      kills: 0,
      isPaused: false,
      isVictory: false,
      gameOver: false,
      plants: [],
      zombies: [],
      projectiles: [],
      suns: [],
      plantCooldowns: {
        sunflower: 0,
        peashooter: 0,
        wallnut: 0,
        cherrybomb: 0,
        snowpea: 0,
        chomper: 0
      },
      skillCooldowns: {
        fertilizer: 0,
        freeze: 0
      }
    }
  }

  const loadGameFromProgress = () => {
    const progress = loadProgress()
    if (progress) {
      const levelConfig = generateLevelConfig(progress.currentLevel, progress.mode)
      currentLevelConfig.value = levelConfig
      
      gameState.value.currentLevel = progress.currentLevel
      gameState.value.mode = progress.mode
      gameState.value.totalWaves = levelConfig.waves.length
    }
  }

  const restartLevel = () => {
    if (currentLevelConfig.value) {
      gameState.value.currentWave = 0
      gameState.value.sunCount = currentLevelConfig.value.initialSun
      gameState.value.score = 0
      gameState.value.kills = 0
      gameState.value.isPaused = false
      gameState.value.isVictory = false
      gameState.value.gameOver = false
      gameState.value.plants = []
      gameState.value.zombies = []
      gameState.value.projectiles = []
      gameState.value.suns = []
      gameState.value.plantCooldowns = {
        sunflower: 0,
        peashooter: 0,
        wallnut: 0,
        cherrybomb: 0,
        snowpea: 0,
        chomper: 0
      }
      gameState.value.skillCooldowns = {
        fertilizer: 0,
        freeze: 0
      }
    }
  }

  const nextLevel = () => {
    const nextLevelNum = gameState.value.currentLevel + 1
    const levelConfig = generateLevelConfig(nextLevelNum, gameState.value.mode)
    currentLevelConfig.value = levelConfig
    
    gameState.value.currentLevel = nextLevelNum
    gameState.value.currentWave = 0
    gameState.value.totalWaves = levelConfig.waves.length
    gameState.value.sunCount = levelConfig.initialSun
    gameState.value.isPaused = false
    gameState.value.isVictory = false
    gameState.value.gameOver = false
    gameState.value.plants = []
    gameState.value.zombies = []
    gameState.value.projectiles = []
    gameState.value.suns = []
    gameState.value.plantCooldowns = {
      sunflower: 0,
      peashooter: 0,
      wallnut: 0,
      cherrybomb: 0,
      snowpea: 0,
      chomper: 0
    }
    gameState.value.skillCooldowns = {
      fertilizer: 0,
      freeze: 0
    }
    
    saveProgress()
  }

  const togglePause = () => {
    gameState.value.isPaused = !gameState.value.isPaused
  }

  const setVictory = () => {
    gameState.value.isVictory = true
    gameState.value.gameOver = true
  }

  const setDefeat = () => {
    gameState.value.isVictory = false
    gameState.value.gameOver = true
  }

  const addSun = (amount: number) => {
    gameState.value.sunCount += amount
  }

  const spendSun = (amount: number): boolean => {
    if (gameState.value.sunCount >= amount) {
      gameState.value.sunCount -= amount
      return true
    }
    return false
  }

  const addScore = (amount: number) => {
    gameState.value.score += amount
  }

  const addKill = () => {
    gameState.value.kills++
  }

  const startWave = () => {
    if (gameState.value.currentWave < gameState.value.totalWaves) {
      gameState.value.currentWave++
      if (currentLevelConfig.value) {
        currentWaveConfig.value = currentLevelConfig.value.waves[gameState.value.currentWave - 1]
      }
    }
  }

  const isWaveComplete = (): boolean => {
    return gameState.value.zombies.length === 0 && 
           gameState.value.currentWave > 0
  }

  const isGameComplete = (): boolean => {
    return gameState.value.currentWave >= gameState.value.totalWaves && 
           isWaveComplete()
  }

  const setPlantCooldown = (plantType: PlantType, time: number) => {
    gameState.value.plantCooldowns[plantType] = time
  }

  const updateCooldowns = (deltaTime: number) => {
    Object.keys(gameState.value.plantCooldowns).forEach(key => {
      const plantType = key as PlantType
      if (gameState.value.plantCooldowns[plantType] > 0) {
        gameState.value.plantCooldowns[plantType] = Math.max(
          0, 
          gameState.value.plantCooldowns[plantType] - deltaTime
        )
      }
    })

    Object.keys(gameState.value.skillCooldowns).forEach(key => {
      const skillType = key as SkillType
      if (gameState.value.skillCooldowns[skillType] > 0) {
        gameState.value.skillCooldowns[skillType] = Math.max(
          0, 
          gameState.value.skillCooldowns[skillType] - deltaTime
        )
      }
    })
  }

  const isPlantCooling = (plantType: PlantType): boolean => {
    return gameState.value.plantCooldowns[plantType] > 0
  }

  const getPlantCooldownPercent = (plantType: PlantType): number => {
    const config = PLANT_CONFIG[plantType]
    const current = gameState.value.plantCooldowns[plantType]
    return (current / config.cooldown) * 100
  }

  const isSkillAvailable = (skillType: SkillType): boolean => {
    return gameState.value.skillCooldowns[skillType] <= 0
  }

  const useSkill = (skillType: SkillType) => {
    const cooldowns: Record<SkillType, number> = {
      fertilizer: 30000,
      freeze: 60000
    }
    gameState.value.skillCooldowns[skillType] = cooldowns[skillType]
  }

  const addPlant = (plant: Plant) => {
    gameState.value.plants.push(plant)
  }

  const removePlant = (plantId: string) => {
    const index = gameState.value.plants.findIndex(p => p.id === plantId)
    if (index > -1) {
      gameState.value.plants.splice(index, 1)
    }
  }

  const getPlantAt = (row: number, col: number): Plant | undefined => {
    return gameState.value.plants.find(p => p.row === row && p.col === col)
  }

  const addZombie = (zombie: Zombie) => {
    gameState.value.zombies.push(zombie)
  }

  const removeZombie = (zombieId: string) => {
    const index = gameState.value.zombies.findIndex(z => z.id === zombieId)
    if (index > -1) {
      gameState.value.zombies.splice(index, 1)
    }
  }

  const addProjectile = (projectile: Projectile) => {
    gameState.value.projectiles.push(projectile)
  }

  const removeProjectile = (projectileId: string) => {
    const index = gameState.value.projectiles.findIndex(p => p.id === projectileId)
    if (index > -1) {
      gameState.value.projectiles.splice(index, 1)
    }
  }

  const addSunItem = (sun: Sun) => {
    gameState.value.suns.push(sun)
  }

  const removeSunItem = (sunId: string) => {
    const index = gameState.value.suns.findIndex(s => s.id === sunId)
    if (index > -1) {
      gameState.value.suns.splice(index, 1)
    }
  }

  const saveProgress = (): void => {
    const progress: SavedProgress = {
      currentLevel: gameState.value.currentLevel,
      totalScore: gameState.value.score,
      mode: gameState.value.mode,
      unlockedLevels: Math.max(
        gameState.value.currentLevel,
        loadProgress()?.unlockedLevels || 1
      ),
      lastPlayed: new Date().toISOString()
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }

  const loadProgress = (): SavedProgress | null => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        return JSON.parse(stored) as SavedProgress
      } catch {
        return null
      }
    }
    return null
  }

  const clearProgress = (): void => {
    localStorage.removeItem(STORAGE_KEY)
  }

  return {
    gameState,
    currentLevelConfig,
    currentWaveConfig,
    isPaused,
    isVictory,
    gameOver,
    sunCount,
    currentWave,
    totalWaves,
    currentLevel,
    score,
    kills,
    plants,
    zombies,
    projectiles,
    suns,
    
    startNewGame,
    loadGameFromProgress,
    restartLevel,
    nextLevel,
    togglePause,
    setVictory,
    setDefeat,
    addSun,
    spendSun,
    addScore,
    addKill,
    startWave,
    isWaveComplete,
    isGameComplete,
    setPlantCooldown,
    updateCooldowns,
    isPlantCooling,
    getPlantCooldownPercent,
    isSkillAvailable,
    useSkill,
    addPlant,
    removePlant,
    getPlantAt,
    addZombie,
    removeZombie,
    addProjectile,
    removeProjectile,
    addSunItem,
    removeSunItem,
    saveProgress,
    loadProgress,
    clearProgress
  }
})