<template>
  <div class="result-container">
    <div class="result-content">
      <div class="result-icon">{{ gameStore.isVictory ? '🎉' : '💀' }}</div>
      <h1 class="result-title">{{ gameStore.isVictory ? '胜利！' : '失败！' }}</h1>
      <p class="result-message">
        {{ gameStore.isVictory 
          ? '恭喜你成功保卫了花园！' 
          : '僵尸突破了你的防线，再接再厉！' }}
      </p>
      
      <div class="stats-section">
        <h3>游戏统计</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">关卡</span>
            <span class="stat-value">{{ gameStore.currentLevel }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">波次</span>
            <span class="stat-value">{{ gameStore.currentWave }} / {{ gameStore.totalWaves }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">得分</span>
            <span class="stat-value">{{ gameStore.score }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">击杀僵尸</span>
            <span class="stat-value">{{ gameStore.kills }}</span>
          </div>
        </div>
      </div>
      
      <div class="action-buttons">
        <button class="action-btn primary" @click="restartLevel">
          {{ gameStore.isVictory ? '下一关' : '重新挑战' }}
        </button>
        <button class="action-btn secondary" @click="backToMenu">返回菜单</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useGameStore } from '../store/gameStore'

const router = useRouter()
const gameStore = useGameStore()

const restartLevel = () => {
  if (gameStore.isVictory) {
    gameStore.nextLevel()
  } else {
    gameStore.restartLevel()
  }
  router.push('/game')
}

const backToMenu = () => {
  gameStore.saveProgress()
  router.push('/')
}
</script>

<style scoped>
.result-container {
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
}

.result-content {
  text-align: center;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  padding: 3rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  max-width: 500px;
  width: 90%;
}

.result-icon {
  font-size: 6rem;
  margin-bottom: 1rem;
}

.result-title {
  font-size: 3rem;
  font-weight: bold;
  margin-bottom: 1rem;
  background: linear-gradient(90deg, #4CAF50, #8BC34A, #FFEB3B);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.result-message {
  font-size: 1.2rem;
  color: #ccc;
  margin-bottom: 2rem;
}

.stats-section {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
}

.stats-section h3 {
  color: #8BC34A;
  margin-bottom: 1rem;
  font-size: 1.2rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.stat-label {
  font-size: 0.9rem;
  color: #aaa;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: bold;
  color: #fff;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

.action-btn {
  padding: 1rem 2rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: bold;
  min-width: 150px;
}

.action-btn.primary {
  background: linear-gradient(90deg, #4CAF50, #8BC34A);
  color: white;
}

.action-btn.secondary {
  background: linear-gradient(145deg, #3a3a5e, #2a2a4e);
  color: white;
  border: 1px solid #555;
}
</style>