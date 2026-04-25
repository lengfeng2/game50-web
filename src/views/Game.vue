<template>
  <div class="game-container">
    <div class="game-ui">
      <div class="top-bar">
        <div class="resource-bar">
          <div class="sun-count">
            <span class="sun-icon">☀️</span>
            <span class="count">{{ gameStore.sunCount }}</span>
          </div>
          <div class="wave-info">
            <span>波次: {{ gameStore.currentWave }} / {{ gameStore.totalWaves }}</span>
          </div>
        </div>
        
        <div class="control-buttons">
          <button class="control-btn" @click="togglePause">
            {{ gameStore.isPaused ? '▶️ 继续' : '⏸️ 暂停' }}
          </button>
          <button class="control-btn" @click="backToMenu">🏠 菜单</button>
        </div>
      </div>
      
      <div class="plant-bar">
        <div 
          v-for="plant in availablePlants" 
          :key="plant.id"
          class="plant-card"
          :class="{ 
            selected: selectedPlant === plant.id,
            cooling: gameStore.isPlantCooling(plant.id),
            affordable: gameStore.sunCount >= plant.cost
          }"
          @click="selectPlant(plant.id)"
          @mousedown="startDrag(plant.id, $event)"
        >
          <div class="plant-icon">{{ plant.icon }}</div>
          <div class="plant-info">
            <div class="plant-name">{{ plant.name }}</div>
            <div class="plant-cost">🌞 {{ plant.cost }}</div>
          </div>
          <div 
            v-if="gameStore.isPlantCooling(plant.id)" 
            class="cooldown-overlay"
            :style="{ '--cooldown-percent': gameStore.getPlantCooldownPercent(plant.id) + '%' }"
          ></div>
        </div>
        
        <div class="shovel" :class="{ selected: selectedTool === 'shovel' }" @click="selectTool('shovel')">
          <span>🔧</span>
          <span>铲除</span>
        </div>
      </div>
      
      <div class="skill-bar">
        <button 
          v-for="skill in availableSkills" 
          :key="skill.id"
          class="skill-btn"
          :class="{ active: gameStore.isSkillAvailable(skill.id) }"
          @click="useSkill(skill.id)"
        >
          <span class="skill-icon">{{ skill.icon }}</span>
          <span class="skill-name">{{ skill.name }}</span>
        </button>
      </div>
    </div>
    
    <div class="game-canvas" ref="canvasContainer"></div>
    
    <div 
      v-if="isDragging && dragPlant" 
      class="drag-preview"
      :style="{ 
        left: dragPosition.x + 'px', 
        top: dragPosition.y + 'px',
        pointerEvents: 'none'
      }"
    >
      <div class="drag-plant-icon">{{ getPlantIcon(dragPlant) }}</div>
      <div class="drag-plant-name">{{ getPlantName(dragPlant) }}</div>
    </div>
    
    <div v-if="gameStore.isPaused" class="pause-overlay">
      <div class="pause-menu">
        <h2>游戏暂停</h2>
        <button class="menu-btn" @click="togglePause">继续游戏</button>
        <button class="menu-btn" @click="restartGame">重新开始</button>
        <button class="menu-btn" @click="backToMenu">返回菜单</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '../store/gameStore'
import { PlantType, SkillType } from '../types'
import GameEngine from '../game/GameEngine'

const router = useRouter()
const gameStore = useGameStore()
const canvasContainer = ref<HTMLElement | null>(null)
const selectedPlant = ref<PlantType | null>(null)
const selectedTool = ref<string | null>(null)
let gameEngine: GameEngine | null = null

const isDragging = ref(false)
const dragPlant = ref<PlantType | null>(null)
const dragPosition = ref({ x: 0, y: 0 })

const availablePlants: Array<{ id: PlantType; name: string; icon: string; cost: number; cooldown: number }> = [
  { id: 'sunflower', name: '向日葵', icon: '🌻', cost: 50, cooldown: 7500 },
  { id: 'peashooter', name: '豌豆射手', icon: '🌱', cost: 100, cooldown: 7500 },
  { id: 'wallnut', name: '坚果墙', icon: '🥜', cost: 50, cooldown: 30000 },
  { id: 'cherrybomb', name: '樱桃炸弹', icon: '🍒', cost: 150, cooldown: 50000 },
  { id: 'snowpea', name: '寒冰射手', icon: '❄️', cost: 175, cooldown: 7500 },
  { id: 'chomper', name: '大嘴花', icon: '🪴', cost: 150, cooldown: 7500 }
]

