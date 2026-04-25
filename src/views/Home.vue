<template>
  <div class="home-container">
    <div class="home-content">
      <h1 class="game-title">植物塔防对战僵尸</h1>
      <p class="game-subtitle">保卫你的花园，击退僵尸入侵！</p>
      
      <div class="mode-selection">
        <button class="mode-btn" @click="startGame('adventure')">
          <span class="mode-icon">🌿</span>
          <span class="mode-name">冒险模式</span>
          <span class="mode-desc">体验完整的关卡挑战</span>
        </button>
        
        <button class="mode-btn" @click="startGame('puzzle')">
          <span class="mode-icon">🧩</span>
          <span class="mode-name">解谜模式</span>
          <span class="mode-desc">特殊关卡，策略挑战</span>
        </button>
      </div>
      
      <div class="progress-section">
        <h3>游戏进度</h3>
        <div class="progress-info" v-if="savedProgress">
          <p>当前关卡: {{ savedProgress.currentLevel }}</p>
          <p>总得分: {{ savedProgress.totalScore }}</p>
          <button class="continue-btn" @click="continueGame">继续游戏</button>
        </div>
        <p v-else class="no-progress">暂无存档，开始新游戏吧！</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '../store/gameStore'

const router = useRouter()
const gameStore = useGameStore()
const savedProgress = ref<any>(null)

onMounted(() => {
  const progress = gameStore.loadProgress()
  if (progress) {
    savedProgress.value = progress
  }
})

const startGame = (mode: string) => {
  gameStore.startNewGame(mode as 'adventure' | 'puzzle')
  router.push('/game')
}

const continueGame = () => {
  if (savedProgress.value) {
    gameStore.loadGameFromProgress()
    router.push('/game')
  }
}
</script>

<style scoped>
.home-container {
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  position: relative;
  overflow: hidden;
}

.home-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 20% 80%, rgba(76, 175, 80, 0.1) 0%, transparent 50%),
    radial-gradient(circle at 80% 20%, rgba(139, 69, 19, 0.1) 0%, transparent 50%);
  pointer-events: none;
}

.home-content {
  position: relative;
  z-index: 1;
  text-align: center;
  max-width: 800px;
  padding: 2rem;
}

.game-title {
  font-size: 3.5rem;
  font-weight: bold;
  margin-bottom: 1rem;
  background: linear-gradient(90deg, #4CAF50, #8BC34A, #FFEB3B);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.game-subtitle {
  font-size: 1.2rem;
  color: #ccc;
  margin-bottom: 3rem;
}

.mode-selection {
  display: flex;
  gap: 2rem;
  justify-content: center;
  margin-bottom: 3rem;
  flex-wrap: wrap;
}

.mode-btn {
  background: linear-gradient(145deg, #2a2a4e, #1a1a3e);
  border: 2px solid #4CAF50;
  border-radius: 16px;
  padding: 2rem 3rem;
  color: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-width: 200px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.mode-btn:hover {
  border-color: #8BC34A;
  box-shadow: 0 12px 40px rgba(76, 175, 80, 0.3);
}

.mode-icon {
  font-size: 3rem;
}

.mode-name {
  font-size: 1.3rem;
  font-weight: bold;
}

.mode-desc {
  font-size: 0.9rem;
  color: #aaa;
}

.progress-section {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 1.5rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.progress-section h3 {
  margin-bottom: 1rem;
  color: #8BC34A;
}

.progress-info {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.continue-btn {
  margin-top: 1rem;
  padding: 0.8rem 2rem;
  background: linear-gradient(90deg, #4CAF50, #8BC34A);
  border-radius: 8px;
  color: white;
  font-weight: bold;
}

.no-progress {
  color: #888;
}
</style>