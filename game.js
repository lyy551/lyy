/**
 * 心忆配对 - H5游戏页面逻辑
 */

let _gameCore = null;
let _audioManager = null;
let _achievementManager = null;
let _timerInterval = null;

// 连击系统变量
let _comboCount = 0;
let _energyLevel = 0;
let _isXrayActive = false;

window.onload = function() {
  console.log('Window loaded, initializing game...');
  
  try {
    console.log('GameConfig:', window.GameConfig);
    
    _audioManager = new AudioManager();
    console.log('AudioManager initialized');
    
    _achievementManager = new AchievementManager();
    console.log('AchievementManager initialized');

    const params = new URLSearchParams(window.location.search);
    const difficulty = params.get('difficulty') || 'easy';
    console.log('Difficulty:', difficulty);

    initGame(difficulty);
  } catch (error) {
    console.error('Error during initialization:', error);
    alert('初始化失败: ' + error.message);
  }
};

function initGame(difficulty) {
  console.log('initGame called with difficulty:', difficulty);

  _gameCore = new MemoryGame(difficulty, false);
  console.log('MemoryGame initialized');

  // 重置连击系统
  resetComboSystem();
  console.log('Combo system reset');

  // 随机选择卡片背面样式
  setBackStyle(getRandomBackStyle());
  console.log('Random back style selected:', currentBackStyle);

  updatePageData();
  console.log('Page data updated');

  renderCards();
  console.log('Cards rendered');

  updateStreak();
  console.log('Streak updated');

  updateTimedModeUI();
  console.log('Timed mode UI updated');

  startTimer();
  console.log('Timer started');
}

function updatePageData() {
  const state = _gameCore.getGameState();

  document.getElementById('remaining-flips').textContent = state.remainingFlips;
  document.getElementById('matched-pairs').innerHTML = `${state.matchedPairs}/<span id="total-pairs">${state.totalPairs}</span>`;
  document.getElementById('difficulty-badge').textContent = state.difficultyName + '模式';
  
  // 更新剩余对数
  const remainingPairs = state.totalPairs - state.matchedPairs;
  document.getElementById('remaining-pairs').textContent = remainingPairs;

  if (state.isTimedMode) {
    updateTimerDisplay();
  }

  if (state.gameStatus !== 'playing') {
    stopTimer();
    showResult(state.gameStatus);
  }
}

function updateTimedModeUI() {
  const state = _gameCore.getGameState();

  if (state.isTimedMode) {
    document.getElementById('timer-box').style.display = 'block';
    document.getElementById('hint-box').style.display = 'none'; // 计时模式不显示提示按钮
    document.getElementById('flips-box').style.display = 'block'; // 计时模式也显示剩余次数
  } else {
    document.getElementById('timer-box').style.display = 'none';
    document.getElementById('hint-box').style.display = 'block'; // 普通模式显示提示按钮
    document.getElementById('flips-box').style.display = 'block';
  }
}

function startTimer() {
  stopTimer();

  const state = _gameCore.getGameState();
  if (!state.isTimedMode || state.gameStatus !== 'playing') {
    return;
  }

  _timerInterval = setInterval(() => {
    const currentState = _gameCore.getGameState();

    if (currentState.gameStatus !== 'playing') {
      stopTimer();
      return;
    }

    _gameCore.updateTime();
    updateTimerDisplay();

    const remainingTime = _gameCore.getRemainingTime();
    if (remainingTime <= 0) {
      stopTimer();
      showResult('timeup');
    }
  }, 1000);
}

function stopTimer() {
  if (_timerInterval) {
    clearInterval(_timerInterval);
    _timerInterval = null;
  }
}

// 记录上一次播放心跳音效的时间
let _lastHeartbeatTime = 0;

function updateTimerDisplay() {
  const remaining = _gameCore.getRemainingTime();
  if (remaining === null) return;

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const timeEl = document.getElementById('remaining-time');
  timeEl.textContent = timeStr;

  // 移除所有时间警告类
  timeEl.classList.remove('time-warning', 'time-danger');

  // 30秒警告 - 橙色
  if (remaining <= 30 && remaining > 10) {
    timeEl.classList.add('time-warning');
    playHeartbeatSound(remaining);
  }
  
  // 10秒危险 - 红色闪烁
  if (remaining <= 10) {
    timeEl.classList.add('time-danger');
    playHeartbeatSound(remaining);
  }
}