const availableSkills: Array<{ id: SkillType; name: string; icon: string }> = [
  { id: 'fertilizer', name: '肥料', icon: '💧' },
  { id: 'freeze', name: '冰冻', icon: '🧊' }
]

onMounted(() => {
  if (canvasContainer.value) {
    gameEngine = new GameEngine(canvasContainer.value, gameStore)
    gameEngine.init()
    gameEngine.start()
  }
  
  document.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('mouseup', handleMouseUp)
})

onUnmounted(() => {
  if (gameEngine) {
    gameEngine.stop()
    gameEngine = null
  }
  
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
})

watch(() => gameStore.gameOver, (isOver) => {
  if (isOver) {
    setTimeout(() => {
      router.push('/result')
    }, 1000)
  }
})

const getPlantIcon = (plantId: PlantType): string => {
  const plant = availablePlants.find(p => p.id === plantId)
  return plant?.icon || '🌱'
}

const getPlantName = (plantId: PlantType): string => {
  const plant = availablePlants.find(p => p.id === plantId)
  return plant?.name || ''
}

const startDrag = (plantId: PlantType, event: MouseEvent) => {
  const plant = availablePlants.find(p => p.id === plantId)
  if (!plant) return
  
  if (gameStore.sunCount < plant.cost || gameStore.isPlantCooling(plantId)) {
    return
  }
  
  isDragging.value = true
  dragPlant.value = plantId
  dragPosition.value = { x: event.clientX - 40, y: event.clientY - 40 }
  
  selectedPlant.value = plantId
  selectedTool.value = null
  gameEngine?.selectPlant(plantId)
  
  event.preventDefault()
  event.stopPropagation()
}

const handleMouseMove = (event: MouseEvent) => {
  if (isDragging.value) {
    dragPosition.value = { x: event.clientX - 40, y: event.clientY - 40 }
  }
}

const handleMouseUp = (event: MouseEvent) => {
  if (isDragging.value && dragPlant.value && gameEngine && canvasContainer.value) {
    const canvasRect = canvasContainer.value.getBoundingClientRect()
    const canvasX = event.clientX - canvasRect.left
    const canvasY = event.clientY - canvasRect.top
    
    const gridPos = gameEngine.screenToGrid(canvasX, canvasY)
    
    if (gridPos) {
      gameEngine.plantAt(gridPos.row, gridPos.col, dragPlant.value)
    }
  }
  
  isDragging.value = false
  dragPlant.value = null
}

const selectPlant = (plantId: PlantType) => {
  if (gameStore.sunCount >= availablePlants.find(p => p.id === plantId)!.cost && 
      !gameStore.isPlantCooling(plantId)) {
    selectedPlant.value = plantId
    selectedTool.value = null
    gameEngine?.selectPlant(plantId)
  }
}

const selectTool = (tool: string) => {
  if (selectedTool.value === tool) {
    selectedTool.value = null
  } else {
    selectedTool.value = tool
    selectedPlant.value = null
    gameEngine?.selectTool(tool)
  }
}

const togglePause = () => {
  gameStore.togglePause()
  if (gameEngine) {
    if (gameStore.isPaused) {
      gameEngine.pause()
    } else {
      gameEngine.resume()
    }
  }
}

const restartGame = () => {
  gameStore.restartLevel()
  if (gameEngine) {
    gameEngine.restart()
  }
}

const backToMenu = () => {
  gameStore.saveProgress()
  if (gameEngine) {
    gameEngine.stop()
  }
  router.push('/')
}

const useSkill = (skillId: SkillType) => {
  if (gameStore.isSkillAvailable(skillId)) {
    gameStore.useSkill(skillId)
    gameEngine?.useSkill(skillId)
  }
}
</script>

<style scoped>
.game-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #1a1a2e;
  position: relative;
}

.game-ui {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem;
  flex-shrink: 0;
  z-index: 10;
}

.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0, 0, 0, 0.7);
  border-radius: 8px;
  padding: 0.5rem 1rem;
}

.resource-bar {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.sun-count {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.2rem;
  font-weight: bold;
  color: #FFD700;
}

.sun-icon {
  font-size: 1.5rem;
}

.wave-info {
  font-size: 1rem;
  color: #fff;
}

.control-buttons {
  display: flex;
  gap: 1rem;
}

.control-btn {
  padding: 0.5rem 1rem;
  background: linear-gradient(145deg, #3a3a5e, #2a2a4e);
  border: 1px solid #555;
  border-radius: 6px;
  color: white;
  font-size: 0.9rem;
}

.control-btn:hover {
  background: linear-gradient(145deg, #4a4a6e, #3a3a5e);
}

.plant-bar {
  display: flex;
  gap: 0.5rem;
  background: rgba(0, 0, 0, 0.7);
  border-radius: 8px;
  padding: 0.5rem;
  overflow-x: auto;
}

.plant-card {
  min-width: 80px;
  height: 80px;
  background: linear-gradient(145deg, #2a4a2a, #1a3a1a);
  border: 2px solid #4CAF50;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
}

.plant-card:hover {
  border-color: #8BC34A;
  transform: scale(1.05);
}

.plant-card.selected {
  border-color: #FFEB3B;
  box-shadow: 0 0 15px rgba(255, 235, 59, 0.5);
}

.plant-card.cooling {
  opacity: 0.6;
  cursor: not-allowed;
}

.plant-card:not(.affordable) {
  opacity: 0.5;
  cursor: not-allowed;
}

.plant-icon {
  font-size: 1.8rem;
}

.plant-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 0.7rem;
}

.plant-name {
  color: white;
}

.plant-cost {
  color: #FFD700;
}

.cooldown-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  border-radius: 0 0 6px 6px;
  height: var(--cooldown-percent);
  pointer-events: none;
  transition: height 0.1s linear;
}

.shovel {
  min-width: 80px;
  height: 80px;
  background: linear-gradient(145deg, #4a2a2a, #3a1a1a);
  border: 2px solid #8B4513;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  gap: 0.3rem;
  font-size: 0.8rem;
}

.shovel:hover {
  border-color: #A0522D;
}

.shovel.selected {
  border-color: #FF6347;
  box-shadow: 0 0 15px rgba(255, 99, 71, 0.5);
}

.skill-bar {
  display: flex;
  gap: 0.5rem;
  background: rgba(0, 0, 0, 0.7);
  border-radius: 8px;
  padding: 0.5rem;
}

.skill-btn {
  min-width: 60px;
  height: 60px;
  background: linear-gradient(145deg, #2a2a4a, #1a1a3a);
  border: 2px solid #555;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.5;
}

.skill-btn.active {
  opacity: 1;
  border-color: #4CAF50;
}

.skill-btn:hover {
  transform: scale(1.05);
}

.skill-icon {
  font-size: 1.3rem;
}

.skill-name {
  font-size: 0.7rem;
  color: #ccc;
}

.game-canvas {
  flex: 1;
  width: 100%;
  height: 100%;
}

.drag-preview {
  position: fixed;
  width: 80px;
  height: 80px;
  background: linear-gradient(145deg, #2a4a2a, #1a3a1a);
  border: 2px solid #FFEB3B;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  opacity: 0.9;
  box-shadow: 0 0 20px rgba(255, 235, 59, 0.6);
  user-select: none;
}

.drag-plant-icon {
  font-size: 1.8rem;
}

.drag-plant-name {
  font-size: 0.7rem;
  color: white;
}

.pause-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.pause-menu {
  background: linear-gradient(145deg, #2a2a4e, #1a1a3e);
  border: 2px solid #4CAF50;
  border-radius: 16px;
  padding: 2rem 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  text-align: center;
}

.pause-menu h2 {
  color: #8BC34A;
  font-size: 2rem;
}

.menu-btn {
  padding: 1rem 2rem;
  background: linear-gradient(145deg, #3a3a5e, #2a2a4e);
  border: 1px solid #555;
  border-radius: 8px;
  color: white;
  font-size: 1rem;
}

.menu-btn:hover {
  background: linear-gradient(145deg, #4a4a6e, #3a3a5e);
}
</style>