function playHeartbeatSound(remaining) {
  const now = Date.now();
  
  // 根据剩余时间调整心跳频率
  let interval = 1000; // 默认1秒
  if (remaining <= 10) {
    interval = 500; // 10秒内加快到0.5秒
  } else if (remaining <= 20) {
    interval = 700; // 20秒内0.7秒
  }
  
  if (now - _lastHeartbeatTime >= interval) {
    _lastHeartbeatTime = now;
    if (_audioManager) {
      try {
        _audioManager.playHeartbeat();
      } catch (e) {
        console.warn('Heartbeat sound failed:', e);
      }
    }
  }
}

function updateStreak() {
  const streak = _achievementManager.getStreak();
  document.getElementById('streak-count').textContent = streak;
}

// 当前卡片背面样式
let currentBackStyle = 1;

// 获取随机卡片背面样式
function getRandomBackStyle() {
  const styles = [1, 2, 3, 4, 5];
  const randomIndex = Math.floor(Math.random() * styles.length);
  return styles[randomIndex];
}

// 设置卡片背面样式
function setBackStyle(styleNum) {
  currentBackStyle = styleNum;
}

function renderCards() {
  console.log('renderCards called');
  
  if (!_gameCore) {
    console.error('_gameCore is null');
    return;
  }
  
  const cards = _gameCore.getCards();
  console.log('Cards array:', cards);
  
  const container = document.getElementById('cards-container');
  if (!container) {
    console.error('cards-container element not found');
    return;
  }
  
  const state = _gameCore.getGameState();
  console.log('Game state:', state);
  
  container.className = `cards-container ${state.difficulty}`;
  
  console.log('Rendering cards:', cards.length, 'cards');

  let html = '';
  cards.forEach((card, index) => {
    const isFlipped = card.isFlipped ? 'flipped' : '';
    const isMatched = card.isMatched ? 'matched' : '';

    html += `
      <div class="card-wrapper" data-index="${index}" onclick="onCardTap(${index})">
        <div class="card ${isFlipped}">
          <div class="card-back card-back-${currentBackStyle}"></div>
          <div class="card-front">
            <div class="card-emoji">${card.pattern}</div>
            <div class="card-text">${card.text}</div>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
  console.log('Cards rendered successfully');
}

function onCardTap(cardIndex) {
  const currentState = _gameCore.getGameState();

  if (currentState.gameStatus !== 'playing') {
    return;
  }

  if (currentState.isLocked) {
    showToast('请稍候...');
    return;
  }

  const cards = _gameCore.getCards();
  const card = cards[cardIndex];

  if (!card) {
    return;
  }

  if (card.isFlipped || card.isMatched) {
    return;
  }

  _audioManager.playFlip();

  const result = _gameCore.flipCard(cardIndex);

  if (result.success) {
    renderCards();

    const cardWrapper = document.querySelector(`[data-index="${cardIndex}"]`);
    if (cardWrapper) {
      cardWrapper.classList.add('flip-animation');
      setTimeout(() => cardWrapper.classList.remove('flip-animation'), 300);
    }

    updatePageData();

    if (result.gameStatus !== 'playing') {
      stopTimer();
      if (result.gameStatus === 'won') {
        _audioManager.playWin();
        createCelebration();
      } else if (result.gameStatus === 'lost') {
        _audioManager.playLose();
      }

      setTimeout(() => {
        showResult(result.gameStatus);
      }, 500);
      return;
    }

    if (result.isLocked) {
      setTimeout(() => {
        const newState = _gameCore.getGameState();

        if (newState.matchedPairs > currentState.matchedPairs) {
          // 配对成功 - 增加连击
          _audioManager.playMatchSuccess();
          showMatchSuccessAnimation();
          handleComboSuccess();
        } else {
          // 配对失败 - 重置连击
          _audioManager.playMatchFail();
          showMatchFailAnimation();
          handleComboFail();
        }

        renderCards();
        updatePageData();

        if (newState.gameStatus === 'lost') {
          stopTimer();
          setTimeout(() => {
            showResult('lost');
          }, 300);
        }
      }, _gameCore.getConfig().game.flipBackDelay + 100);
    } else {
      if (currentState.matchedPairs < result.matchedPairs) {
        _audioManager.playMatchSuccess();
        showMatchSuccessAnimation();
        handleComboSuccess();
      }
    }
  }
}

// ==================== 连击系统 ====================

/**
 * 处理配对成功时的连击
 */
function handleComboSuccess() {
  if (_isXrayActive) return; // 透视技能激活时不处理

  _comboCount++;
  updateComboDisplay();

  // 播放连击音效
  playComboSound();

  // 创建飘浮爱心特效
  createFloatingHearts();

  // 连续成功2次即可激活透视技能
  if (_comboCount >= 2) {
    setTimeout(() => {
      activateLoveXray();
    }, 500);
  }
}

/**
 * 处理配对失败时的连击重置
 */
function handleComboFail() {
  if (_isXrayActive) return;

  if (_comboCount > 0) {
    // 失败后连击数清零（不影响能量条）
    _comboCount = 0;
    updateComboDisplay();
    showComboBreakEffect();
  }
}

/**
 * 更新连击显示
 */
function updateComboDisplay() {
  const comboCountEl = document.getElementById('combo-count');
  const comboDisplayEl = document.getElementById('combo-display');

  if (comboCountEl) {
    comboCountEl.textContent = _comboCount;
  }

  // 添加动画效果
  if (comboDisplayEl && _comboCount > 0) {
    comboDisplayEl.classList.add('combo-pulse');
    setTimeout(() => {
      comboDisplayEl.classList.remove('combo-pulse');
    }, 300);
  }
}

/**
 * 更新能量条显示
 */
function updateEnergyBar() {
  for (let i = 1; i <= 3; i++) {
    const segment = document.getElementById(`energy-${i}`);
    if (segment) {
      if (i <= _energyLevel) {
        segment.classList.add('filled');
      } else {
        segment.classList.remove('filled');
      }
    }
  }
}

/**
 * 显示能量填充特效
 */
function showEnergyFillEffect() {
  const segment = document.getElementById(`energy-${_energyLevel}`);
  if (segment) {
    segment.classList.add('energy-fill');
    setTimeout(() => {
      segment.classList.remove('energy-fill');
    }, 500);
  }
}

/**
 * 激活爱心透视技能
 */
function activateLoveXray() {
  if (_isXrayActive) return;

  _isXrayActive = true;

  // 显示所有未配对卡片的图案
  const cards = _gameCore.getCards();
  cards.forEach((card, index) => {
    if (!card.isMatched && !card.isFlipped) {
      const wrapper = document.querySelector(`[data-index="${index}"]`);
      if (wrapper) {
        wrapper.classList.add('xray-reveal');
      }
    }
  });

  // 显示技能激活提示
  showToast('💗 爱心透视发动！');

  // 播放透视音效
  playXraySound();

  // 1秒后关闭透视
  setTimeout(() => {
    cards.forEach((card, index) => {
      const wrapper = document.querySelector(`[data-index="${index}"]`);
      if (wrapper) {
        wrapper.classList.remove('xray-reveal');
      }
    });

    // 只重置连击数（不影响能量条）
    _comboCount = 0;
    _isXrayActive = false;
    updateComboDisplay();

    showToast('💗 透视结束');
  }, 1000);
}

/**
 * 创建飘浮爱心特效
 */
function createFloatingHearts() {
  const container = document.getElementById('cards-container');
  if (!container) return;

  for (let i = 0; i < 5; i++) {
    const heart = document.createElement('div');
    heart.className = 'floating-heart';
    heart.textContent = '❤️';
    heart.style.left = (Math.random() * 80 + 10) + '%';
    heart.style.animationDelay = (i * 0.1) + 's';
    container.appendChild(heart);

    setTimeout(() => {
      heart.remove();
    }, 1000);
  }
}

/**
 * 通关爱心花瓣飘落特效
 */
function createWinHeartRain() {
  // 播放成功音效
  if (_audioManager) {
    _audioManager.playMatchSuccess();
  }

  const container = document.getElementById('particles-container');
  if (!container) return;

  const hearts = ['❤️', '💕', '💖', '💗', '💓', '💘', '💝', '❣️'];
  const particleCount = 15; // 10-20个爱心花瓣

  for (let i = 0; i < particleCount; i++) {
    setTimeout(() => {
      const heart = document.createElement('div');
      heart.className = 'heart-petal';
      heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
      
      // 随机位置和大小
      heart.style.left = Math.random() * 100 + '%';
      heart.style.fontSize = (Math.random() * 20 + 15) + 'px';
      heart.style.animationDelay = Math.random() * 0.5 + 's';
      heart.style.animationDuration = (Math.random() * 3 + 4) + 's';
      heart.style.opacity = Math.random() * 0.5 + 0.5;
      
      container.appendChild(heart);

      setTimeout(() => {
        heart.remove();
      }, 7000);
    }, i * 100);
  }
}

/**
 * 显示连击断裂效果
 */
function showComboBreakEffect() {
  const comboDisplayEl = document.getElementById('combo-display');
  if (comboDisplayEl) {
    comboDisplayEl.classList.add('combo-break');
    setTimeout(() => {
      comboDisplayEl.classList.remove('combo-break');
    }, 500);
  }
}

/**
 * 播放连击音效
 */
function playComboSound() {
  if (!_audioManager) return;

  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(600 + _comboCount * 50, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800 + _comboCount * 50, audioCtx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);

    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.2);
  } catch (e) {
    console.log('Combo sound error:', e);
  }
}

/**
 * 播放透视音效
 */
function playXraySound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.3);

    gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.5);
  } catch (e) {
    console.log('Xray sound error:', e);
  }
}

/**
 * 重置连击系统（游戏重新开始时调用）
 */
function resetComboSystem() {
  _comboCount = 0;
  _isXrayActive = false;
  updateComboDisplay();
}

function useHint() {
  const currentState = _gameCore.getGameState();

  if (currentState.gameStatus !== 'playing') {
    return;
  }

  if (currentState.isLocked) {
    showToast('请稍候...');
    return;
  }

  if (currentState.isTimedMode) {
    showToast('计时模式不支持提示功能');
    return;
  }

  _audioManager.playClick();

  const result = _gameCore.useHint();

  if (result.success) {
    renderCards();

    result.hintIndices.forEach(index => {
      const wrapper = document.querySelector(`[data-index="${index}"]`);
      if (wrapper) {
        wrapper.classList.add('hint-glow');
        setTimeout(() => wrapper.classList.remove('hint-glow'), 1500);
      }
    });

    updatePageData();
    showToast('💡 提示：查看配对后请记住哦～');
  } else {
    showToast('无法使用提示');
  }
}

function showMatchSuccessAnimation() {
  const container = document.getElementById('cards-container');
  container.classList.add('match-success-shake');

  const cards = _gameCore.getCards();
  cards.forEach((card, index) => {
    if (card.isMatched) {
      const wrapper = document.querySelector(`[data-index="${index}"]`);
      if (wrapper) {
        wrapper.classList.add('glow-effect');
      }
    }
  });

  setTimeout(() => {
    container.classList.remove('match-success-shake');
  }, 500);
}

function showMatchFailAnimation() {
  const container = document.getElementById('cards-container');
  container.classList.add('match-fail-shake');

  setTimeout(() => {
    container.classList.remove('match-fail-shake');
  }, 500);
}

function createCelebration() {
  const container = document.getElementById('particles-container');
  const emojis = ['💕', '💖', '💗', '💘', '💝', '✨', '🌟', '💫'];

  for (let i = 0; i < 30; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    particle.style.left = Math.random() * 100 + 'vw';
    particle.style.animationDelay = Math.random() * 2 + 's';
    particle.style.fontSize = (Math.random() * 20 + 20) + 'px';
    container.appendChild(particle);

    setTimeout(() => particle.remove(), 3000);
  }
}

function showResult(status) {
  const overlay = document.getElementById('result-overlay');
  const icon = document.getElementById('result-icon');
  const title = document.getElementById('result-title');
  const message = document.getElementById('result-message');
  const finalMatched = document.getElementById('final-matched');
  const finalFlips = document.getElementById('final-flips');
  const finalFlipsLabel = document.getElementById('final-flips-label');

  const state = _gameCore.getGameState();
  const isWin = status === 'won';

  if (isWin) {
    icon.textContent = '🎉';
    title.textContent = '恭喜通关！';
    message.textContent = '爱是用心记住，所以你赢啦～';
    
    // 触发通关爱心花瓣特效
    createWinHeartRain();
    
    // 播放庆祝音效（掌声 + 欢呼声）
    if (_audioManager) {
      _audioManager.playCelebration();
    }
    
    // 设置通关标记，供主页宠物庆祝使用
    localStorage.setItem('just_won', 'true');
  } else if (status === 'timeup') {
    icon.textContent = '⏱️';
    title.textContent = '时间到！';
    message.textContent = '时间用完啦，再快一点就能赢啦～';
  } else {
    icon.textContent = '💪';
    title.textContent = '再接再厉';
    // 根据模式显示不同的失败原因
    if (state.isTimedMode && state.remainingFlips <= 0) {
      message.textContent = '翻牌次数用完了，下次记得更谨慎哦～';
    } else if (state.isTimedMode) {
      message.textContent = '时间和机会都用完了，再接再厉！';
    } else {
      message.textContent = '没关系，爱本来就需要多一点耐心呀';
    }
  }

  finalMatched.textContent = state.matchedPairs;

  if (state.isTimedMode) {
    const elapsed = state.elapsedTime;
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    finalFlips.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    finalFlipsLabel.textContent = '用时';
  } else {
    finalFlips.textContent = state.remainingFlips;
    finalFlipsLabel.textContent = '剩余翻牌';
  }

  // 检查成就和记录
  const result = _achievementManager.checkGameResult(
    state.difficulty,
    isWin ? 'won' : status,
    state.remainingFlips,
    state.totalPairs,
    state.elapsedTime
  );

  const achievementsSection = document.getElementById('achievements-section');
  const newAchievementsContainer = document.getElementById('new-achievements');
  const recordNotification = document.getElementById('record-notification');

  // 处理新成就
  if (result.achievements && result.achievements.length > 0) {
    achievementsSection.style.display = 'block';
    newAchievementsContainer.innerHTML = result.achievements.map(ach => `
      <div class="achievement-badge new">
        <span class="achievement-icon">${ach.icon}</span>
        <span class="achievement-name">${ach.name}</span>
      </div>
    `).join('');
  } else {
    achievementsSection.style.display = 'none';
  }

  // 处理新记录
  if (result.newRecord && isWin) {
    recordNotification.style.display = 'block';
    let recordText = '';
    if (result.recordType === 'flips') {
      recordText = '🏆 刷新最少翻牌记录！';
    } else if (result.recordType === 'time') {
      recordText = '⚡ 刷新最快通关记录！';
    } else if (result.recordType === 'both') {
      recordText = '🌟 同时刷新两项记录！';
    }
    document.getElementById('record-text').textContent = recordText;
    
    // 播放胜利音乐和动画
    showRecordCelebration();
  } else {
    recordNotification.style.display = 'none';
  }

  // 处理连胜里程碑
  if (result.streakMilestone && isWin) {
    showStreakMilestone(result.streakMilestone);
  }

  overlay.style.display = 'flex';
}

function showStreakMilestone(milestone) {
  const overlay = document.createElement('div');
  overlay.className = 'milestone-overlay';
  overlay.innerHTML = `
    <div class="milestone-modal">
      <div class="milestone-emoji">${milestone.emoji}</div>
      <div class="milestone-message">${milestone.message}</div>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  setTimeout(() => {
    overlay.classList.add('show');
  }, 300);
  
  setTimeout(() => {
    overlay.classList.remove('show');
    setTimeout(() => {
      overlay.remove();
    }, 300);
  }, 2500);
}

function showRecordCelebration() {
  // 创建庆祝动画
  for (let i = 0; i < 10; i++) {
    setTimeout(() => {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.textContent = ['🎉', '🌟', '💖', '🎊', '✨'][Math.floor(Math.random() * 5)];
      confetti.style.left = Math.random() * 100 + '%';
      confetti.style.animationDelay = Math.random() * 0.5 + 's';
      document.getElementById('result-overlay').appendChild(confetti);
      
      setTimeout(() => confetti.remove(), 2000);
    }, i * 100);
  }
}

function showAllAchievements() {
  _audioManager.playClick();

  const achievements = _achievementManager.getAllAchievements();
  const listContainer = document.getElementById('achievements-list');

  listContainer.innerHTML = achievements.map(ach => `
    <div class="achievement-item ${ach.unlocked ? 'unlocked' : 'locked'}">
      <div class="achievement-icon">${ach.icon}</div>
      <div class="achievement-info">
        <div class="achievement-name">${ach.name}</div>
        <div class="achievement-desc">${ach.desc}</div>
      </div>
      ${ach.unlocked ? '<div class="achievement-check">✓</div>' : '<div class="achievement-lock">🔒</div>'}
    </div>
  `).join('');

  document.getElementById('achievements-overlay').style.display = 'flex';
}

function closeAchievementsModal() {
  _audioManager.playClick();
  document.getElementById('achievements-overlay').style.display = 'none';
}

function restartGame() {
  _audioManager.playClick();

  stopTimer();
  _gameCore.restart();

  // 重置连击系统
  resetComboSystem();

  // 随机选择新的卡片背面样式
  setBackStyle(getRandomBackStyle());

  document.getElementById('result-overlay').style.display = 'none';
  updatePageData();
  updateStreak();
  updateTimedModeUI();
  renderCards();
  startTimer();

  showToast('游戏已重置');
}

function goBack() {
  stopTimer();
  _audioManager.playClick();
  window.location.href = 'index.html';
}

function toggleSound() {
  const enabled = _audioManager.toggleSounds();
  const btn = document.getElementById('sound-btn');
  btn.textContent = enabled ? '🔊' : '🔇';
  showToast(enabled ? '音效已开启' : '音效已关闭');
}

function showToast(message, duration = 2000) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, duration);
}